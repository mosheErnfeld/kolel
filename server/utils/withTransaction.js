import db from "../config/database.js";

/**
 * מריץ פונקציה בתוך טרנזקציה אחת: connection מה-pool, BEGIN, קריאת `fn(conn)`,
 * COMMIT והחזרת תוצאת `fn`; בכשל - ROLLBACK וזריקה מחדש; release תמיד.
 *
 * לפי server-principles §11: ה-service מחזיק את גבול הטרנזקציה ומעביר את `conn`
 * לפונקציות ה-repository (קונבנציית פרמטר אחרון `conn = db`).
 *
 * @template T
 * @param {(conn: import("mysql2/promise").PoolConnection) => Promise<T>} fn
 * @returns {Promise<T>}
 */
export async function withTransaction(fn) {
  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();
    const result = await fn(conn);
    await conn.commit();
    return result;
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}
