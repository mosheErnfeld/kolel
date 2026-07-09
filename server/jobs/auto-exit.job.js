import cron from "node-cron";
import * as attendanceRepo from "../repositories/attendance.repository.js";
import { todayInIsrael, toIsraelDatetime } from "../utils/time.js";

const LOOKBACK_DAYS = 30;
const AUTO_EXIT_OFFSET_MINUTES = 5;

/**
 * "YYYY-MM-DD" של LOOKBACK_DAYS ימים לפני היום בשעון ישראל.
 * משתמש ב-todayInIsrael() כדי שהתאריך יהיה תמיד נכון גם כשהשרת ב-UTC.
 */
function getSinceDate() {
  const [y, m, d] = todayInIsrael().split("-").map(Number);
  const date = new Date(Date.UTC(y, m - 1, d - LOOKBACK_DAYS));
  return date.toISOString().slice(0, 10);
}

/**
 * מפעיל cron job שרץ כל 5 דקות.
 * מחפש כניסות פתוחות בסדרים שחלון הדיווח שלהם נסגר ויוצר להן יציאה אוטומטית.
 */
export function startAutoExitJob() {
  cron.schedule("*/5 * * * *", async () => {
    try {
      console.log("Running auto-exit job");
      const since = getSinceDate();
      const nowIsrael = toIsraelDatetime(new Date());
      const openEntries = await attendanceRepo.findOpenEntriesInClosedWindows(
        since,
        nowIsrael,
        AUTO_EXIT_OFFSET_MINUTES,
      );
      if (openEntries.length > 0) {
        console.log(
          `[auto-exit] Creating ${openEntries.length} auto-exit event(s)`,
        );
      }
      for (const { session_id, auto_exit_time } of openEntries) {
        try {
          await attendanceRepo.insertAutoExitEvent(session_id, auto_exit_time);
        } catch (rowErr) {
          console.error(
            `[auto-exit] Failed for session ${session_id}:`,
            rowErr,
          );
        }
      }
    } catch (err) {
      console.error("[auto-exit] Job error:", err);
    }
  });
  console.log("[auto-exit] Job scheduled (every 5 minutes)");
}
