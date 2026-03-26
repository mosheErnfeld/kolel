import db from "../config/database.js";

/** כל הסדרים עם מדיניות ואברכים משויכים */
export async function findAllWithPoliciesAndAvreichim() {
  const [sedarim] = await db.query(
    "SELECT * FROM sedarim ORDER BY start_time ASC",
  );

  if (sedarim.length === 0) {
    return [];
  }

  const ids = sedarim.map((s) => s.id);
  const placeholders = ids.map(() => "?").join(",");

  const [policies] = await db.query(
    `SELECT * FROM seder_policies WHERE seder_id IN (${placeholders})`,
    ids,
  );

  const [avreichRows] = await db.query(
    `SELECT a.id, a.personal_code, a.first_name, a.last_name, a.is_active, asrel.seder_id
     FROM avreich_sedarim asrel
     INNER JOIN avreichim a ON a.id = asrel.avreich_id
     WHERE asrel.seder_id IN (${placeholders})
     ORDER BY a.last_name ASC, a.first_name ASC`,
    ids,
  );

  const policyBySeder = new Map();
  for (const p of policies) {
    policyBySeder.set(p.seder_id, p);
  }

  const avreichimBySeder = new Map();
  for (const id of ids) {
    avreichimBySeder.set(id, []);
  }
  for (const row of avreichRows) {
    const { seder_id, ...avreich } = row;
    const list = avreichimBySeder.get(seder_id);
    if (list) {
      list.push(avreich);
    }
  }

  return sedarim.map((s) => ({
    ...s,
    policy: policyBySeder.get(s.id) ?? null,
    avreichim: avreichimBySeder.get(s.id) ?? [],
  }));
}
