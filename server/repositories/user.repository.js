import db from "../config/database.js";

export async function findAll() {
  const [rows] = await db.query("SELECT * FROM users");
  return rows;
}

export async function findByEmail(email) {
  const [rows] = await db.query("SELECT * FROM users WHERE email = ?", [email]);
  return rows[0] ?? null;
}

export async function findById(id) {
  const [rows] = await db.query("SELECT * FROM users WHERE id = ?", [id]);
  return rows[0] ?? null;
}
