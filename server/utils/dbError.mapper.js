import { AppError } from "./AppError.js";

const CONSTRAINT_FIELD_OVERRIDES = {};

let knownTablePrefixes = [];

export async function initTablePrefixes(pool) {
  try {
    const [rows] = await pool.query(
      `SELECT TABLE_NAME FROM INFORMATION_SCHEMA.TABLES
       WHERE TABLE_SCHEMA = DATABASE() AND TABLE_TYPE = 'BASE TABLE'`,
    );
    knownTablePrefixes = rows
      .map((r) => r.TABLE_NAME)
      .sort((a, b) => b.length - a.length);
  } catch (err) {
    console.warn("[dbError.mapper] failed to load table names:", err.message);
  }
}

function extractDuplicateKeyInfo(message = "") {
  const match = message.match(
    /for key ['`"](?:(?<table>[^.'`"]+)\.)?(?<constraint>[^'`"]+)['`"]/i,
  );

  if (!match?.groups?.constraint) {
    return { tableName: undefined, constraintName: undefined };
  }

  return {
    tableName: match.groups.table,
    constraintName: match.groups.constraint,
  };
}

function normalizeConstraintToField(constraintName, tableName) {
  if (!constraintName || constraintName === "PRIMARY") {
    return undefined;
  }

  if (CONSTRAINT_FIELD_OVERRIDES[constraintName]) {
    return CONSTRAINT_FIELD_OVERRIDES[constraintName];
  }

  const prefixes = ["uq_", "uk_", "uniq_", "unique_", "idx_", "ix_"];
  let normalized = constraintName;

  for (const prefix of prefixes) {
    if (normalized.startsWith(prefix)) {
      normalized = normalized.slice(prefix.length);
      break;
    }
  }

  if (tableName && normalized.startsWith(`${tableName}_`)) {
    normalized = normalized.slice(tableName.length + 1);
  } else if (!tableName) {
    for (const knownTable of knownTablePrefixes) {
      if (normalized.startsWith(`${knownTable}_`)) {
        normalized = normalized.slice(knownTable.length + 1);
        break;
      }
    }
  }

  if (normalized.startsWith("fk_")) {
    return undefined;
  }

  if (!normalized || normalized.includes(".") || normalized.includes(",")) {
    return undefined;
  }

  return normalized;
}

function extractFieldFromConstraint(message = "") {
  const { tableName, constraintName } = extractDuplicateKeyInfo(message);
  return normalizeConstraintToField(constraintName, tableName);
}

function extractFkInfo(msg = "") {
  return {
    field: msg.match(/FOREIGN KEY \(([^)]+)\)/i)?.[1]?.replace(/[`"' ]/g, ""),
    constraint: msg.match(/CONSTRAINT\s+[`'"]([^`'"]+)[`'"]/i)?.[1],
  };
}

/**
 * מזהה שגיאת mysql2 (query/protocol) להבדיל משגיאות Node/JS אחרות שנושאות `code`
 * (למשל ENOENT / ECONNREFUSED כללית). משמש את הגבול המרכזי ב-app.js כדי להפעיל
 * את mapDbError רק על שגיאות DB אמיתיות ולא לתייג שגיאה זרה כ-DB_ERROR.
 */
export function isMysqlError(error) {
  if (!error || typeof error !== "object" || error instanceof AppError) {
    return false;
  }
  if (error.sqlMessage !== undefined || error.sqlState !== undefined) {
    return true;
  }
  return typeof error.code === "string" && /^(ER_|WARN_|PROTOCOL_)/.test(error.code);
}

export function mapDbError(error) {
  if (!error?.code) {
    return null;
  }

  const msg = error.sqlMessage ?? error.message ?? "";

  if (error.code === "ER_CHECK_CONSTRAINT_VIOLATED") {
    const constraint = msg.match(/CONSTRAINT ['`"]([^'`"]+)['`"]/i)?.[1];
    return new AppError({
      statusCode: 400,
      code: "VALIDATION_ERROR",
      message: "ערך לא חוקי",
      details: {
        source: "db",
        mysqlCode: error.code,
        ...(constraint ? { constraint } : {}),
      },
    });
  }

  if (error.code === "ER_DUP_ENTRY") {
    const { constraintName } = extractDuplicateKeyInfo(msg);

    if (constraintName === "uq_avreich_seder_period") {
      return new AppError({
        statusCode: 409,
        code: "ASSIGNMENT_OVERLAP",
        message: "שיוך כבר קיים לתאריך הזה",
        fields: { valid_from: "שיוך כבר קיים לתאריך הזה" },
        details: {
          source: "db",
          mysqlCode: error.code,
          constraint: constraintName,
        },
      });
    }

    if (constraintName === "uq_bonus_report") {
      return new AppError({
        statusCode: 409,
        code: "BONUS_ALREADY_REPORTED",
        message: "התוספת כבר דווחה לתקופה זו",
        fields: { bonus_code: "כבר דווח" },
        details: {
          source: "db",
          mysqlCode: error.code,
          constraint: constraintName,
        },
      });
    }

    if (constraintName === "uq_bonus_types_code") {
      return new AppError({
        statusCode: 409,
        code: "BONUS_CODE_TAKEN",
        message: "קוד התוספת כבר קיים",
        fields: { code: "code כבר קיים" },
        details: {
          source: "db",
          mysqlCode: error.code,
          constraint: constraintName,
        },
      });
    }

    if (constraintName === "uq_option_per_type") {
      return new AppError({
        statusCode: 409,
        code: "BONUS_OPTION_DUPLICATE",
        message: "ערך אופציה כפול עבור התוספת",
        fields: { options: "value חייב להיות ייחודי בתוך אופציות התוספת" },
        details: {
          source: "db",
          mysqlCode: error.code,
          constraint: constraintName,
        },
      });
    }

    if (constraintName === "uq_seder_bonus") {
      return new AppError({
        statusCode: 409,
        code: "BONUS_SEDER_DUPLICATE",
        message: "שיוך כפול בין תוספת לסדר",
        fields: { seder_ids: "סדר משויך פעמיים" },
        details: {
          source: "db",
          mysqlCode: error.code,
          constraint: constraintName,
        },
      });
    }

    if (constraintName === "uq_reminder_stream") {
      return new AppError({
        statusCode: 409,
        code: "REMINDER_STREAM_EXISTS",
        message: "כבר קיים זרם תזכורת לתוספת זו",
        details: {
          source: "db",
          mysqlCode: error.code,
          constraint: constraintName,
        },
      });
    }

    if (constraintName === "uq_seder_pattern_from") {
      return new AppError({
        statusCode: 409,
        code: "PATTERN_EXISTS",
        message: "כבר קיימת תבנית לסדר זה מתאריך זה",
        fields: { effective_from: "כבר קיימת תבנית לתאריך זה" },
        details: {
          source: "db",
          mysqlCode: error.code,
          constraint: constraintName,
        },
      });
    }

    if (constraintName === "uq_day_override_date" || constraintName === "uq_seder_override_date") {
      // backstop ל-race על PUT /days/:date מקבילי (replace-מלא מוחק-ואז-מכניס
      // באותה טרנזקציה, כך שבקשה בודדת לא נתקלת בזה בזרימה הרגילה).
      return new AppError({
        statusCode: 409,
        code: "DATE_OVERRIDE_CONFLICT",
        message: "היום עודכן במקביל - נסה לרענן ולשוב",
        details: {
          source: "db",
          mysqlCode: error.code,
          constraint: constraintName,
        },
      });
    }

    if (constraintName === "uq_schedule_effective") {
      return new AppError({
        statusCode: 409,
        code: "SCHEDULE_PERIOD_EXISTS",
        message: "כבר קיימת הגדרה לתאריך זה",
        fields: { effective_from: "כבר קיימת הגדרה לתאריך זה" },
        details: {
          source: "db",
          mysqlCode: error.code,
          constraint: constraintName,
        },
      });
    }

    const field = extractFieldFromConstraint(msg);
    return new AppError({
      statusCode: 409,
      code: "DUPLICATE_VALUE",
      message: "ערך כבר קיים במערכת",
      fields: field ? { [field]: "הערך כבר קיים" } : undefined,
      details: {
        source: "db",
        mysqlCode: error.code,
        ...(constraintName ? { constraint: constraintName } : {}),
      },
    });
  }

  if (error.code === "ER_BAD_NULL_ERROR") {
    const field = msg.match(/Column ['`"]([^'`"]+)['`"] cannot be null/i)?.[1];
    return new AppError({
      statusCode: 400,
      code: "VALIDATION_ERROR",
      message: "חסר שדה חובה",
      fields: field ? { [field]: "שדה חובה" } : undefined,
      details: {
        source: "db",
        mysqlCode: error.code,
        ...(field ? {} : { constraint: "required_column" }),
      },
    });
  }

  if (
    error.code === "ER_NO_REFERENCED_ROW_2" ||
    error.code === "ER_ROW_IS_REFERENCED_2"
  ) {
    const { field, constraint } = extractFkInfo(msg);
    return new AppError({
      statusCode: 409,
      code: "FOREIGN_KEY_VIOLATION",
      message: "קשר לישות נדרש אינו תקין",
      fields: field ? { [field]: "ערך לא חוקי" } : undefined,
      details: {
        source: "db",
        mysqlCode: error.code,
        ...(constraint ? { constraint } : {}),
      },
    });
  }

  if (error.code === "ER_DATA_TOO_LONG") {
    const field = msg.match(/for column ['`"]([^'`"]+)['`"]/i)?.[1];
    return new AppError({
      statusCode: 400,
      code: "VALIDATION_ERROR",
      message: "הערך ארוך מדי",
      fields: field ? { [field]: "הערך ארוך מדי" } : undefined,
      details: { source: "db", mysqlCode: error.code },
    });
  }

  if (error.code === "WARN_DATA_TRUNCATED") {
    const field = msg.match(/for column ['`"]([^'`"]+)['`"]/i)?.[1];
    return new AppError({
      statusCode: 400,
      code: "VALIDATION_ERROR",
      message: "ערך לא חוקי",
      fields: field ? { [field]: "ערך לא חוקי" } : undefined,
      details: { source: "db", mysqlCode: error.code },
    });
  }

  return new AppError({
    statusCode: 500,
    code: "DB_ERROR",
    message: "שגיאת מסד נתונים",
    details: {
      source: "db",
      mysqlCode: error.code,
    },
  });
}

export function rethrowAsAppError(error) {
  if (error instanceof AppError) {
    throw error;
  }

  const mappedDbError = mapDbError(error);
  if (mappedDbError) {
    throw mappedDbError;
  }

  console.error("[unhandled error]", error);
  throw new AppError({
    statusCode: 500,
    code: "INTERNAL_ERROR",
    message: "שגיאה פנימית",
  });
}
