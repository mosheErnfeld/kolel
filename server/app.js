import express from "express";
import userRouter from "./routes/user.router.js";
import avreichRouter from "./routes/avreich.router.js";
import sedarRouter from "./routes/seder.router.js";
import attendanceRouter from "./routes/attendance.router.js";
import { bonusReportsRouter, bonusTypesRouter } from "./routes/bonus.router.js";
import authorizedPhoneRouter from "./routes/authorizedPhone.router.js";
import authRouter from "./routes/auth.router.js";
import reminderRouter from "./routes/reminder.router.js";
import calendarRouter from "./routes/calendar.router.js";
import { AppError } from "./utils/AppError.js";
import { isMysqlError, mapDbError } from "./utils/dbError.mapper.js";

export function createApp() {
  const app = express();

  app.use("/api/:domain/bulk", express.json({ limit: "2mb" }));
  app.use(express.json());
  app.use("/api/users", userRouter);
  app.use("/api/avreichim", avreichRouter);
  app.use("/api/sedarim", sedarRouter);
  app.use("/api/attendance", attendanceRouter);
  app.use("/api/bonus-reports", bonusReportsRouter);
  app.use("/api/bonus-types", bonusTypesRouter);
  app.use("/api/authorized-phones", authorizedPhoneRouter);
  app.use("/api/reminders", reminderRouter);
  app.use("/api/calendar", calendarRouter);
  app.use("/api/auth", authRouter);

  app.use((_req, _res, next) => {
    next(
      new AppError({
        statusCode: 404,
        code: "NOT_FOUND",
        message: "הנתיב לא נמצא",
      }),
    );
  });

  app.use((err, _req, res, next) => {
    if (res.headersSent) {
      return next(err);
    }
    console.error(err);
    // גבול השגיאות המרכזי (server-principles §10): שגיאת mysql2 גולמית שלא מופתה
    // בשכבות (קוד חדש לא עוטף) ממופה כאן פעם אחת ל-AppError.
    if (!(err instanceof AppError) && isMysqlError(err)) {
      err = mapDbError(err);
    }
    const statusCode = err.statusCode ?? 500;
    const code = err.code ?? "INTERNAL_ERROR";
    const message = err.message ?? "שגיאת שרת פנימית";

    const payload = {
      error: {
        code,
        message,
      },
    };

    if (err.fields && Object.keys(err.fields).length > 0) {
      payload.error.fields = err.fields;
    }

    if (err.details && statusCode < 500) {
      payload.error.details = err.details;
    }

    if (statusCode >= 500) {
      payload.error.message = "שגיאת שרת פנימית";
      if (process.env.NODE_ENV !== "production" && err.details) {
        payload.error.details = err.details;
      }
    }

    res.status(statusCode).json(payload);
  });

  return app;
}
