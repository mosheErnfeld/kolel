import { test } from "node:test";
import assert from "node:assert/strict";
import { isMysqlError } from "./dbError.mapper.js";
import { AppError } from "./AppError.js";

test("isMysqlError: שגיאת ER_DUP_ENTRY עם sqlMessage - כן", () => {
  const err = Object.assign(new Error("dup"), {
    code: "ER_DUP_ENTRY",
    sqlMessage: "Duplicate entry 'x' for key 'uq_seder_pattern_from'",
  });
  assert.equal(isMysqlError(err), true);
});

test("isMysqlError: שגיאה עם sqlState בלבד - כן", () => {
  const err = Object.assign(new Error("bad"), { sqlState: "23000" });
  assert.equal(isMysqlError(err), true);
});

test("isMysqlError: קוד פרוטוקול של mysql2 בלי שדות sql - כן", () => {
  const err = Object.assign(new Error("lost"), {
    code: "PROTOCOL_CONNECTION_LOST",
  });
  assert.equal(isMysqlError(err), true);
});

test("isMysqlError: קוד WARN_DATA_TRUNCATED - כן", () => {
  const err = Object.assign(new Error("trunc"), { code: "WARN_DATA_TRUNCATED" });
  assert.equal(isMysqlError(err), true);
});

test("isMysqlError: AppError - לא (כבר ממופה)", () => {
  const err = new AppError({ statusCode: 409, code: "ER_LOOKALIKE", message: "x" });
  assert.equal(isMysqlError(err), false);
});

test("isMysqlError: TypeError רגיל - לא", () => {
  assert.equal(isMysqlError(new TypeError("boom")), false);
});

test("isMysqlError: שגיאת מערכת של Node (ENOENT) - לא", () => {
  const err = Object.assign(new Error("no file"), { code: "ENOENT" });
  assert.equal(isMysqlError(err), false);
});

test("isMysqlError: null / undefined / אובייקט בלי code - לא", () => {
  assert.equal(isMysqlError(null), false);
  assert.equal(isMysqlError(undefined), false);
  assert.equal(isMysqlError({}), false);
});
