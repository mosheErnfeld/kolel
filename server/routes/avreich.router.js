import express from "express";
import verifyToken from "../middleware/auth.middleware.js";
import * as avreichController from "../controllers/avreich.controller.js";

const router = express.Router();

router.get("/", verifyToken, avreichController.list);
router.post("/bulk", verifyToken, avreichController.bulkCreate);
router.get("/:id", verifyToken, avreichController.getById);
router.post("/", verifyToken, avreichController.create);
router.put("/:id", verifyToken, avreichController.update);
router.post("/:id/reactivate", verifyToken, avreichController.reactivate);
router.post("/:id/cancel-deactivation", verifyToken, avreichController.cancelDeactivation);
router.post("/:id/cancel-activation", verifyToken, avreichController.cancelActivation);
router.delete("/:id", verifyToken, avreichController.remove);

export default router;
