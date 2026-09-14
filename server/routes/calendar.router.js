import express from "express";
import verifyToken from "../middleware/auth.middleware.js";
import * as calendarController from "../controllers/calendar.controller.js";

const router = express.Router();

router.use(verifyToken);

router.get("/periods", calendarController.listPeriods);
router.post("/periods", calendarController.createPeriod);
router.put("/periods/:id", calendarController.updatePeriod);
router.delete("/periods/:id", calendarController.deletePeriod);

router.get("/patterns", calendarController.listPatterns);
router.post("/patterns", calendarController.createPattern);
router.put("/patterns/:id", calendarController.updatePattern);
router.delete("/patterns/:id", calendarController.deletePattern);

router.get("/days", calendarController.getDays);
router.put("/days/:date", calendarController.replaceDay);
router.delete("/days/:date", calendarController.clearDay);

export default router;
