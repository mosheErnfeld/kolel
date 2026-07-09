import express from "express";
import verifyToken from "../middleware/auth.middleware.js";
import * as reminderController from "../controllers/reminder.controller.js";

const router = express.Router();

router.get("/streams", verifyToken, reminderController.listStreams);
router.put("/streams/:id", verifyToken, reminderController.updateStream);

router.get(
  "/streams/:id/schedule",
  verifyToken,
  reminderController.listSchedule,
);
router.post(
  "/streams/:id/schedule",
  verifyToken,
  reminderController.createScheduleEntry,
);
router.put(
  "/streams/:id/schedule/:scheduleId",
  verifyToken,
  reminderController.updateScheduleEntry,
);
router.delete(
  "/streams/:id/schedule/:scheduleId",
  verifyToken,
  reminderController.deleteScheduleEntry,
);

export default router;
