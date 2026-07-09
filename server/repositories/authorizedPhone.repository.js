import db from "../config/database.js";

// ─── authorized_phones ───────────────────────────────────────────────────────

export async function findAll(nowIsrael) {
  if (!nowIsrael) {
    throw new Error("authorizedPhoneRepo.findAll: 'nowIsrael' is required");
  }
  const [rows] = await db.query(
    `SELECT
       p.id,
       p.phone,
       p.description,
       p.created_at,
       p.created_by,
       p.updated_at,
       p.updated_by,
       uc.first_name  AS created_by_first_name,
       uc.last_name   AS created_by_last_name,
       g.id           AS effective_grant_id,
       g.valid_from   AS effective_grant_valid_from,
       g.expires_at   AS effective_grant_expires_at,
       ug.first_name  AS grant_created_by_first_name,
       ug.last_name   AS grant_created_by_last_name
     FROM authorized_phones p
     LEFT JOIN users uc ON uc.id = p.created_by
     LEFT JOIN phone_authorization_grants g ON g.id = (
       SELECT g2.id
       FROM phone_authorization_grants g2
       WHERE g2.phone_id = p.id
         AND (g2.expires_at IS NULL OR g2.expires_at > ?)
       ORDER BY g2.valid_from ASC
       LIMIT 1
     )
     LEFT JOIN users ug ON ug.id = g.created_by
     ORDER BY p.created_at DESC`,
    [nowIsrael],
  );
  return rows;
}

export async function findById(id) {
  const [rows] = await db.query(
    "SELECT * FROM authorized_phones WHERE id = ?",
    [id],
  );
  return rows[0] ?? null;
}

export async function findByPhone(phone) {
  const [rows] = await db.query(
    "SELECT * FROM authorized_phones WHERE phone = ?",
    [phone],
  );
  return rows[0] ?? null;
}

export async function insert({ phone, description, created_by }) {
  const [result] = await db.query(
    "INSERT INTO authorized_phones (phone, description, created_by) VALUES (?, ?, ?)",
    [phone, description ?? null, created_by ?? null],
  );
  return result.insertId;
}

export async function update(id, { phone, description, updated_by }) {
  const [result] = await db.query(
    "UPDATE authorized_phones SET phone = ?, description = ?, updated_by = ? WHERE id = ?",
    [phone, description ?? null, updated_by ?? null, id],
  );
  return result.affectedRows;
}

export async function deleteById(id) {
  const [result] = await db.query(
    "DELETE FROM authorized_phones WHERE id = ?",
    [id],
  );
  return result.affectedRows;
}

// ─── phone_authorization_grants ──────────────────────────────────────────────

export async function findGrantById(id) {
  const [rows] = await db.query(
    "SELECT * FROM phone_authorization_grants WHERE id = ?",
    [id],
  );
  return rows[0] ?? null;
}

export async function findGrantsByPhoneId(phoneId) {
  const [rows] = await db.query(
    `SELECT
       g.*,
       u.first_name AS created_by_first_name,
       u.last_name  AS created_by_last_name
     FROM phone_authorization_grants g
     LEFT JOIN users u ON u.id = g.created_by
     WHERE g.phone_id = ?
     ORDER BY g.created_at DESC`,
    [phoneId],
  );
  return rows;
}

/** NOT_ENDED grant for phone (Slice 3: open-window check). Not used in Slice 2 UI. */
export async function findOpenGrant(phoneId, nowIsrael) {
  if (!nowIsrael) {
    throw new Error("authorizedPhoneRepo.findOpenGrant: 'nowIsrael' is required");
  }
  const [rows] = await db.query(
    `SELECT * FROM phone_authorization_grants g
     WHERE g.phone_id = ?
       AND (g.expires_at IS NULL OR g.expires_at > ?)
     LIMIT 1`,
    [phoneId, nowIsrael],
  );
  return rows[0] ?? null;
}

export async function insertGrant({ phone_id, valid_from, expires_at, created_by }) {
  const [result] = await db.query(
    `INSERT INTO phone_authorization_grants
       (phone_id, valid_from, expires_at, created_by)
     VALUES (?, ?, ?, ?)`,
    [phone_id, valid_from, expires_at ?? null, created_by ?? null],
  );
  return result.insertId;
}

export async function updateGrant(id, { valid_from, expires_at }) {
  const [result] = await db.query(
    "UPDATE phone_authorization_grants SET valid_from = ?, expires_at = ? WHERE id = ?",
    [valid_from, expires_at ?? null, id],
  );
  return result.affectedRows;
}

export async function deleteGrant(id) {
  const [result] = await db.query(
    "DELETE FROM phone_authorization_grants WHERE id = ?",
    [id],
  );
  return result.affectedRows;
}
