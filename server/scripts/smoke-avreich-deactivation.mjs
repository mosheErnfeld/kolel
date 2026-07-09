const BASE = "http://localhost:3000/api";
import db from "../config/database.js";
import { todayInIsrael, addDaysIso } from "../utils/time.js";

const results = [];
const pass = (n, msg) => results.push({ test: n, status: "PASS", detail: msg });
const fail = (n, msg) => results.push({ test: n, status: "FAIL", detail: msg });

async function login() {
  const r = await fetch(`${BASE}/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: "ernfeld@gmail.com", password: "123456" }),
  });
  const body = await r.json();
  return body.token;
}

async function api(method, path, { body, token, expectStatus, expectCode } = {}) {
  const headers = { Authorization: `Bearer ${token}` };
  if (body !== undefined) headers["Content-Type"] = "application/json";
  const r = await fetch(`${BASE}${path}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  let parsed = null;
  const text = await r.text();
  if (text) {
    try {
      parsed = JSON.parse(text);
    } catch {
      parsed = text;
    }
  }
  return {
    status: r.status,
    body: parsed,
    code: parsed?.error?.code ?? null,
    raw: text,
  };
}

let unusedCodes = [];
async function initCodes(token) {
  const r = await api("GET", "/avreichim?include_inactive=true", { token });
  const taken = new Set((r.body ?? []).map((a) => a.personal_code));
  unusedCodes = [];
  for (let i = 100; i <= 9999; i++) {
    const c = `S${i}`;
    if (!taken.has(c)) unusedCodes.push(c);
  }
}
async function nextPersonalCode() {
  const c = unusedCodes.shift();
  if (!c) throw new Error("no free personal codes for smoke tests");
  return c;
}
async function backdatePeriod(avreichId, validFrom = "2026-05-01") {
  await db.query(
    "UPDATE avreich_active_periods SET valid_from = ? WHERE avreich_id = ? AND valid_to IS NULL",
    [validFrom, avreichId],
  );
}
async function newAvreich(token, suffix, { backdate = "2026-05-01" } = {}) {
  const id_number = `SMK${suffix}${Date.now()}`;
  const personal_code = await nextPersonalCode();
  const r = await api("POST", "/avreichim", {
    token,
    body: {
      personal_code,
      first_name: "Smoke",
      last_name: `Test${suffix}`,
      id_number,
    },
  });
  if (!r.body?.insertId && !r.body?.id) throw new Error(`create avreich ${suffix} failed: ${r.raw}`);
  const id = r.body.insertId ?? r.body.id;
  if (backdate) await backdatePeriod(id, backdate);
  return { id, id_number };
}

async function assignSeder(token, avreichId, sederId = 3, valid_from = "2026-05-01") {
  await api("POST", `/sedarim/${sederId}/avreichim`, {
    token,
    body: { avreich_id: avreichId, valid_from },
  });
}

async function addAttendance(token, avreichId, date, sederId = 3) {
  return api("POST", "/attendance", {
    token,
    body: {
      avreich_id: avreichId,
      seder_id: sederId,
      date,
      entry_time: "20:35",
      exit_time: "22:25",
    },
  });
}

const SEDER_ID = 3;

async function main() {
  const token = await login();
  await initCodes(token);
  console.log("Logged in. Running 22 smoke tests...\n");

  try {
    // 1
    const a1 = await newAvreich(token, "T01");
    await assignSeder(token, a1.id);
    const d1 = await api("DELETE", `/avreichim/${a1.id}`, { token });
    if (d1.status === 200 && d1.body?.deactivated_at && d1.body.closed_assignments !== undefined) {
      pass(1, `200 deactivated_at=${d1.body.deactivated_at}`);
    } else fail(1, `status=${d1.status} ${d1.raw}`);

    // 2
    const d2 = await api("DELETE", `/avreichim/${a1.id}`, { token });
    if (d2.status === 409 && d2.code === "AVREICH_ALREADY_INACTIVE") pass(2, "409 AVREICH_ALREADY_INACTIVE");
    else fail(2, `status=${d2.status} code=${d2.code}`);

    // 3
    const a3 = await newAvreich(token, "T03");
    await assignSeder(token, a3.id);
    await addAttendance(token, a3.id, "2026-05-28");
    const d3 = await api("DELETE", `/avreichim/${a3.id}`, {
      token,
      body: { deactivated_at: "2026-05-27" },
    });
    if (d3.status === 409 && d3.code === "DEACTIVATION_DATE_CONFLICT") pass(3, "409 DEACTIVATION_DATE_CONFLICT");
    else fail(3, `status=${d3.status} code=${d3.code}`);

    // 4
    const a4 = await newAvreich(token, "T04");
    await assignSeder(token, a4.id);
    const d4 = await api("DELETE", `/avreichim/${a4.id}`, {
      token,
      body: { deactivated_at: "2026-05-27" },
    });
    if (d4.status === 200 && d4.body?.deactivated_at === "2026-05-27") pass(4, "200 past date ok");
    else fail(4, `status=${d4.status} ${d4.raw}`);

    // 5
    const a5 = await newAvreich(token, "T05", { backdate: null });
    const d5 = await api("DELETE", `/avreichim/${a5.id}`, {
      token,
      body: { deactivated_at: "2026-06-15" },
    });
    const g5 = await api("GET", `/avreichim/${a5.id}`, { token });
    if (d5.status === 200 && g5.body?.is_active === 1) pass(5, "future deactivation; still active today");
    else fail(5, `del=${d5.status} is_active=${g5.body?.is_active}`);

    // 6
    const a6 = await newAvreich(token, "T06");
    await assignSeder(token, a6.id);
    await addAttendance(token, a6.id, "2026-05-20");
    await api("DELETE", `/avreichim/${a6.id}`, { token });
    const att6 = await api("GET", `/attendance?date=2026-05-20&seder_id=${SEDER_ID}`, { token });
    const found6 = Array.isArray(att6.body) && att6.body.some((r) => r.avreich_id === a6.id);
    if (found6) pass(6, `found in attendance on 2026-05-20`);
    else fail(6, `not in list (${att6.body?.length} rows)`);

    // 7
    const sum7 = await api("GET", `/attendance/summary?seder_id=${SEDER_ID}&from=2026-05-18&to=2026-05-25`, { token });
    const row7 = sum7.body?.avreichim?.find((r) => r.avreich_id === a6.id);
    const day20 = row7?.days?.find((d) => d.date === "2026-05-20");
    if (sum7.status === 200 && row7 && day20) pass(7, `summary day status=${day20.status}`);
    else fail(7, `row=${!!row7} day20=${!!day20}`);

    // 8
    const a8 = await newAvreich(token, "T08");
    await assignSeder(token, a8.id);
    const assignList = await api("GET", `/sedarim/${SEDER_ID}/avreichim`, { token });
    const asn8 = assignList.body?.find((r) => r.id === a8.id);
    if (asn8?.assignment_id) {
      await api("PUT", `/sedarim/${SEDER_ID}/avreichim/${asn8.assignment_id}`, {
        token,
        body: { valid_to: "2026-12-31" },
      });
    }
    await api("DELETE", `/avreichim/${a8.id}`, {
      token,
      body: { deactivated_at: addDaysIso(todayInIsrael(), -1) },
    });
    const p8 = await api("POST", "/attendance", {
      token,
      body: {
        avreich_id: a8.id,
        seder_id: SEDER_ID,
        date: todayInIsrael(),
        entry_time: "20:35",
        exit_time: "22:25",
      },
    });
    if (p8.status === 409 && p8.code === "AVREICH_INACTIVE_FOR_DATE") pass(8, "409 AVREICH_INACTIVE_FOR_DATE");
    else fail(8, `status=${p8.status} code=${p8.code}`);

    // 9
    const a9 = await newAvreich(token, "T09");
    await assignSeder(token, a9.id);
    await api("DELETE", `/avreichim/${a9.id}`, {
      token,
      body: { deactivated_at: "2026-05-20" },
    });
    const o9 = await api("POST", "/attendance/ones", {
      token,
      body: {
        avreich_id: a9.id,
        seder_id: SEDER_ID,
        date: "2026-05-15",
        ones_type: "regular",
        reason: "smoke",
      },
    });
    if (o9.status === 201 && o9.body?.id) pass(9, `201 ones id=${o9.body.id}`);
    else fail(9, `status=${o9.status} code=${o9.code}`);

    // 10
    const a10 = await newAvreich(token, "T10");
    await api("DELETE", `/avreichim/${a10.id}`, {
      token,
      body: { deactivated_at: "2026-05-20" },
    });
    const b10 = await api("POST", "/bonus-reports", {
      token,
      body: { avreich_id: a10.id, date: "2026-06-05", bonus_code: "df" },
    });
    if (b10.status === 409 && b10.code === "AVREICH_INACTIVE_FOR_PERIOD") pass(10, "409 weekly bonus blocked");
    else fail(10, `status=${b10.status} code=${b10.code}`);

    // 11
    const a11 = await newAvreich(token, "T11");
    await assignSeder(token, a11.id);
    await api("DELETE", `/avreichim/${a11.id}`, {
      token,
      body: { deactivated_at: "2026-05-15" },
    });
    const b11 = await api("POST", "/bonus-reports", {
      token,
      body: {
        avreich_id: a11.id,
        seder_id: SEDER_ID,
        date: "2026-05-20",
        bonus_code: "teskt",
      },
    });
    if ([200, 201, 204].includes(b11.status)) pass(11, `monthly bonus ok status=${b11.status}`);
    else fail(11, `status=${b11.status} code=${b11.code}`);

    // 12
    const reactivateFrom = addDaysIso(todayInIsrael(), 1);
    const r12 = await api("POST", `/avreichim/${a1.id}/reactivate`, {
      token,
      body: { valid_from: reactivateFrom },
    });
    if (r12.status === 201 && r12.body?.valid_from === reactivateFrom) pass(12, "201 reactivate");
    else fail(12, `status=${r12.status} ${r12.raw}`);

    // 13
    const r13 = await api("POST", `/avreichim/${a1.id}/reactivate`, {
      token,
      body: { valid_from: todayInIsrael() },
    });
    if (r13.status === 409 && r13.code === "REACTIVATE_DATE_OVERLAP") pass(13, "409 REACTIVATE_DATE_OVERLAP");
    else fail(13, `status=${r13.status} code=${r13.code}`);

    // 14
    const a14 = await newAvreich(token, "T14");
    const r14 = await api("POST", `/avreichim/${a14.id}/reactivate`, { token });
    if (r14.status === 409 && r14.code === "AVREICH_NOT_INACTIVE") pass(14, "409 AVREICH_NOT_INACTIVE");
    else fail(14, `status=${r14.status} code=${r14.code}`);

    // 15
    const u15 = await api("PUT", `/avreichim/${a4.id}`, {
      token,
      body: { first_name: "Changed" },
    });
    if (u15.status === 409 && u15.code === "AVREICH_INACTIVE") pass(15, "409 AVREICH_INACTIVE on PUT");
    else fail(15, `status=${u15.status} code=${u15.code}`);

    // 16
    // 16 — inactive avreich, not yet assigned to this seder
    const a16 = await newAvreich(token, "T16");
    await api("DELETE", `/avreichim/${a16.id}`, {
      token,
      body: { deactivated_at: "2026-05-27" },
    });
    const s16 = await api("POST", `/sedarim/${SEDER_ID}/avreichim`, {
      token,
      body: { avreich_id: a16.id },
    });
    if (s16.status === 409 && s16.code === "AVREICH_INACTIVE") pass(16, "409 AVREICH_INACTIVE on assign");
    else fail(16, `status=${s16.status} code=${s16.code}`);

    // 17 — default list = NOT_ENDED; fully ended hidden; future (is_active=0) may appear
    const today = todayInIsrael();
    const listActive = await api("GET", "/avreichim", { token });
    const listAll = await api("GET", "/avreichim?include_inactive=true", { token });
    const activeIds = new Set((listActive.body ?? []).map((r) => r.id));
    const endedRows = (listAll.body ?? []).filter(
      (r) => r.is_active === 0 && r.effective_period_valid_to && r.effective_period_valid_to < today,
    );
    const leakedEnded = endedRows.filter((r) => activeIds.has(r.id));
    if (
      listActive.status === 200 &&
      leakedEnded.length === 0 &&
      (listAll.body?.length ?? 0) >= (listActive.body?.length ?? 0)
    ) {
      pass(17, `active=${listActive.body.length} all=${listAll.body.length} ended_leaked=0`);
    } else {
      fail(
        17,
        `active=${listActive.body?.length} all=${listAll.body?.length} ended_leaked=${leakedEnded.length}`,
      );
    }

    // 18
    const g18 = await api("GET", `/avreichim/${a4.id}`, { token });
    if (g18.status === 200 && !g18.body?.is_active && g18.body?.active_periods?.length >= 1) {
      pass(18, `is_active=false periods=${g18.body.active_periods.length}`);
    } else fail(18, `is_active=${g18.body?.is_active} periods=${g18.body?.active_periods?.length}`);

    // 19
    const dupId = `SMKBULK${Math.floor(Math.random() * 999999)}`;
    const bulkCodeOk = await nextPersonalCode();
    const bulkCodeDup = await nextPersonalCode();
    const bulk = await api("POST", "/avreichim/bulk", {
      token,
      body: {
        on_error: "skip",
        avreichim: [
          { first_name: "Bulk", last_name: "Ok", id_number: dupId, personal_code: bulkCodeOk },
          { first_name: "Bulk", last_name: "Dup", id_number: dupId, personal_code: bulkCodeDup },
        ],
      },
    });
    const allWithId = await api("GET", "/avreichim?include_inactive=true", { token });
    const matches = allWithId.body?.filter((r) => r.id_number === dupId) ?? [];
    if (
      [200, 201, 207, 422].includes(bulk.status) &&
      bulk.body?.failed?.length >= 1 &&
      bulk.body?.inserted === 1 &&
      matches.length === 1
    ) {
      const detail = await api("GET", `/avreichim/${matches[0].id}`, { token });
      if (detail.body?.active_periods?.length >= 1) pass(19, "bulk: 1 inserted, 1 failed, period ok");
      else fail(19, "inserted row missing period");
    } else {
      fail(19, `status=${bulk.status} inserted=${bulk.body?.inserted} failed=${bulk.body?.failed?.length} dupRows=${matches.length}`);
    }

    // 20 — cancel-deactivation reopens scheduled end
    const a20 = await newAvreich(token, "T20", { backdate: null });
    await api("DELETE", `/avreichim/${a20.id}`, {
      token,
      body: { deactivated_at: "2026-06-15" },
    });
    const c20 = await api("POST", `/avreichim/${a20.id}/cancel-deactivation`, { token });
    const g20 = await api("GET", `/avreichim/${a20.id}`, { token });
    if (
      c20.status === 200 &&
      c20.body?.valid_from &&
      g20.body?.is_active === 1 &&
      g20.body?.effective_period_valid_to == null
    ) {
      pass(20, `cancel-deactivation ok; valid_to cleared`);
    } else {
      fail(20, `cancel=${c20.status} is_active=${g20.body?.is_active} valid_to=${g20.body?.effective_period_valid_to}`);
    }

    // 21 — double cancel-deactivation → NO_SCHEDULED_DEACTIVATION
    const c21 = await api("POST", `/avreichim/${a20.id}/cancel-deactivation`, { token });
    if (c21.status === 409 && c21.code === "NO_SCHEDULED_DEACTIVATION") {
      pass(21, "409 NO_SCHEDULED_DEACTIVATION");
    } else {
      fail(21, `status=${c21.status} code=${c21.code}`);
    }

    // 22 — cancel-activation removes future reactivation period
    const a22 = await newAvreich(token, "T22");
    await api("DELETE", `/avreichim/${a22.id}`, {
      token,
      body: { deactivated_at: "2026-05-27" },
    });
    await api("POST", `/avreichim/${a22.id}/reactivate`, {
      token,
      body: { valid_from: "2026-06-15" },
    });
    const c22 = await api("POST", `/avreichim/${a22.id}/cancel-activation`, { token });
    const g22 = await api("GET", `/avreichim/${a22.id}`, { token });
    if (c22.status === 200 && c22.body?.canceled === true && g22.body?.is_active === 0) {
      pass(22, "cancel-activation; avreich ended again");
    } else {
      fail(22, `cancel=${c22.status} canceled=${c22.body?.canceled} is_active=${g22.body?.is_active}`);
    }
  } catch (err) {
    fail("ERR", err.message);
  }

  console.log("\n========== SMOKE TEST RESULTS ==========");
  for (const r of results) {
    console.log(`#${String(r.test).padStart(2)} ${r.status.padEnd(4)} ${r.detail}`);
  }
  const passed = results.filter((r) => r.status === "PASS").length;
  const failed = results.filter((r) => r.status === "FAIL").length;
  console.log(`\nTOTAL: ${passed} passed, ${failed} failed out of 22`);
  process.exit(failed > 0 ? 1 : 0);
}

main().finally(() => db.end());
