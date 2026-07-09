import mysql from "mysql2/promise";
import dotenv from "dotenv";

dotenv.config();

// dateStrings: ['DATETIME', 'DATE'] — מחזיר DATETIME/DATE כמחרוזות בלי פרסור Date.
// מבטל תלות ב-TZ של ה-OS (ראה .cursor/rules/time-handling.mdc).
// TIMESTAMP נשאר Date object → JSON ISO Z.
const pool = mysql.createPool({
  host: process.env.DB_HOST,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  charset: "utf8",
  waitForConnections: true,
  connectionLimit: 10,
  dateStrings: ["DATETIME", "DATE"],
});

export default pool;
