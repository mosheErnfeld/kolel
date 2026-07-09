import express from "express";
import verifyToken from "../middleware/auth.middleware.js";
import * as sederController from "../controllers/seder.controller.js";

const router = express.Router();

router.get("/", verifyToken, sederController.list);
router.post("/", verifyToken, sederController.create);

router.get("/:id", verifyToken, sederController.getById);
router.put("/:id", verifyToken, sederController.update);
router.delete("/:id", verifyToken, sederController.remove);

router.put("/:id/policy", verifyToken, sederController.upsertPolicy);

router.get("/:id/avreichim", verifyToken, sederController.listAvreichim);
router.post("/:id/avreichim", verifyToken, sederController.assignAvreich);
router.put("/:id/avreichim/:assignmentId", verifyToken, sederController.updateAssignment);
router.delete("/:id/avreichim/:avreichId", verifyToken, sederController.unassignAvreich);
router.post("/:id/avreichim/:avreichId/reactivate", verifyToken, sederController.reactivateAvreich);

export default router;
