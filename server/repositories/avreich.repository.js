import db from "../config/database.js";

export async function findAll() {
  const [rows] = await db.query("SELECT * FROM avreichim");
  return rows;
}

export async function findById(id) {
  const [rows] = await db.query("SELECT * FROM avreichim WHERE id = ?", [id]);
  return rows[0] ?? null; 
}

export async function create({
  personal_code,
  first_name,
  last_name,
  id_number,
  phone,
  email,
  city,
  street,
  house_number,
  note,
}) {
  const [result] = await db.query(
    "INSERT INTO avreichim (personal_code, first_name, last_name, id_number, phone, email, city, street, house_number, note) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
    [
      personal_code,
      first_name,
      last_name,
      id_number,
      phone,
      email,
      city,
      street,
      house_number,
      note,
    ],
  );
  return result;
}

export async function deleteById(id) {
  const [result] = await db.query("DELETE FROM avreichim WHERE id = ?", [id]);
  return result;
}
