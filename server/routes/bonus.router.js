import express from "express";
import verifyToken from "../middleware/auth.middleware.js";
import * as bonusController from "../controllers/bonus.controller.js";

// אותו דומיין (bonus), שני resources חשופים תחת prefixes נפרדים:
//   /api/bonus-reports → דיווחים בפועל
//   /api/bonus-types   → קטלוג סוגי תוספות

export const bonusReportsRouter = express.Router();
bonusReportsRouter.post("/", verifyToken, bonusController.postReport);
bonusReportsRouter.delete("/", verifyToken, bonusController.deleteReport);

export const bonusTypesRouter = express.Router();
bonusTypesRouter.get("/", verifyToken, bonusController.listBonusTypes);
bonusTypesRouter.post("/", verifyToken, bonusController.createBonusType);
bonusTypesRouter.get("/:id", verifyToken, bonusController.getBonusType);
bonusTypesRouter.put("/:id", verifyToken, bonusController.updateBonusType);
bonusTypesRouter.delete("/:id", verifyToken, bonusController.deleteBonusType);
bonusTypesRouter.put("/:id/options", verifyToken, bonusController.replaceOptions);
bonusTypesRouter.put("/:id/sedarim", verifyToken, bonusController.replaceSedarim);
