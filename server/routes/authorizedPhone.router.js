import express from "express";
import verifyToken from "../middleware/auth.middleware.js";
import * as authorizedPhoneController from "../controllers/authorizedPhone.controller.js";

const router = express.Router();

router.get("/", verifyToken, authorizedPhoneController.list);
router.post("/", verifyToken, authorizedPhoneController.create);
router.put("/:id", verifyToken, authorizedPhoneController.update);
router.get("/:id/usage", verifyToken, authorizedPhoneController.getUsage);
router.delete("/:id", verifyToken, authorizedPhoneController.deletePhone);

router.get("/:id/grants", verifyToken, authorizedPhoneController.listGrants);
router.post("/:id/grants", verifyToken, authorizedPhoneController.createGrant);
router.put("/:id/grants/:grantId", verifyToken, authorizedPhoneController.updateGrant);
router.delete("/:id/grants/:grantId", verifyToken, authorizedPhoneController.deleteGrant);

export default router;
