#!/usr/bin/env node
/**
 * db-schema - השוואה סמנטית בין שתי סכמות ה-DB של הפרויקט.
 *
 *   node scripts/db-schema.mjs check [--verbose] [--dev <path>] [--prod <path>]
 *
 * רקע: MariaDB 10.4 ו-MySQL 8.0 מנסחות את אותו מבנה אחרת, ולכן diff טקסטואלי
 * בין שני ה-dumps מציג מאות הבדלים מדומים. הכלי הזה מפרק את שני הקבצים למודל
 * מנורמל ומשווה אותו. ראה docs/features/database-documentation.md סעיף 7.0.
 */

import { readFileSync, writeFileSync, existsSync, mkdirSync, readdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { resolve, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');

const DEFAULTS = {
  dev: 'kolel-xampp.sql',
  prod: 'kolel.sql',
  knownDifferences: 'docs/db/known-differences.json',
  semantics: 'docs/db/semantics.json',
  out: 'docs/db',
};

const EXIT = { ok: 0, differences: 1, parseFailure: 2, openGaps: 3, usage: 64 };

/** accepted = הבדל מקובל, נספר בלבד. deferred = פער שנרשם וטרם הוכרע, מודפס בכל הרצה. */
const KNOWN_STATUSES = new Set(['accepted', 'deferred']);

const SEVERITY_ORDER = { high: 0, medium: 1, low: 2 };
const SEVERITY_LABEL = { high: 'גבוהה', medium: 'בינונית', low: 'נמוכה' };

/** טיפוסים שבהם MySQL 8 השמיטה את רוחב-התצוגה ש-MariaDB עדיין פולטת. */
const INTEGER_TYPES = new Set(['tinyint', 'smallint', 'mediumint', 'int', 'integer', 'bigint']);

class ParseError extends Error {
  constructor(message, context) {
    super(context ? `${message}\n    בהקשר: ${context}` : message);
    this.name = 'ParseError';
  }
}

// ---------------------------------------------------------------------------
// פירוק ל-statements
// ---------------------------------------------------------------------------

/**
 * מפצל SQL ל-statements תוך מעקב אחרי מחרוזות, backticks והערות, כדי ש-`;`
 * בתוך ערך או הערה לא יפצל באמצע. שומר מספר-שורה לכל statement לצורך שגיאות.
 */
function splitStatements(sql) {
  const statements = [];
  let buf = '';
  let line = 1;
  let startLine = 1;
  let depth = 0;
  let inSingle = false;
  let inDouble = false;
  let inBacktick = false;

  for (let i = 0; i < sql.length; i += 1) {
    const ch = sql[i];
    const next = sql[i + 1];

    if (ch === '\n') line += 1;

    if (!inSingle && !inDouble && !inBacktick) {
      if (ch === '-' && next === '-') {
        while (i < sql.length && sql[i] !== '\n') i += 1;
        line += 1;
        continue;
      }
      if (ch === '#') {
        while (i < sql.length && sql[i] !== '\n') i += 1;
        line += 1;
        continue;
      }
      if (ch === '/' && next === '*') {
        i += 2;
        while (i < sql.length && !(sql[i] === '*' && sql[i + 1] === '/')) {
          if (sql[i] === '\n') line += 1;
          i += 1;
        }
        i += 1;
        continue;
      }
    }

    if (inSingle) {
      buf += ch;
      if (ch === '\\') {
        buf += next ?? '';
        i += 1;
      } else if (ch === "'") {
        if (next === "'") {
          buf += next;
          i += 1;
        } else {
          inSingle = false;
        }
      }
      continue;
    }
    if (inDouble) {
      buf += ch;
      if (ch === '\\') {
        buf += next ?? '';
        i += 1;
      } else if (ch === '"') {
        inDouble = false;
      }
      continue;
    }
    if (inBacktick) {
      buf += ch;
      if (ch === '`') inBacktick = false;
      continue;
    }

    if (ch === "'") { inSingle = true; buf += ch; continue; }
    if (ch === '"') { inDouble = true; buf += ch; continue; }
    if (ch === '`') { inBacktick = true; buf += ch; continue; }
    if (ch === '(') depth += 1;
    if (ch === ')') depth -= 1;

    if (ch === ';' && depth === 0) {
      const text = buf.trim();
      if (text) statements.push({ text, line: startLine });
      buf = '';
      startLine = line;
      continue;
    }

    if (!buf.trim() && /\s/.test(ch)) {
      if (ch === '\n') startLine = line;
      continue;
    }
    buf += ch;
  }

  if (buf.trim()) statements.push({ text: buf.trim(), line: startLine });
  return statements;
}

/** מפצל לפי פסיקים ברמה העליונה בלבד - רשימות עמודות בסוגריים נשארות שלמות. */
function splitTopLevel(text, separator = ',') {
  const parts = [];
  let buf = '';
  let depth = 0;
  let inSingle = false;
  let inBacktick = false;

  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];
    if (inSingle) {
      buf += ch;
      if (ch === '\\') { buf += text[i + 1] ?? ''; i += 1; }
      else if (ch === "'") {
        if (text[i + 1] === "'") { buf += text[i + 1]; i += 1; }
        else inSingle = false;
      }
      continue;
    }
    if (inBacktick) {
      buf += ch;
      if (ch === '`') inBacktick = false;
      continue;
    }
    if (ch === "'") { inSingle = true; buf += ch; continue; }
    if (ch === '`') { inBacktick = true; buf += ch; continue; }
    if (ch === '(') depth += 1;
    if (ch === ')') depth -= 1;
    if (ch === separator && depth === 0) { parts.push(buf.trim()); buf = ''; continue; }
    buf += ch;
  }
  if (buf.trim()) parts.push(buf.trim());
  return parts;
}

// ---------------------------------------------------------------------------
// קוראים אלמנטריים
// ---------------------------------------------------------------------------

function readIdentifier(text) {
  const backticked = /^`((?:[^`]|``)*)`/.exec(text);
  if (backticked) {
    return { value: backticked[1].replace(/``/g, '`'), rest: text.slice(backticked[0].length).trim() };
  }
  const bare = /^[A-Za-z0-9_$]+/.exec(text);
  if (bare) return { value: bare[0], rest: text.slice(bare[0].length).trim() };
  return null;
}

function readBalancedParens(text) {
  if (text[0] !== '(') return null;
  let depth = 0;
  let inSingle = false;
  let inBacktick = false;
  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];
    if (inSingle) {
      if (ch === '\\') { i += 1; continue; }
      if (ch === "'") {
        if (text[i + 1] === "'") { i += 1; continue; }
        inSingle = false;
      }
      continue;
    }
    if (inBacktick) {
      if (ch === '`') inBacktick = false;
      continue;
    }
    if (ch === "'") { inSingle = true; continue; }
    if (ch === '`') { inBacktick = true; continue; }
    if (ch === '(') depth += 1;
    if (ch === ')') {
      depth -= 1;
      if (depth === 0) {
        return { inner: text.slice(1, i), rest: text.slice(i + 1).trim() };
      }
    }
  }
  return null;
}

/** קורא ערך יחיד: מחרוזת, מספר, NULL, ביטוי בסוגריים, או קריאת-פונקציה. */
function readValueExpression(text) {
  if (text[0] === "'") {
    for (let i = 1; i < text.length; i += 1) {
      if (text[i] === '\\') { i += 1; continue; }
      if (text[i] === "'") {
        if (text[i + 1] === "'") { i += 1; continue; }
        return { value: text.slice(0, i + 1), rest: text.slice(i + 1).trim() };
      }
    }
    return null;
  }
  if (text[0] === '(') {
    const balanced = readBalancedParens(text);
    if (!balanced) return null;
    return { value: `(${balanced.inner})`, rest: balanced.rest };
  }
  const token = /^[A-Za-z0-9_$.+-]+/.exec(text);
  if (!token) return null;
  let value = token[0];
  let rest = text.slice(value.length);
  if (rest[0] === '(') {
    const balanced = readBalancedParens(rest);
    if (balanced) {
      value += `(${balanced.inner})`;
      rest = balanced.rest;
    }
  }
  return { value, rest: rest.trim() };
}

function consumeKeyword(text, keyword) {
  const pattern = new RegExp(`^${keyword.replace(/ /g, '\\s+')}(?![A-Za-z0-9_$])`, 'i');
  const match = pattern.exec(text);
  return match ? text.slice(match[0].length).trim() : null;
}

// ---------------------------------------------------------------------------
// פירוק הגדרת עמודה
// ---------------------------------------------------------------------------

function parseColumnDefinition(raw, tableName) {
  const identifier = readIdentifier(raw);
  if (!identifier) throw new ParseError('לא זוהה שם עמודה', raw);

  const column = {
    name: identifier.value,
    type: null,
    charset: null,
    collation: null,
    nullable: null,
    default: undefined,
    onUpdate: null,
    autoIncrement: false,
    generated: null,
    comment: null,
    raw,
  };

  let rest = identifier.rest;

  const typeToken = /^[A-Za-z][A-Za-z0-9_ ]*?(?=[\s(]|$)/.exec(rest);
  if (!typeToken) throw new ParseError(`לא זוהה טיפוס לעמודה ${tableName}.${column.name}`, raw);
  let type = typeToken[0].trim();
  rest = rest.slice(typeToken[0].length).trim();
  if (rest[0] === '(') {
    const balanced = readBalancedParens(rest);
    if (!balanced) throw new ParseError(`סוגריים לא מאוזנים בטיפוס של ${tableName}.${column.name}`, raw);
    type += `(${balanced.inner})`;
    rest = balanced.rest;
  }
  for (const modifier of ['unsigned', 'zerofill']) {
    const consumed = consumeKeyword(rest, modifier);
    if (consumed !== null) {
      type += ` ${modifier}`;
      rest = consumed;
    }
  }
  column.type = type;

  let guard = 0;
  while (rest.length > 0) {
    if (guard++ > 40) throw new ParseError(`לולאה בפירוק ${tableName}.${column.name}`, raw);

    let consumed = consumeKeyword(rest, 'CHARACTER SET');
    if (consumed !== null) {
      const id = readIdentifier(consumed);
      if (!id) throw new ParseError(`CHARACTER SET בלי ערך ב-${tableName}.${column.name}`, raw);
      column.charset = id.value;
      rest = id.rest;
      continue;
    }

    consumed = consumeKeyword(rest, 'COLLATE');
    if (consumed !== null) {
      const id = readIdentifier(consumed);
      if (!id) throw new ParseError(`COLLATE בלי ערך ב-${tableName}.${column.name}`, raw);
      column.collation = id.value;
      rest = id.rest;
      continue;
    }

    consumed = consumeKeyword(rest, 'GENERATED ALWAYS AS') ?? consumeKeyword(rest, 'AS');
    if (consumed !== null && consumed[0] === '(') {
      const balanced = readBalancedParens(consumed);
      if (!balanced) throw new ParseError(`ביטוי GENERATED לא מאוזן ב-${tableName}.${column.name}`, raw);
      let mode = 'VIRTUAL';
      let after = balanced.rest;
      for (const candidate of ['VIRTUAL', 'STORED', 'PERSISTENT']) {
        const found = consumeKeyword(after, candidate);
        if (found !== null) {
          // MariaDB כותבת PERSISTENT במקום STORED - אותה סמנטיקה בדיוק.
          mode = candidate === 'PERSISTENT' ? 'STORED' : candidate;
          after = found;
          break;
        }
      }
      column.generated = { expression: balanced.inner.trim(), mode };
      rest = after;
      continue;
    }

    consumed = consumeKeyword(rest, 'NOT NULL');
    if (consumed !== null) { column.nullable = false; rest = consumed; continue; }

    consumed = consumeKeyword(rest, 'NULL');
    if (consumed !== null) { column.nullable = true; rest = consumed; continue; }

    consumed = consumeKeyword(rest, 'DEFAULT');
    if (consumed !== null) {
      const value = readValueExpression(consumed);
      if (!value) throw new ParseError(`DEFAULT בלי ערך ב-${tableName}.${column.name}`, raw);
      column.default = value.value;
      rest = value.rest;
      continue;
    }

    consumed = consumeKeyword(rest, 'ON UPDATE');
    if (consumed !== null) {
      const value = readValueExpression(consumed);
      if (!value) throw new ParseError(`ON UPDATE בלי ערך ב-${tableName}.${column.name}`, raw);
      column.onUpdate = value.value;
      rest = value.rest;
      continue;
    }

    consumed = consumeKeyword(rest, 'AUTO_INCREMENT');
    if (consumed !== null) { column.autoIncrement = true; rest = consumed; continue; }

    consumed = consumeKeyword(rest, 'COMMENT');
    if (consumed !== null) {
      const value = readValueExpression(consumed);
      if (!value) throw new ParseError(`COMMENT בלי ערך ב-${tableName}.${column.name}`, raw);
      column.comment = value.value;
      rest = value.rest;
      continue;
    }

    for (const flag of ['INVISIBLE', 'SERIAL DEFAULT VALUE', 'UNIQUE KEY', 'UNIQUE', 'PRIMARY KEY', 'KEY']) {
      const found = consumeKeyword(rest, flag);
      if (found !== null) {
        if (/PRIMARY|UNIQUE|KEY/i.test(flag)) column.inlineKey = flag.toUpperCase();
        rest = found;
        consumed = found;
        break;
      }
    }
    if (consumed !== null && consumed === rest) continue;

    throw new ParseError(
      `שארית לא מפורקת בהגדרת ${tableName}.${column.name}: "${rest}"`,
      raw,
    );
  }

  if (column.nullable === null) column.nullable = true;
  // עמודה nullable בלי DEFAULT מפורש - ברירת המחדל שלה היא NULL. MySQL 8 משמיטה
  // את הסעיף ו-MariaDB כותבת אותו, ובלי ההשלמה הזו כל עמודה כזו תיראה כהבדל.
  if (column.default === undefined && column.nullable && !column.generated) column.default = 'NULL';

  return column;
}

// ---------------------------------------------------------------------------
// פירוק אינדקסים ומפתחות זרים
// ---------------------------------------------------------------------------

function parseIndexColumns(inner) {
  return splitTopLevel(inner).map((part) => {
    const id = readIdentifier(part);
    if (!id) throw new ParseError('שם עמודה לא זוהה ברשימת אינדקס', part);
    let suffix = '';
    let rest = id.rest;
    if (rest[0] === '(') {
      const balanced = readBalancedParens(rest);
      if (balanced) { suffix = `(${balanced.inner})`; rest = balanced.rest; }
    }
    const direction = /^(ASC|DESC)$/i.exec(rest.trim());
    if (direction) return `${id.value}${suffix} ${direction[0].toUpperCase()}`;
    if (rest.trim()) throw new ParseError(`שארית לא מפורקת ברשימת אינדקס: "${rest}"`, part);
    return `${id.value}${suffix}`;
  });
}

function parseKeyClause(text, table) {
  let rest = text;

  let consumed = consumeKeyword(rest, 'PRIMARY KEY');
  if (consumed !== null) {
    const balanced = readBalancedParens(consumed.replace(/^USING\s+\w+\s*/i, ''));
    if (!balanced) throw new ParseError(`PRIMARY KEY בלי רשימת עמודות ב-${table.name}`, text);
    table.indexes.set('PRIMARY', { name: 'PRIMARY', type: 'PRIMARY', columns: parseIndexColumns(balanced.inner) });
    return true;
  }

  for (const [keyword, type] of [
    ['UNIQUE KEY', 'UNIQUE'],
    ['UNIQUE INDEX', 'UNIQUE'],
    ['UNIQUE', 'UNIQUE'],
    ['FULLTEXT KEY', 'FULLTEXT'],
    ['FULLTEXT INDEX', 'FULLTEXT'],
    ['SPATIAL KEY', 'SPATIAL'],
    ['SPATIAL INDEX', 'SPATIAL'],
    ['KEY', 'INDEX'],
    ['INDEX', 'INDEX'],
  ]) {
    consumed = consumeKeyword(rest, keyword);
    if (consumed === null) continue;
    const id = readIdentifier(consumed);
    if (!id) throw new ParseError(`${keyword} בלי שם ב-${table.name}`, text);
    const balanced = readBalancedParens(id.rest);
    if (!balanced) throw new ParseError(`${keyword} בלי רשימת עמודות ב-${table.name}`, text);
    table.indexes.set(id.value, { name: id.value, type, columns: parseIndexColumns(balanced.inner) });
    return true;
  }

  return false;
}

function parseConstraintClause(text, table) {
  let rest = text;
  let name = null;

  const named = consumeKeyword(rest, 'CONSTRAINT');
  if (named !== null) {
    const id = readIdentifier(named);
    if (!id) throw new ParseError(`CONSTRAINT בלי שם ב-${table.name}`, text);
    name = id.value;
    rest = id.rest;
  }

  const foreign = consumeKeyword(rest, 'FOREIGN KEY');
  if (foreign === null) return false;

  let cursor = foreign;
  const localId = readIdentifier(cursor);
  if (localId && cursor[0] !== '(') cursor = localId.rest;

  const localColumns = readBalancedParens(cursor);
  if (!localColumns) throw new ParseError(`FOREIGN KEY בלי עמודות ב-${table.name}`, text);
  cursor = localColumns.rest;

  const references = consumeKeyword(cursor, 'REFERENCES');
  if (references === null) throw new ParseError(`FOREIGN KEY בלי REFERENCES ב-${table.name}`, text);
  const targetTable = readIdentifier(references);
  if (!targetTable) throw new ParseError(`REFERENCES בלי טבלת יעד ב-${table.name}`, text);
  const targetColumns = readBalancedParens(targetTable.rest);
  if (!targetColumns) throw new ParseError(`REFERENCES בלי עמודות ב-${table.name}`, text);
  cursor = targetColumns.rest;

  let onDelete = null;
  let onUpdate = null;
  let guard = 0;
  while (cursor.length > 0) {
    if (guard++ > 10) throw new ParseError(`לולאה בפירוק FK של ${table.name}`, text);
    const del = consumeKeyword(cursor, 'ON DELETE');
    if (del !== null) {
      const action = /^(RESTRICT|CASCADE|SET NULL|NO ACTION|SET DEFAULT)/i.exec(del);
      if (!action) throw new ParseError(`ON DELETE לא מזוהה ב-${table.name}`, text);
      onDelete = action[0].toUpperCase();
      cursor = del.slice(action[0].length).trim();
      continue;
    }
    const upd = consumeKeyword(cursor, 'ON UPDATE');
    if (upd !== null) {
      const action = /^(RESTRICT|CASCADE|SET NULL|NO ACTION|SET DEFAULT)/i.exec(upd);
      if (!action) throw new ParseError(`ON UPDATE לא מזוהה ב-${table.name}`, text);
      onUpdate = action[0].toUpperCase();
      cursor = upd.slice(action[0].length).trim();
      continue;
    }
    throw new ParseError(`שארית לא מפורקת ב-FK של ${table.name}: "${cursor}"`, text);
  }

  const key = name ?? `fk_${parseIndexColumns(localColumns.inner).join('_')}`;
  table.foreignKeys.set(key, {
    name: key,
    columns: parseIndexColumns(localColumns.inner),
    referencedTable: targetTable.value,
    referencedColumns: parseIndexColumns(targetColumns.inner),
    // MySQL ו-MariaDB משמיטות את הסעיף כשהוא ברירת-מחדל, ו-NO ACTION זהה
    // ל-RESTRICT ב-InnoDB. בלי ההשלמה הזו כל FK ייראה כהבדל.
    onDelete: onDelete ?? 'RESTRICT',
    onUpdate: onUpdate ?? 'RESTRICT',
  });
  return true;
}

// ---------------------------------------------------------------------------
// פירוק statements
// ---------------------------------------------------------------------------

function parseCreateTable(statement, schema) {
  const afterKeyword = /^CREATE\s+(?:TEMPORARY\s+)?TABLE\s+(?:IF\s+NOT\s+EXISTS\s+)?/i.exec(statement.text);
  const withoutKeyword = statement.text.slice(afterKeyword[0].length).trim();
  const identifier = readIdentifier(withoutKeyword);
  if (!identifier) throw new ParseError('CREATE TABLE בלי שם טבלה', statement.text.slice(0, 120));

  const body = readBalancedParens(identifier.rest);
  if (!body) throw new ParseError(`גוף CREATE TABLE לא מאוזן עבור ${identifier.value}`);

  const table = {
    name: identifier.value,
    columns: new Map(),
    indexes: new Map(),
    foreignKeys: new Map(),
    engine: null,
    charset: null,
    collation: null,
    line: statement.line,
  };

  for (const item of splitTopLevel(body.inner)) {
    if (!item) continue;
    if (parseKeyClause(item, table)) continue;
    if (parseConstraintClause(item, table)) continue;
    const column = parseColumnDefinition(item, table.name);
    table.columns.set(column.name, column);
  }

  const options = body.rest.trim();
  if (options) {
    const engine = /\bENGINE\s*=\s*([A-Za-z0-9_]+)/i.exec(options);
    if (engine) table.engine = engine[1];
    const charset = /\b(?:DEFAULT\s+)?CHARSET\s*=\s*([A-Za-z0-9_]+)/i.exec(options)
      ?? /\b(?:DEFAULT\s+)?CHARACTER\s+SET\s*=?\s*([A-Za-z0-9_]+)/i.exec(options);
    if (charset) table.charset = charset[1];
    const collate = /\bCOLLATE\s*=?\s*([A-Za-z0-9_]+)/i.exec(options);
    if (collate) table.collation = collate[1];
  }

  schema.tables.set(table.name, table);
}

function parseAlterTable(statement, schema) {
  const afterKeyword = /^ALTER\s+TABLE\s+/i.exec(statement.text);
  const withoutKeyword = statement.text.slice(afterKeyword[0].length).trim();
  const identifier = readIdentifier(withoutKeyword);
  if (!identifier) throw new ParseError('ALTER TABLE בלי שם טבלה', statement.text.slice(0, 120));

  const table = schema.tables.get(identifier.value);
  if (!table) {
    throw new ParseError(
      `ALTER TABLE על טבלה שלא הוגדרה: ${identifier.value} (שורה ${statement.line})`,
    );
  }

  for (const action of splitTopLevel(identifier.rest)) {
    if (!action) continue;

    // ערך ה-AUTO_INCREMENT הנוכחי הוא מצב-נתונים ולא מבנה, והוא מוחרג במכוון
    // ממתכון ה-export (סעיף 6.1 במסמך הפיצ'ר).
    if (/^AUTO_INCREMENT\s*=/i.test(action)) continue;

    const added = consumeKeyword(action, 'ADD');
    if (added !== null) {
      if (parseKeyClause(added, table)) continue;
      if (parseConstraintClause(added, table)) continue;
      throw new ParseError(`ADD לא מזוהה ב-${table.name}: "${action}"`);
    }

    const modified = consumeKeyword(action, 'MODIFY') ?? consumeKeyword(action, 'CHANGE');
    if (modified !== null) {
      const definition = modified.replace(/^COLUMN\s+/i, '');
      const column = parseColumnDefinition(definition, table.name);
      const existing = table.columns.get(column.name);
      if (!existing) {
        throw new ParseError(`MODIFY על עמודה שלא הוגדרה: ${table.name}.${column.name}`);
      }
      existing.autoIncrement = column.autoIncrement;
      continue;
    }

    throw new ParseError(`פעולת ALTER לא מזוהה ב-${table.name}: "${action}"`);
  }
}

const IGNORED_STATEMENT = /^(SET|START\s+TRANSACTION|COMMIT|ROLLBACK|USE|CREATE\s+DATABASE|DROP\s+TABLE|LOCK\s+TABLES|UNLOCK\s+TABLES|DELIMITER)\b/i;

function parseDump(filePath, label) {
  const text = readFileSync(filePath, 'utf8');
  const schema = { label, filePath, tables: new Map(), skipped: 0 };
  const failures = [];

  for (const statement of splitStatements(text)) {
    try {
      if (/^CREATE\s+(?:TEMPORARY\s+)?TABLE\b/i.test(statement.text)) {
        parseCreateTable(statement, schema);
      } else if (/^ALTER\s+TABLE\b/i.test(statement.text)) {
        parseAlterTable(statement, schema);
      } else if (IGNORED_STATEMENT.test(statement.text)) {
        schema.skipped += 1;
      } else if (/^INSERT\b/i.test(statement.text)) {
        failures.push({
          line: statement.line,
          message: 'נמצאה שורת INSERT - ה-dump אמור להיות מבנה-בלבד (מתכון ה-export, סעיף 6.1)',
        });
      } else {
        failures.push({
          line: statement.line,
          message: `statement לא מזוהה: "${statement.text.slice(0, 100)}"`,
        });
      }
    } catch (error) {
      if (!(error instanceof ParseError)) throw error;
      failures.push({ line: statement.line, message: error.message });
    }
  }

  return { schema, failures };
}

// ---------------------------------------------------------------------------
// נרמול - הלב הסמנטי. ראה docs/features/database-documentation.md סעיף 6.3
// ---------------------------------------------------------------------------

function createNormalizationLog() {
  const entries = new Map();
  return {
    entries,
    record(rule, detail) {
      if (!entries.has(rule)) entries.set(rule, new Set());
      entries.get(rule).add(detail);
    },
  };
}

function normalizeType(rawType, log, where) {
  let type = rawType.trim().replace(/\s+/g, ' ').toLowerCase();
  const widthMatch = /^([a-z]+)\((\d+)\)(.*)$/.exec(type);
  if (widthMatch) {
    const [, base, width, suffix] = widthMatch;
    // MySQL 8 השמיטה את רוחב-התצוגה של טיפוסי-שלם, אבל שמרה דווקא tinyint(1)
    // שהוא קונבנציית-הבוליאני של הפרויקט - ולכן הוא מוחרג מהנרמול במכוון.
    if (INTEGER_TYPES.has(base) && !(base === 'tinyint' && width === '1')) {
      type = `${base}${suffix}`.trim();
      log?.record('רוחב-תצוגה של טיפוס שלם הושמט', `${where}: ${rawType} -> ${type}`);
    }
  }
  return type;
}

function normalizeExpression(value, log, where) {
  if (value === null || value === undefined) return value;
  let normalized = value.trim().replace(/\s+/g, ' ');

  const timestampFunction = /^current_timestamp(?:\(\s*\))?$/i;
  if (timestampFunction.test(normalized)) {
    if (normalized.toUpperCase() !== 'CURRENT_TIMESTAMP') {
      log?.record('current_timestamp() נורמל ל-CURRENT_TIMESTAMP', `${where}: ${value}`);
    }
    return 'CURRENT_TIMESTAMP';
  }

  const quotedNumber = /^'(-?\d+(?:\.\d+)?)'$/.exec(normalized);
  if (quotedNumber) {
    log?.record("מספר במרכאות נורמל למספר", `${where}: ${value} -> ${quotedNumber[1]}`);
    return quotedNumber[1];
  }

  if (/^NULL$/i.test(normalized)) return 'NULL';
  return normalized;
}

function normalizeGeneratedExpression(expression, log, where) {
  const normalized = expression.replace(/`/g, '').replace(/\s+/g, '').toLowerCase();
  if (normalized !== expression) {
    log?.record('ביטוי עמודה מחושבת נורמל (backticks/רווחים/רישיות)', `${where}`);
  }
  return normalized;
}

/**
 * ה-collation האפקטיבי של עמודה: מה שכתוב עליה, ואם אין - מה שכתוב על הטבלה.
 * MySQL 8 פולטת COLLATE על כל עמודת-טקסט, MariaDB יורשת מהטבלה בשקט. כשגם
 * לטבלה אין הצהרה (הטבלה נופלת לברירת-המחדל של השרת) הערך אינו ניתן לקביעה
 * מה-dump, ולכן מוחזר null ולא מושווה.
 */
function effectiveCollation(column, table) {
  if (!/char|text|enum|set/i.test(column.type)) return null;
  return column.collation ?? table.collation ?? null;
}

// ---------------------------------------------------------------------------
// השוואה
// ---------------------------------------------------------------------------

function compareSchemas(dev, prod, log) {
  const differences = [];
  const undetermined = [];
  let derivedFromTable = 0;

  const add = (key, kind, subject, devValue, prodValue) => {
    differences.push({
      key,
      kind,
      subject,
      dev: devValue === undefined ? null : devValue,
      prod: prodValue === undefined ? null : prodValue,
    });
  };

  const tableNames = [...new Set([...dev.tables.keys(), ...prod.tables.keys()])].sort();

  for (const tableName of tableNames) {
    const devTable = dev.tables.get(tableName);
    const prodTable = prod.tables.get(tableName);

    if (!devTable || !prodTable) {
      add(
        `table:${tableName}`,
        'table_presence',
        `טבלה ${tableName}`,
        devTable ? 'קיימת' : 'חסרה',
        prodTable ? 'קיימת' : 'חסרה',
      );
      continue;
    }

    for (const [property, devValue, prodValue] of [
      ['engine', devTable.engine, prodTable.engine],
      ['charset', devTable.charset, prodTable.charset],
      ['collation', devTable.collation, prodTable.collation],
    ]) {
      if ((devValue ?? null) !== (prodValue ?? null)) {
        add(
          `table:${tableName}:${property}`,
          'table_property',
          `טבלה ${tableName} - ${property}`,
          devValue ?? '(לא מוצהר)',
          prodValue ?? '(לא מוצהר)',
        );
      }
    }

    const columnNames = [...new Set([...devTable.columns.keys(), ...prodTable.columns.keys()])];
    for (const columnName of columnNames) {
      const devColumn = devTable.columns.get(columnName);
      const prodColumn = prodTable.columns.get(columnName);
      const where = `${tableName}.${columnName}`;

      if (!devColumn || !prodColumn) {
        add(
          `column:${where}`,
          'column_presence',
          `עמודה ${where}`,
          devColumn ? 'קיימת' : 'חסרה',
          prodColumn ? 'קיימת' : 'חסרה',
        );
        continue;
      }

      const checks = [
        ['type', normalizeType(devColumn.type, log, where), normalizeType(prodColumn.type, log, where)],
        ['nullable', devColumn.nullable, prodColumn.nullable],
        [
          'default',
          normalizeExpression(devColumn.default, log, where),
          normalizeExpression(prodColumn.default, log, where),
        ],
        [
          'on_update',
          normalizeExpression(devColumn.onUpdate, log, where),
          normalizeExpression(prodColumn.onUpdate, log, where),
        ],
        ['auto_increment', devColumn.autoIncrement, prodColumn.autoIncrement],
        ['generated_mode', devColumn.generated?.mode ?? null, prodColumn.generated?.mode ?? null],
        [
          'generated_expression',
          devColumn.generated ? normalizeGeneratedExpression(devColumn.generated.expression, log, where) : null,
          prodColumn.generated ? normalizeGeneratedExpression(prodColumn.generated.expression, log, where) : null,
        ],
      ];

      for (const [property, devValue, prodValue] of checks) {
        if ((devValue ?? null) !== (prodValue ?? null)) {
          add(
            `column:${where}:${property}`,
            'column_property',
            `עמודה ${where} - ${property}`,
            devValue ?? '(אין)',
            prodValue ?? '(אין)',
          );
        }
      }

      const devCollation = effectiveCollation(devColumn, devTable);
      const prodCollation = effectiveCollation(prodColumn, prodTable);
      if (/char|text|enum|set/i.test(devColumn.type)) {
        // עמודה שיורשת את ברירת-המחדל של הטבלה בשני הצדדים אינה ממצא נפרד -
        // היא רק ההד של הבדל שכבר דווח ברמת הטבלה. בלי הסינון הזה הבדל אחד
        // ברמת טבלה מייצר עשרות שורות זהות ומטביע את הממצאים האמיתיים.
        const inheritsInBoth =
          devCollation === (devTable.collation ?? null) && prodCollation === (prodTable.collation ?? null);
        const tableCollationDiffers = (devTable.collation ?? null) !== (prodTable.collation ?? null);

        if (devCollation === null || prodCollation === null) {
          undetermined.push({
            subject: `עמודה ${where} - collation`,
            dev: devCollation ?? '(לא ניתן לקביעה מה-dump)',
            prod: prodCollation ?? '(לא ניתן לקביעה מה-dump)',
          });
        } else if (devCollation !== prodCollation) {
          if (tableCollationDiffers && inheritsInBoth) {
            derivedFromTable += 1;
            log?.record('collation של עמודה מוסבר במלואו על ידי הבדל ברמת הטבלה', where);
          } else {
            add(
              `column:${where}:collation`,
              'column_property',
              `עמודה ${where} - collation אפקטיבי`,
              devCollation,
              prodCollation,
            );
          }
        }
      }
    }

    const indexNames = [...new Set([...devTable.indexes.keys(), ...prodTable.indexes.keys()])];
    for (const indexName of indexNames) {
      const devIndex = devTable.indexes.get(indexName);
      const prodIndex = prodTable.indexes.get(indexName);
      const where = `${tableName}.${indexName}`;

      if (!devIndex || !prodIndex) {
        add(
          `index:${where}`,
          'index_presence',
          `אינדקס ${where}`,
          devIndex ? `${devIndex.type} (${devIndex.columns.join(', ')})` : 'חסר',
          prodIndex ? `${prodIndex.type} (${prodIndex.columns.join(', ')})` : 'חסר',
        );
        continue;
      }
      if (devIndex.type !== prodIndex.type) {
        add(`index:${where}:type`, 'index_property', `אינדקס ${where} - סוג`, devIndex.type, prodIndex.type);
      }
      if (devIndex.columns.join(', ') !== prodIndex.columns.join(', ')) {
        add(
          `index:${where}:columns`,
          'index_property',
          `אינדקס ${where} - עמודות`,
          devIndex.columns.join(', '),
          prodIndex.columns.join(', '),
        );
      }
    }

    const fkNames = [...new Set([...devTable.foreignKeys.keys(), ...prodTable.foreignKeys.keys()])];
    for (const fkName of fkNames) {
      const devFk = devTable.foreignKeys.get(fkName);
      const prodFk = prodTable.foreignKeys.get(fkName);
      const where = `${tableName}.${fkName}`;

      if (!devFk || !prodFk) {
        add(`fk:${where}`, 'fk_presence', `מפתח זר ${where}`, devFk ? 'קיים' : 'חסר', prodFk ? 'קיים' : 'חסר');
        continue;
      }
      const describe = (fk) =>
        `(${fk.columns.join(', ')}) -> ${fk.referencedTable}(${fk.referencedColumns.join(', ')}) `
        + `ON DELETE ${fk.onDelete} ON UPDATE ${fk.onUpdate}`;
      if (describe(devFk) !== describe(prodFk)) {
        add(`fk:${where}:definition`, 'fk_property', `מפתח זר ${where}`, describe(devFk), describe(prodFk));
      }
    }
  }

  return { differences, undetermined, derivedFromTable };
}

// ---------------------------------------------------------------------------
// רשימת ההבדלים המאושרים
// ---------------------------------------------------------------------------

function loadKnownDifferences(filePath) {
  if (!existsSync(filePath)) return { entries: [], missing: true };
  const parsed = JSON.parse(readFileSync(filePath, 'utf8'));
  const entries = Array.isArray(parsed) ? parsed : parsed.differences;
  if (!Array.isArray(entries)) {
    throw new Error(`${filePath} אינו מערך ואינו אובייקט עם שדה differences`);
  }
  for (const entry of entries) {
    if (!KNOWN_STATUSES.has(entry.status)) {
      throw new Error(
        `${filePath}: לרשומה ${entry.key} יש status לא חוקי (${entry.status ?? 'חסר'}).`
        + ' מותר accepted או deferred בלבד.',
      );
    }
    if (entry.status === 'deferred' && !(entry.severity in SEVERITY_ORDER)) {
      throw new Error(
        `${filePath}: לרשומת deferred ${entry.key} חסרה severity חוקית (high / medium / low).`,
      );
    }
  }
  return { entries, missing: false };
}

/**
 * התאמה לפי מפתח **וגם** לפי שני הערכים. allowlist שמכסה מיקום בלבד היה מחביא
 * הבדל חדש שנוצר באותו מקום בדיוק.
 */
function partitionByKnown(differences, known) {
  const unmatched = new Set(known.map((_, index) => index));
  const isNew = [];
  const accepted = [];
  const deferred = [];

  for (const difference of differences) {
    const index = known.findIndex(
      (entry) =>
        entry.key === difference.key
        && String(entry.dev) === String(difference.dev)
        && String(entry.prod) === String(difference.prod),
    );
    if (index === -1) {
      isNew.push(difference);
      continue;
    }
    unmatched.delete(index);
    const entry = known[index];
    const merged = { ...difference, ...entry };
    if (entry.status === 'deferred') deferred.push(merged);
    else accepted.push(merged);
  }

  deferred.sort((a, b) => SEVERITY_ORDER[a.severity] - SEVERITY_ORDER[b.severity]);

  return { isNew, accepted, deferred, stale: [...unmatched].map((index) => known[index]) };
}

// ---------------------------------------------------------------------------
// פלט
// ---------------------------------------------------------------------------

function countSchema(schema) {
  let columns = 0;
  let indexes = 0;
  let foreignKeys = 0;
  let generated = 0;
  let autoIncrement = 0;
  for (const table of schema.tables.values()) {
    columns += table.columns.size;
    indexes += table.indexes.size;
    foreignKeys += table.foreignKeys.size;
    for (const column of table.columns.values()) {
      if (column.generated) generated += 1;
      if (column.autoIncrement) autoIncrement += 1;
    }
  }
  return { tables: schema.tables.size, columns, indexes, foreignKeys, generated, autoIncrement };
}

function printCounts(devCounts, prodCounts) {
  const rows = [
    ['טבלאות', devCounts.tables, prodCounts.tables],
    ['עמודות', devCounts.columns, prodCounts.columns],
    ['אינדקסים', devCounts.indexes, prodCounts.indexes],
    ['מפתחות זרים', devCounts.foreignKeys, prodCounts.foreignKeys],
    ['עמודות מחושבות', devCounts.generated, prodCounts.generated],
    ['עמודות AUTO_INCREMENT', devCounts.autoIncrement, prodCounts.autoIncrement],
  ];
  console.log('ספירות פירוק');
  console.log('  ' + 'מה'.padEnd(24) + 'dev'.padStart(6) + 'prod'.padStart(8));
  for (const [label, devValue, prodValue] of rows) {
    console.log('  ' + label.padEnd(24) + String(devValue).padStart(6) + String(prodValue).padStart(8));
  }
}

function printDifference(difference, index) {
  console.log(`  ${index}. ${difference.subject}`);
  console.log(`     dev :  ${difference.dev}`);
  console.log(`     prod:  ${difference.prod}`);
  console.log(`     key :  ${difference.key}`);
}

function printDeferred(difference, verbose) {
  console.log(
    `  [${SEVERITY_LABEL[difference.severity]}] ${difference.subject}`
    + `  |  dev: ${difference.dev}  ->  prod: ${difference.prod}`,
  );
  if (verbose) console.log(`     ${difference.note}`);
}

/** ברירת המחדל להבדל חדש היא רישום, לא אישור - אישור דורש הכרעה מפורשת. */
function toKnownDifferenceEntry(difference) {
  return {
    key: difference.key,
    dev: String(difference.dev),
    prod: String(difference.prod),
    status: 'deferred',
    severity: 'למלא - high / medium / low',
    note: 'למלא - מה הפער ומה הסיכון',
    logged_on: new Date().toISOString().slice(0, 10),
  };
}

// ---------------------------------------------------------------------------
// קלט הסמנטיקה - הידע שאי-אפשר להפיק מ-SQL
// ---------------------------------------------------------------------------

/**
 * אוצר-מילים סגור, ממוין על ציר אחד: מה מותר לסוכן לעשות עם הישות. הציר הזה הוא
 * מה שמונע ערך חדש לכל סוג בעיה - סוג הבעיה חי ב-issue, לא בשם הדגל.
 * ערך שאינו כאן מפיל את הריצה - ראה עקרון 3 ב-7.0.
 */
const SEMANTIC_STATUSES = new Set(['DEPRECATED', 'NEEDS_DECISION', 'FROZEN']);

const TABLE_KEYS = new Set(['domain', 'purpose', 'note', 'phone', 'status', 'since', 'issue', 'columns', 'indexes']);
const MEMBER_KEYS = new Set(['note', 'status', 'since', 'issue']);
const DOMAIN_KEYS = new Set(['description']);

const AUDIT_COLUMNS = ['created_at', 'updated_at', 'updated_by'];

function loadSemantics(filePath) {
  if (!existsSync(filePath)) throw new Error(`קובץ הסמנטיקה לא נמצא: ${filePath}`);
  const parsed = JSON.parse(readFileSync(filePath, 'utf8'));
  if (!parsed.domains || typeof parsed.domains !== 'object') {
    throw new Error(`${filePath}: חסר אובייקט domains`);
  }
  if (!parsed.tables || typeof parsed.tables !== 'object') {
    throw new Error(`${filePath}: חסר אובייקט tables`);
  }
  return parsed;
}

/**
 * status ו-issue הם צמד בלתי-נפרד, ושני הכיוונים נכשלים בקול:
 * דגל בלי הסבר אינו בר-ביצוע, והסבר בלי דגל אינו מגיע ל-flagged.md ולא ל-index.md
 * - כלומר נעלם בדיוק מהמקום שבו מחפשים אותו לפני מחיקה.
 */
function checkStatusFields(entry, where, errors) {
  if (entry.status !== undefined && !SEMANTIC_STATUSES.has(entry.status)) {
    errors.push(`${where}: status לא חוקי "${entry.status}". מותר ${[...SEMANTIC_STATUSES].join(' / ')}.`);
  }
  if (entry.since !== undefined && entry.status !== 'DEPRECATED') {
    errors.push(`${where}: השדה since מותר רק עם status=DEPRECATED.`);
  }
  if (entry.status !== undefined && !entry.issue) {
    errors.push(`${where}: status בלי issue. הדגל נושא את הפעולה האסורה, ו-issue את ההסבר, הראיות והעוגן.`);
  }
  if (entry.issue !== undefined && entry.status === undefined) {
    errors.push(`${where}: issue בלי status. בלי דגל הבעיה לא תגיע ל-flagged.md ולא תיספר ב-index.md.`);
  }
}

function checkKeys(entry, allowed, where, errors) {
  for (const key of Object.keys(entry)) {
    if (!allowed.has(key)) errors.push(`${where}: שדה לא מזוהה "${key}".`);
  }
}

/**
 * ולידציה חוצת-קלטים. נאספת כרשימה ולא נזרקת בראשונה, כדי שהרצה אחת תראה את כל
 * מה שצריך לתקן. הערה שמצביעה על ישות שאינה בסכמה עוצרת את הייצור ואינה מתוקנת
 * אוטומטית - היא יכולה לנבוע ממחיקה או משינוי-שם, והסקריפט אינו יכול להבחין.
 */
function validateSemantics(semantics, union) {
  const errors = [];

  for (const [name, entry] of Object.entries(semantics.domains)) {
    checkKeys(entry, DOMAIN_KEYS, `domains.${name}`, errors);
  }

  for (const tableName of union.keys()) {
    const entry = semantics.tables[tableName];
    if (!entry) {
      errors.push(
        `הטבלה ${tableName} קיימת ב-dump ואינה ב-semantics.json. `
        + 'שיוך-דומיין הוא קלט ידני חובה - הוסף לה רשומה עם domain.',
      );
      continue;
    }
    if (!entry.domain) errors.push(`tables.${tableName}: חסר domain (שדה חובה).`);
    else if (!(entry.domain in semantics.domains)) {
      errors.push(`tables.${tableName}: domain "${entry.domain}" אינו מוצהר ב-domains.`);
    }
  }

  for (const [tableName, entry] of Object.entries(semantics.tables)) {
    const where = `tables.${tableName}`;
    checkKeys(entry, TABLE_KEYS, where, errors);
    checkStatusFields(entry, where, errors);

    const table = union.get(tableName);
    if (!table) {
      errors.push(`${where}: הטבלה אינה קיימת באף אחד משני ה-dumps. אם נמחקה - הסר את הרשומה; אם שמה שונה - העבר אותה לשם החדש.`);
      continue;
    }

    for (const [columnName, columnEntry] of Object.entries(entry.columns ?? {})) {
      const columnWhere = `${where}.columns.${columnName}`;
      checkKeys(columnEntry, MEMBER_KEYS, columnWhere, errors);
      checkStatusFields(columnEntry, columnWhere, errors);
      if (!table.columns.has(columnName)) {
        errors.push(`${columnWhere}: העמודה אינה קיימת בטבלה ${tableName} באף סביבה.`);
      }
    }

    for (const [indexName, indexEntry] of Object.entries(entry.indexes ?? {})) {
      const indexWhere = `${where}.indexes.${indexName}`;
      checkKeys(indexEntry, MEMBER_KEYS, indexWhere, errors);
      checkStatusFields(indexEntry, indexWhere, errors);
      if (!table.indexes.has(indexName)) {
        errors.push(`${indexWhere}: האינדקס אינו קיים בטבלה ${tableName} באף סביבה.`);
      }
    }
  }

  return errors;
}

// ---------------------------------------------------------------------------
// מודל האיחוד - פרודקשן כבסיס, וכל מה שקיים רק ב-dev מתווסף ומסומן
// ---------------------------------------------------------------------------

function orderedKeys(primary, secondary) {
  const names = [...(primary?.keys() ?? [])];
  for (const name of secondary?.keys() ?? []) {
    if (!names.includes(name)) names.push(name);
  }
  return names;
}

function unionMembers(prodMap, devMap) {
  const members = new Map();
  for (const name of orderedKeys(prodMap, devMap)) {
    const prod = prodMap?.get(name) ?? null;
    const dev = devMap?.get(name) ?? null;
    members.set(name, { name, base: prod ?? dev, presence: prod && dev ? 'both' : prod ? 'prod' : 'dev' });
  }
  return members;
}

function buildUnion(devSchema, prodSchema) {
  const tables = new Map();
  for (const name of [...new Set([...prodSchema.tables.keys(), ...devSchema.tables.keys()])].sort()) {
    const prod = prodSchema.tables.get(name) ?? null;
    const dev = devSchema.tables.get(name) ?? null;
    tables.set(name, {
      name,
      base: prod ?? dev,
      presence: prod && dev ? 'both' : prod ? 'prod' : 'dev',
      columns: unionMembers(prod?.columns, dev?.columns),
      indexes: unionMembers(prod?.indexes, dev?.indexes),
      foreignKeys: unionMembers(prod?.foreignKeys, dev?.foreignKeys),
    });
  }
  return tables;
}

/**
 * הפניות ה-`updated_by` של כל טבלה מגיעות ל-users, ולכן רשימת ה"מופנה מ" שלה היא
 * כמעט כל הסכמה. מקובצות לספירה, ומה שאינו audit נמנה בשמו.
 */
function splitAuditReferences(references) {
  const audit = [];
  const real = [];
  for (const reference of references) {
    const isAudit = reference.columns.length === 1 && reference.columns[0] === 'updated_by';
    (isAudit ? audit : real).push(reference);
  }
  return { audit, real };
}

/** מי מפנה למי - נגזר מסריקת ה-FK, כדי שלא תהיה רשימת-קשרים ידנית שתתיישן. */
function buildIncomingReferences(union) {
  const incoming = new Map([...union.keys()].map((name) => [name, []]));
  for (const table of union.values()) {
    for (const fk of table.foreignKeys.values()) {
      const target = incoming.get(fk.base.referencedTable);
      if (!target) continue;
      target.push({ table: table.name, columns: fk.base.columns, presence: fk.presence });
    }
  }
  return incoming;
}

// ---------------------------------------------------------------------------
// סימוני [env] - נגזרים מהשדות המובנים של known-differences, לא מה-note העברי
// ---------------------------------------------------------------------------

const ENV_STATUS_LABEL = { accepted: 'accepted', deferred: 'open gap', new: 'NEW - not yet reviewed' };

function buildEnvIndex(differences, known) {
  const { isNew, accepted, deferred } = partitionByKnown(differences, known);
  const byKey = new Map();
  for (const [list, envStatus] of [[accepted, 'accepted'], [deferred, 'deferred'], [isNew, 'new']]) {
    for (const difference of list) byKey.set(difference.key, { ...difference, envStatus });
  }
  return byKey;
}

function envStatusSuffix(entry) {
  return entry.envStatus === 'deferred'
    ? `open gap, severity ${entry.severity}`
    : ENV_STATUS_LABEL[entry.envStatus];
}

function describeEnvEntry(entry) {
  const property = entry.key.split(':')[2];
  return `[env] ${property} differs: dev ${entry.dev} / prod ${entry.prod} (${envStatusSuffix(entry)})`;
}

/**
 * הבדלי-נוכחות מוחרגים: הערכים שההשוואה מייצרת להם הם עבריים ("קיימת"/"חסרה"),
 * והעובדה עצמה נאמרת ממילא במשפט "production only" באנגלית. מה שכן נלקח מהרשומה
 * הוא הסטטוס - האם ההבדל מאושר או פער פתוח.
 */
function envMarksFor(envIndex, prefix) {
  const marks = [];
  for (const [key, entry] of envIndex) {
    if (key === prefix) continue;
    if (key.startsWith(`${prefix}:`)) marks.push(describeEnvEntry(entry));
  }
  return marks;
}

function presenceStatusSuffix(envIndex, key) {
  const entry = envIndex.get(key);
  return entry ? ` (${envStatusSuffix(entry)})` : '';
}

// ---------------------------------------------------------------------------
// רינדור
// ---------------------------------------------------------------------------

function presenceLabel(presence) {
  if (presence === 'prod') return 'production only';
  if (presence === 'dev') return 'dev only';
  return 'production and dev';
}

function isStandardAuditColumn(name, column, table) {
  const type = normalizeType(column.type, null, name);
  const defaultValue = normalizeExpression(column.default, null, name);
  const onUpdate = normalizeExpression(column.onUpdate, null, name);

  if (name === 'created_at') {
    return type === 'timestamp' && column.nullable === false
      && defaultValue === 'CURRENT_TIMESTAMP' && onUpdate === null;
  }
  if (name === 'updated_at') {
    return type === 'timestamp' && column.nullable === false
      && defaultValue === 'CURRENT_TIMESTAMP' && onUpdate === 'CURRENT_TIMESTAMP';
  }
  const fk = [...table.foreignKeys.values()].find(
    (entry) => entry.base.columns.length === 1 && entry.base.columns[0] === 'updated_by',
  );
  return type === 'int' && column.nullable === true
    && fk?.base.referencedTable === 'users' && fk.base.onDelete === 'SET NULL';
}

/**
 * אילו מעמודות ה-audit מתקפלות לשורה אחת. עמודה עם הבדל-סביבה או עם ידע ידני
 * לעולם אינה מתקפלת - כיווץ אמור להסיר רעש חוזר, לא להסתיר מידע.
 */
function planAuditCollapse(table, envIndex, semanticsTable) {
  const collapsed = new Set();
  for (const name of AUDIT_COLUMNS) {
    const member = table.columns.get(name);
    if (!member || member.presence !== table.presence) continue;
    if (envMarksFor(envIndex, `column:${table.name}.${name}`).length > 0) continue;
    if (semanticsTable?.columns?.[name]) continue;
    if (!isStandardAuditColumn(name, member.base, table)) continue;
    collapsed.add(name);
  }
  return collapsed;
}

function describeForeignKey(table, columnName, domainByTable, currentDomain) {
  const fk = [...table.foreignKeys.values()].find(
    (entry) => entry.base.columns.length === 1 && entry.base.columns[0] === columnName,
  );
  if (!fk) return null;
  const target = fk.base.referencedTable;
  const targetDomain = domainByTable.get(target);
  const fileHint = targetDomain && targetDomain !== currentDomain ? ` [${targetDomain}.md]` : '';
  return `FK -> ${target}.${fk.base.referencedColumns.join(', ')} (${fk.base.onDelete})${fileHint}`;
}

function escapeCell(text) {
  return String(text).replace(/\|/g, '\\|').replace(/\n+/g, ' ');
}

const FLAGGED_LINK = '[flagged.md](flagged.md)';

/**
 * הדגל בקובץ הדומיין נושא את הפעולה בלבד - הדגל עצמו ועוד המשפט הראשון של issue,
 * שנכתב במכוון כך שיהיה מובן לבדו. הטקסט המלא, הראיות והעוגן חיים ב-flagged.md,
 * ולכן סוכן שלא פתח אותו עדיין לא יעשה נזק, הוא רק לא יידע למה.
 */
function flagMark(entry, { withStatus = true } = {}) {
  if (!entry?.status) return null;
  const parts = [];
  if (withStatus) parts.push(`**${entry.status}**${entry.since ? ` (since ${entry.since})` : ''}`);
  if (entry.issue) parts.push(firstSentence(entry.issue));
  parts.push(`(${FLAGGED_LINK})`);
  return parts.join(' ');
}

function renderColumnRows(table, semanticsTable, envIndex, domainByTable, domain) {
  const collapsed = planAuditCollapse(table, envIndex, semanticsTable);
  const rows = [];

  for (const member of table.columns.values()) {
    if (collapsed.has(member.name)) continue;
    const column = member.base;
    const notes = [];

    if (table.indexes.get('PRIMARY')?.base.columns.includes(member.name)) notes.push('PK');
    if (column.autoIncrement) notes.push('AUTO_INCREMENT');
    if (column.generated) notes.push(`GENERATED ${column.generated.mode} AS (${column.generated.expression})`);

    const fk = describeForeignKey(table, member.name, domainByTable, domain);
    if (fk) notes.push(fk);

    // מסמנים נוכחות-עמודה רק כשהיא שונה מנוכחות הטבלה. בטבלה שקיימת בסביבה אחת
    // כל עמודותיה קיימות רק שם, וסימון פר-עמודה היה חוזר על אותה עובדה עשרות פעמים.
    if (member.presence !== table.presence) {
      notes.push(
        `[env] column is ${presenceLabel(member.presence)}`
        + presenceStatusSuffix(envIndex, `column:${table.name}.${member.name}`),
      );
    }
    notes.push(...envMarksFor(envIndex, `column:${table.name}.${member.name}`));

    const semantics = semanticsTable?.columns?.[member.name];
    const mark = flagMark(semantics);
    if (mark) notes.push(mark);
    if (semantics?.note) notes.push(semantics.note);

    rows.push([
      `\`${member.name}\``,
      `\`${column.type}\``,
      column.nullable ? 'yes' : 'no',
      column.default === undefined || column.default === 'NULL' ? '-' : `\`${column.default}\``,
      notes.length > 0 ? escapeCell(notes.join(' · ')) : '',
    ]);
  }

  if (collapsed.size > 0) {
    const parts = [...collapsed];
    const detail = collapsed.has('updated_by')
      ? `standard audit trio (${parts.join(', ')}); updated_by is FK -> users.id (SET NULL)`
      : `standard audit columns (${parts.join(', ')})`;
    const fileHint = collapsed.has('updated_by') && domain !== 'user' ? ' [user.md]' : '';
    rows.push(['`audit`', '-', '-', '-', `${detail}${fileHint} - see legend`]);
  }

  return rows;
}

function renderTableBlock(table, semantics, envIndex, domainByTable, incoming) {
  const semanticsTable = semantics.tables[table.name];
  const domain = semanticsTable.domain;
  const lines = [];

  lines.push(`## ${table.name}`);
  lines.push('');

  const meta = [presenceLabel(table.presence)];
  if (table.base.engine) meta.push(`${table.base.engine} / ${table.base.charset ?? 'charset not declared'}`);
  else meta.push('no ENGINE/CHARSET/COLLATE clause');
  if (semanticsTable.status) {
    meta.push(`**${semanticsTable.status}**${semanticsTable.since ? ` since ${semanticsTable.since}` : ''}`);
  }
  if (semanticsTable.phone) meta.push('[phone]');
  lines.push(meta.join('  |  '));
  lines.push('');

  if (semanticsTable.purpose) {
    lines.push(semanticsTable.purpose);
    lines.push('');
  }
  if (semanticsTable.status) {
    lines.push(`**${semanticsTable.status}:** ${flagMark(semanticsTable, { withStatus: false })}`);
    lines.push('');
  }
  if (semanticsTable.note) {
    lines.push(`**Note:** ${semanticsTable.note}`);
    lines.push('');
  }
  if (semanticsTable.phone) {
    lines.push(`**[phone]** ${semanticsTable.phone}`);
    lines.push('');
  }

  const tableEnvMarks = [
    ...(table.presence !== 'both'
      ? [`[env] table exists in ${presenceLabel(table.presence)}${presenceStatusSuffix(envIndex, `table:${table.name}`)}`
        + ' - every column below exists only there too']
      : []),
    ...envMarksFor(envIndex, `table:${table.name}`),
  ];
  for (const mark of tableEnvMarks) lines.push(`- ${mark}`);
  if (tableEnvMarks.length > 0) lines.push('');

  const rows = renderColumnRows(table, semanticsTable, envIndex, domainByTable, domain);
  lines.push('| column | type | null | default | notes |');
  lines.push('|---|---|---|---|---|');
  for (const row of rows) lines.push(`| ${row.join(' | ')} |`);
  lines.push('');

  if (table.indexes.size > 0) {
    // אינדקס שרק מגבה FK שכבר מוצג בשורת העמודה אינו מוסיף מידע, והוא חוזר
    // בכל טבלה. מקובץ לשורה אחת כדי שהאינדקסים המשמעותיים יישארו נראים.
    const backing = [];
    const meaningful = [];
    for (const member of table.indexes.values()) {
      const fk = table.foreignKeys.get(member.name);
      const isBacking = fk
        && fk.base.columns.join() === member.base.columns.join()
        && member.presence === table.presence
        && !semanticsTable.indexes?.[member.name]
        && envMarksFor(envIndex, `index:${table.name}.${member.name}`).length === 0;
      (isBacking ? backing : meaningful).push(member);
    }

    lines.push('Indexes:');
    for (const member of meaningful) {
      const label = member.name === 'PRIMARY' ? 'PRIMARY' : `\`${member.name}\` ${member.base.type}`;
      const parts = [`${label} (${member.base.columns.join(', ')})`];
      if (member.presence !== table.presence) {
        parts.push(
          `[env] index exists in ${presenceLabel(member.presence)}`
          + presenceStatusSuffix(envIndex, `index:${table.name}.${member.name}`),
        );
      }
      parts.push(...envMarksFor(envIndex, `index:${table.name}.${member.name}`));
      const semanticsIndex = semanticsTable.indexes?.[member.name];
      const indexMark = flagMark(semanticsIndex);
      if (indexMark) parts.push(indexMark);
      if (semanticsIndex?.note) parts.push(semanticsIndex.note);
      lines.push(`- ${parts.join(' - ')}`);
    }
    if (backing.length > 0) {
      lines.push(`- plus ${backing.length} index(es) that only back a foreign key shown above: `
        + backing.map((member) => `\`${member.name}\``).join(', '));
    }
    lines.push('');
  }

  const composite = [...table.foreignKeys.values()].filter((member) => member.base.columns.length > 1);
  if (composite.length > 0) {
    lines.push('Composite foreign keys:');
    for (const member of composite) {
      lines.push(
        `- \`${member.name}\` (${member.base.columns.join(', ')}) -> `
        + `${member.base.referencedTable}(${member.base.referencedColumns.join(', ')}) (${member.base.onDelete})`,
      );
    }
    lines.push('');
  }

  const references = incoming.get(table.name) ?? [];
  const { audit: auditReferences, real: realReferences } = splitAuditReferences(references);
  const referenceParts = realReferences.map((reference) => {
    const referenceDomain = domainByTable.get(reference.table);
    const fileHint = referenceDomain && referenceDomain !== domain ? ` [${referenceDomain}.md]` : '';
    return `${reference.table}.${reference.columns.join(', ')}${fileHint}`;
  });
  if (auditReferences.length > 0) {
    referenceParts.push(`plus the audit \`updated_by\` column of ${auditReferences.length} tables`);
  }
  lines.push(`Referenced by: ${referenceParts.length > 0 ? referenceParts.join(' · ') : 'nothing'}`);
  lines.push('');

  return lines.join('\n');
}

function renderBanner(hash) {
  return [
    '<!-- GENERATED FILE - DO NOT EDIT. Edit docs/db/semantics.json and regenerate. -->',
    '',
    '> Generated by `node scripts/db-schema.mjs generate` from `kolel.sql` (production, MySQL 8.0)',
    '> and `kolel-xampp.sql` (dev, MariaDB 10.4). Production is the baseline; anything that differs',
    '> between the environments is marked `[env]`.',
    '>',
    '> **This describes the two SQL dump files, not the live database.** A schema change that was not',
    '> exported into them is invisible here - ask for a fresh export when the change is recent.',
    '>',
    `> dumps-hash: \`${hash}\``,
  ].join('\n');
}

const LEGEND = [
  '## Legend',
  '',
  '- Types, defaults, indexes and foreign keys are read from the dumps. Everything under `notes`',
  '  that is not a key or an `[env]` mark comes from `docs/db/semantics.json`.',
  '- `null` = whether NULL is allowed. `default` `-` = no default declared; a nullable column with',
  '  no explicit default defaults to NULL.',
  '- `FK -> table.column (ON DELETE action)`. `[file.md]` = the domain file that owns the target table.',
  '- The `audit` row stands for the standard trio: `created_at` TIMESTAMP NOT NULL DEFAULT',
  '  CURRENT_TIMESTAMP, `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE',
  '  CURRENT_TIMESTAMP, `updated_by` int NULL FK -> users.id (SET NULL). Any column that deviates,',
  '  differs between environments, or carries a note or a flag is spelled out as its own row instead.',
  '- `[phone]` = the IVR app under `phone/` reads or writes here. Read `.cursor/rules/phone.mdc`',
  '  before changing the table or the logic around it.',
  '- A `note` and a flag are different things. A `note` explains what the entity is and how it is',
  '  used - it is not a warning. A flag means there is a problem or an open decision. An entity can',
  '  carry both.',
  '- Flag vocabulary - a closed set on one axis: what you may do with the entity.',
  '  **DEPRECATED** = decided to remove. Do not read or write it; it may be dropped once the',
  '  precondition in `flagged.md` is honoured.',
  '  **NEEDS_DECISION** = not decided yet. Do not rely on it, do not act on it, and stop and report',
  '  if your task touches it.',
  '  **FROZEN** = a decision exists and is not yours to change. Leave it exactly as today, do not',
  '  drop it, do not extend the dependency, and stop and report if your task changes its behaviour.',
  '- A flag carries only the action. The full reason, the evidence and the code anchor live in',
  `  ${FLAGGED_LINK}, which lists every flagged entity in the schema in one place.`,
  '- Time and timezone semantics of DATE / DATETIME / TIMESTAMP columns are not repeated here:',
  '  see `.cursor/rules/time-handling.mdc`.',
].join('\n');

function renderDomainFile(domain, tables, semantics, envIndex, domainByTable, incoming, hash) {
  const description = semantics.domains[domain]?.description;
  const sections = [
    renderBanner(hash),
    '',
    `# ${domain}`,
    '',
    ...(description ? [description, ''] : []),
    LEGEND,
    '',
    '---',
    '',
  ];
  for (const table of tables) {
    sections.push(renderTableBlock(table, semantics, envIndex, domainByTable, incoming));
    sections.push('---');
    sections.push('');
  }
  return `${sections.join('\n').trimEnd()}\n`;
}

function firstSentence(text) {
  if (!text) return '';
  const match = /^(.*?[.!?])(\s|$)/s.exec(text);
  return (match ? match[1] : text).replace(/\s+/g, ' ');
}

function renderIndexFile(union, semantics, envIndex, domainByTable, incoming, hash) {
  const lines = [
    renderBanner(hash),
    '',
    '# Database catalog - index',
    '',
    'One row per table. This file is for routing only: it answers "which file describes this table"',
    'and "what else is involved". Column-level detail lives in the domain file.',
    '',
    `Anything in the \`flags\` column means a problem or an open decision is recorded. ${FLAGGED_LINK}`,
    'lists every flagged table, column and index in the schema, with the full reason for each.',
    '',
    '| table | file | purpose | refs | referenced by | flags |',
    '|---|---|---|---|---|---|',
  ];

  for (const table of union.values()) {
    const semanticsTable = semantics.tables[table.name];
    const domain = semanticsTable.domain;

    const refs = [...new Set([...table.foreignKeys.values()].map((fk) => fk.base.referencedTable))]
      .filter((name) => name !== table.name)
      .sort();
    const { audit: auditReferences, real: realReferences } = splitAuditReferences(incoming.get(table.name) ?? []);
    const referencedBy = [...new Set(realReferences.map((reference) => reference.table))].sort();
    if (auditReferences.length > 0) referencedBy.push(`+${auditReferences.length} via audit updated_by`);

    const flags = [];
    if (semanticsTable.status) flags.push(`**${semanticsTable.status}**`);
    if (semanticsTable.phone) flags.push('[phone]');

    if (table.presence !== 'both') {
      flags.push(`[env] ${presenceLabel(table.presence)}`);
    } else {
      const scopes = [];
      if (envMarksFor(envIndex, `table:${table.name}`).length > 0) scopes.push('table');
      if ([...table.columns.keys()].some(
        (name) => envMarksFor(envIndex, `column:${table.name}.${name}`).length > 0,
      )) scopes.push('columns');
      if ([...table.indexes.keys()].some(
        (name) => table.indexes.get(name).presence !== 'both'
          || envMarksFor(envIndex, `index:${table.name}.${name}`).length > 0,
      )) scopes.push('indexes');
      if (scopes.length > 0) flags.push(`[env] ${scopes.join('+')}`);
    }

    const flagged = [
      ...Object.values(semanticsTable.columns ?? {}),
      ...Object.values(semanticsTable.indexes ?? {}),
    ].filter((entry) => entry.status).length;
    if (flagged > 0) flags.push(`${flagged} flagged ${flagged === 1 ? 'column' : 'columns'}`);

    lines.push(
      `| \`${table.name}\` | [${domain}.md](${domain}.md) | ${escapeCell(firstSentence(semanticsTable.purpose)) || '-'} `
      + `| ${refs.join(', ') || '-'} | ${referencedBy.join(', ') || '-'} | ${flags.join(' ') || '-'} |`,
    );
  }

  lines.push('');
  return `${lines.join('\n')}\n`;
}

/** סדר הסקציות הוא "כמה זה בר-מחיקה", מהמותר לאסור. */
const FLAG_ORDER = ['DEPRECATED', 'NEEDS_DECISION', 'FROZEN'];

function renderFlaggedFile(union, semantics, hash) {
  const collected = { DEPRECATED: [], NEEDS_DECISION: [], FROZEN: [] };

  for (const [tableName, entry] of Object.entries(semantics.tables)) {
    if (!union.has(tableName)) continue;
    if (entry.status) {
      collected[entry.status].push({ entity: tableName, kind: 'table', domain: entry.domain, since: entry.since, issue: entry.issue });
    }
    for (const [columnName, columnEntry] of Object.entries(entry.columns ?? {})) {
      if (!columnEntry.status) continue;
      collected[columnEntry.status].push({
        entity: `${tableName}.${columnName}`, kind: 'column', domain: entry.domain, since: columnEntry.since, issue: columnEntry.issue,
      });
    }
    for (const [indexName, indexEntry] of Object.entries(entry.indexes ?? {})) {
      if (!indexEntry.status) continue;
      collected[indexEntry.status].push({
        entity: `${tableName}.${indexName}`, kind: 'index', domain: entry.domain, since: indexEntry.since, issue: indexEntry.issue,
      });
    }
  }

  const headings = {
    DEPRECATED: 'DEPRECATED - decided to remove. Do not read or write it; it may be dropped once the precondition below is honoured.',
    NEEDS_DECISION: 'NEEDS_DECISION - not decided yet. Do not rely on it and do not act on it; a decision is needed first.',
    FROZEN: 'FROZEN - a decision exists and is not yours to change. Not a cleanup candidate; do not drop.',
  };

  const lines = [
    renderBanner(hash),
    '',
    '# Flagged entities',
    '',
    'Every table, column and index that carries a flag, in one place, ordered by how removable it',
    'is. This is the working list for a DB cleanup round: what may be removed, what is deliberately',
    'kept, and what needs a decision first. An entity that is absent from this file carries no flag.',
    '',
    'The domain files repeat only the flag and the first sentence of each issue. The full reason,',
    'the evidence and the code anchor are here.',
    '',
  ];

  for (const status of FLAG_ORDER) {
    const items = collected[status];
    lines.push(`## ${headings[status]}`);
    lines.push('');
    if (items.length === 0) {
      lines.push('None.');
      lines.push('');
      continue;
    }
    lines.push('| entity | kind | file | since | issue |');
    lines.push('|---|---|---|---|---|');
    for (const item of items) {
      lines.push(
        `| \`${item.entity}\` | ${item.kind} | [${item.domain}.md](${item.domain}.md) `
        + `| ${item.since ?? '-'} | ${escapeCell(item.issue ?? '')} |`,
      );
    }
    lines.push('');
  }

  return `${lines.join('\n')}\n`;
}

// ---------------------------------------------------------------------------
// דוח השינויים - הסקריפט מדווח בעצמו, בלי תלות בגיט
// ---------------------------------------------------------------------------

function describeChange(filePath, content) {
  if (!existsSync(filePath)) return { state: 'new', detail: `${content.split('\n').length} שורות` };
  const existing = readFileSync(filePath, 'utf8');
  if (existing === content) return { state: 'unchanged', detail: '' };
  const before = existing.split('\n').length;
  const after = content.split('\n').length;
  const delta = after - before;
  return { state: 'changed', detail: delta === 0 ? 'אותו מספר שורות' : `${delta > 0 ? '+' : ''}${delta} שורות` };
}

// ---------------------------------------------------------------------------
// פקודות
// ---------------------------------------------------------------------------

function parseArguments(argv) {
  const options = { command: argv[0] ?? 'help', verbose: false, json: false, ...DEFAULTS };
  for (let i = 1; i < argv.length; i += 1) {
    const argument = argv[i];
    if (argument === '--verbose' || argument === '-v') options.verbose = true;
    else if (argument === '--json') options.json = true;
    else if (argument === '--dev') { options.dev = argv[i + 1]; i += 1; }
    else if (argument === '--prod') { options.prod = argv[i + 1]; i += 1; }
    else if (argument === '--known') { options.knownDifferences = argv[i + 1]; i += 1; }
    else if (argument === '--semantics') { options.semantics = argv[i + 1]; i += 1; }
    else if (argument === '--out') { options.out = argv[i + 1]; i += 1; }
    else throw new Error(`ארגומנט לא מזוהה: ${argument}`);
  }
  return options;
}

function runCheck(options) {
  const devPath = resolve(ROOT, options.dev);
  const prodPath = resolve(ROOT, options.prod);
  const knownPath = resolve(ROOT, options.knownDifferences);

  for (const [label, filePath] of [['dev', devPath], ['prod', prodPath]]) {
    if (!existsSync(filePath)) {
      console.error(`קובץ ${label} לא נמצא: ${filePath}`);
      return EXIT.parseFailure;
    }
  }

  const dev = parseDump(devPath, 'dev');
  const prod = parseDump(prodPath, 'prod');

  console.log('בדיקת התאמה בין שתי סכמות ה-DB');
  console.log(`  dev  : ${options.dev}`);
  console.log(`  prod : ${options.prod}`);
  console.log('');

  const allFailures = [
    ...dev.failures.map((failure) => ({ ...failure, source: options.dev })),
    ...prod.failures.map((failure) => ({ ...failure, source: options.prod })),
  ];

  if (allFailures.length > 0) {
    console.error(`כשל פירוק - ${allFailures.length} פריטים לא פורקו. אין להסתמך על תוצאת ההשוואה.`);
    for (const failure of allFailures) {
      console.error(`  ${failure.source}:${failure.line}  ${failure.message}`);
    }
    return EXIT.parseFailure;
  }

  const devCounts = countSchema(dev.schema);
  const prodCounts = countSchema(prod.schema);
  printCounts(devCounts, prodCounts);
  console.log('');

  const log = createNormalizationLog();
  const { differences, undetermined, derivedFromTable } = compareSchemas(dev.schema, prod.schema, log);

  const known = loadKnownDifferences(knownPath);
  if (known.missing) {
    console.log(`רשימת ההבדלים המאושרים לא קיימת (${options.knownDifferences}) - כל ההבדלים יוצגו כחדשים.`);
    console.log('');
  }
  const { isNew, accepted, deferred, stale } = partitionByKnown(differences, known.entries);

  if (isNew.length === 0) {
    console.log('הבדלים חדשים: אין.');
  } else {
    console.log(`הבדלים חדשים: ${isNew.length}`);
    console.log('');
    isNew.forEach((difference, index) => {
      printDifference(difference, index + 1);
      console.log('');
    });
  }

  if (deferred.length > 0) {
    console.log('');
    console.log(`פערים שנרשמו וטרם הוכרעו: ${deferred.length}`);
    for (const difference of deferred) {
      printDeferred(difference, options.verbose);
    }
    if (!options.verbose) console.log('  (הרץ עם --verbose לנימוק של כל פער)');
    console.log('');
  }

  console.log(`הבדלים ידועים ומאושרים: ${accepted.length}`);
  if (options.verbose && accepted.length > 0) {
    for (const difference of accepted) {
      console.log(`  - ${difference.subject} (${difference.reason})`);
    }
  }

  if (derivedFromTable > 0) {
    console.log(
      `הבדלי collation ברמת עמודה שנובעים מהבדל ברמת הטבלה: ${derivedFromTable} (לא נספרים בנפרד)`,
    );
  }

  if (stale.length > 0) {
    console.log('');
    console.log(`רשומות מיושנות ברשימת המאושרים: ${stale.length} - ההבדל כבר לא קיים, אפשר להסיר.`);
    for (const entry of stale) {
      console.log(`  - ${entry.key}`);
    }
  }

  if (undetermined.length > 0) {
    console.log('');
    console.log(`לא ניתן להשוואה מה-dump: ${undetermined.length}`);
    if (options.verbose) {
      for (const item of undetermined) {
        console.log(`  - ${item.subject}: dev=${item.dev} prod=${item.prod}`);
      }
    } else {
      console.log('  (הרץ עם --verbose לפירוט)');
    }
  }

  if (options.verbose) {
    console.log('');
    console.log('נרמולים שהופעלו');
    if (log.entries.size === 0) {
      console.log('  אין');
    } else {
      for (const [rule, details] of log.entries) {
        console.log(`  ${rule}: ${details.size} מופעים`);
      }
    }
  }

  if (isNew.length > 0) {
    console.log('');
    console.log(
      'טיוטה להוספה ל-' + options.knownDifferences
      + ' - כרישום בלבד. שנה status ל-accepted רק אחרי הכרעה מפורשת:',
    );
    console.log(JSON.stringify(isNew.map(toKnownDifferenceEntry), null, 2));
    return EXIT.differences;
  }

  return deferred.length > 0 ? EXIT.openGaps : EXIT.ok;
}

/**
 * ייצור הקטלוג. כתיבה מלאה של כל קבצי הפלט בכל הרצה - הפלט אינו מחזיק שום ידע
 * מקורי (הידע ב-semantics.json), ולכן כתיבה-מחדש אינה יכולה לאבד דבר, ובלעדיה
 * הסקריפט היה צריך parser לפורמט של עצמו.
 */
function runGenerate(options) {
  const devPath = resolve(ROOT, options.dev);
  const prodPath = resolve(ROOT, options.prod);
  const outDir = resolve(ROOT, options.out);

  for (const [label, filePath] of [['dev', devPath], ['prod', prodPath]]) {
    if (!existsSync(filePath)) {
      console.error(`קובץ ${label} לא נמצא: ${filePath}`);
      return EXIT.parseFailure;
    }
  }

  const dev = parseDump(devPath, 'dev');
  const prod = parseDump(prodPath, 'prod');
  const allFailures = [
    ...dev.failures.map((failure) => ({ ...failure, source: options.dev })),
    ...prod.failures.map((failure) => ({ ...failure, source: options.prod })),
  ];
  if (allFailures.length > 0) {
    console.error(`כשל פירוק - ${allFailures.length} פריטים לא פורקו. לא נכתב שום קובץ.`);
    for (const failure of allFailures) console.error(`  ${failure.source}:${failure.line}  ${failure.message}`);
    return EXIT.parseFailure;
  }

  const union = buildUnion(dev.schema, prod.schema);
  const semantics = loadSemantics(resolve(ROOT, options.semantics));

  const errors = validateSemantics(semantics, union);
  if (errors.length > 0) {
    console.error(`ולידציית הקלט נכשלה - ${errors.length} בעיות. לא נכתב שום קובץ.`);
    for (const error of errors) console.error(`  - ${error}`);
    console.error('');
    console.error('הערה שמצביעה על ישות שאינה בסכמה אינה מתוקנת אוטומטית: היא יכולה לנבוע');
    console.error('ממחיקה (ואז יש להסיר אותה) או משינוי-שם (ואז יש להעביר אותה), ואי-אפשר להבחין.');
    return EXIT.parseFailure;
  }

  const known = loadKnownDifferences(resolve(ROOT, options.knownDifferences));
  const { differences } = compareSchemas(dev.schema, prod.schema, null);
  const envIndex = buildEnvIndex(differences, known.entries);

  const hash = createHash('sha256')
    .update(readFileSync(devPath))
    .update(readFileSync(prodPath))
    .digest('hex')
    .slice(0, 12);

  const domainByTable = new Map(
    [...union.keys()].map((name) => [name, semantics.tables[name].domain]),
  );
  const incoming = buildIncomingReferences(union);

  const byDomain = new Map(Object.keys(semantics.domains).map((domain) => [domain, []]));
  for (const table of union.values()) byDomain.get(domainByTable.get(table.name)).push(table);

  const outputs = new Map();
  outputs.set('index.md', renderIndexFile(union, semantics, envIndex, domainByTable, incoming, hash));
  for (const [domain, tables] of byDomain) {
    if (tables.length === 0) continue;
    outputs.set(
      `${domain}.md`,
      renderDomainFile(domain, tables, semantics, envIndex, domainByTable, incoming, hash),
    );
  }
  outputs.set('flagged.md', renderFlaggedFile(union, semantics, hash));

  console.log('ייצור קטלוג ה-DB');
  console.log(`  קלט : ${options.dev} · ${options.prod} · ${options.semantics} · ${options.knownDifferences}`);
  console.log(`  פלט : ${options.out}`);
  console.log(`  גיבוב שני ה-dumps: ${hash}`);
  console.log('');

  mkdirSync(outDir, { recursive: true });
  const summary = { new: 0, changed: 0, unchanged: 0 };
  for (const [name, content] of outputs) {
    const filePath = join(outDir, name);
    const change = describeChange(filePath, content);
    summary[change.state] += 1;
    if (change.state !== 'unchanged') writeFileSync(filePath, content, 'utf8');
    const label = { new: 'חדש    ', changed: 'שונה   ', unchanged: 'ללא שינוי' }[change.state];
    console.log(`  ${label}  ${name}${change.detail ? `  (${change.detail})` : ''}`);
  }

  const orphans = readdirSync(outDir)
    .filter((name) => name.endsWith('.md') && !outputs.has(name));
  if (orphans.length > 0) {
    console.log('');
    console.log(`קבצי markdown ב-${options.out} שאינם מיוצרים יותר: ${orphans.join(', ')}`);
    console.log('  (לא נמחקו - בדוק אם דומיין נעלם או שמו שונה)');
  }

  console.log('');
  console.log(`סיכום: ${summary.new} חדשים, ${summary.changed} שונו, ${summary.unchanged} ללא שינוי.`);
  if (summary.new === 0 && summary.changed === 0) {
    console.log('אין שינוי בפלט - כלומר אף אחד מהקלטים לא השתנה מאז הייצור הקודם.');
  }
  return EXIT.ok;
}

function printUsage() {
  console.log(`db-schema - השוואה סמנטית בין שתי סכמות ה-DB, וייצור קטלוג נגזר

שימוש:
  node scripts/db-schema.mjs check [אפשרויות]
  node scripts/db-schema.mjs generate [אפשרויות]

אפשרויות:
  --verbose, -v      פירוט: נימוק לכל פער, הבדלים מאושרים, נרמולים, ומה לא ניתן להשוואה
  --dev <path>       ברירת מחדל: ${DEFAULTS.dev}
  --prod <path>      ברירת מחדל: ${DEFAULTS.prod}
  --known <path>     ברירת מחדל: ${DEFAULTS.knownDifferences}
  --semantics <path> ברירת מחדל: ${DEFAULTS.semantics}  (generate בלבד)
  --out <dir>        ברירת מחדל: ${DEFAULTS.out}  (generate בלבד)

קודי יציאה:
  ${EXIT.ok} - check: אין הבדלים חדשים ואין פערים פתוחים. generate: הצליח
  ${EXIT.differences} - check: נמצאו הבדלים חדשים
  ${EXIT.parseFailure} - כשל פירוק או ולידציה. ב-generate לא נכתב אף קובץ
  ${EXIT.openGaps} - check: אין הבדלים חדשים, אך יש פערים שנרשמו וטרם הוכרעו`);
}

function main() {
  let options;
  try {
    options = parseArguments(process.argv.slice(2));
  } catch (error) {
    console.error(error.message);
    printUsage();
    process.exit(EXIT.usage);
  }

  const commands = { check: runCheck, generate: runGenerate };
  if (options.command in commands) {
    try {
      process.exit(commands[options.command](options));
    } catch (error) {
      console.error(error.message);
      process.exit(EXIT.parseFailure);
    }
  }

  printUsage();
  process.exit(options.command === 'help' ? EXIT.ok : EXIT.usage);
}

main();
