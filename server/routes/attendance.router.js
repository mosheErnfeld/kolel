import express from "express";
import verifyToken from "../middleware/auth.middleware.js";
import * as attendanceController from "../controllers/attendance.controller.js";

const router = express.Router();

router.get("/", verifyToken, attendanceController.list);
router.get("/summary", verifyToken, attendanceController.summary);
router.get("/export", verifyToken, attendanceController.exportReport);
router.post("/", verifyToken, attendanceController.addPair);
router.post("/ones", verifyToken, attendanceController.reportOnes);
router.patch("/ones/:id", verifyToken, attendanceController.patchOnes);
router.delete("/ones/:id", verifyToken, attendanceController.deleteOnesById);
router.put("/pairs/:entryId", verifyToken, attendanceController.updatePair);
router.delete("/pairs/:entryId", verifyToken, attendanceController.deletePair);

export default router;
