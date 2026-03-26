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
      console.log(knownTablePrefixes)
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

export function mapDbError(error) {
  if (!error?.code) {
    return null;
  }

  const msg = error.sqlMessage ?? error.message ?? "";

  if (error.code === "ER_DUP_ENTRY") {
    const { constraintName } = extractDuplicateKeyInfo(msg);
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
