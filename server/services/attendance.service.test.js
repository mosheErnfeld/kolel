import { test } from "node:test";
import assert from "node:assert/strict";
import {
  onesStatusKey,
  onesStatusLabel,
  onesStatusCode,
} from "./attendance.service.js";

const CASES = [
  {
    period: { status: "approved" },
    key: "approved",
    label: "אילוץ - אושר",
    code: "ones_approved",
  },
  {
    period: { status: "rejected" },
    key: "rejected",
    label: "אילוץ - נדחה",
    code: "ones_rejected",
  },
  {
    period: { status: "pending", form_submitted: 1 },
    key: "pending_approval",
    label: "אילוץ - ממתין לאישור",
    code: "ones_pending_approval",
  },
  {
    period: { status: "pending", form_submitted: 0 },
    key: "pending_form",
    label: "אילוץ - ממתין לטופס",
    code: "ones_pending_form",
  },
];

for (const { period, key, label, code } of CASES) {
  test(`onesStatusCode: ${JSON.stringify(period)} → ${code}`, () => {
    assert.equal(onesStatusKey(period), key);
    assert.equal(onesStatusCode(period), code);
    assert.equal(onesStatusLabel(period), label);
  });
}

test("onesStatusLabel ו-onesStatusCode נגזרים מאותו key", () => {
  for (const { period, key } of CASES) {
    assert.equal(onesStatusKey(period), key);
    assert.equal(onesStatusCode(period), `ones_${key}`);
    assert.ok(onesStatusLabel(period).startsWith("אילוץ - "));
  }
});
