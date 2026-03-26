import express from "express";
import verifyToken from "../middleware/auth.middleware.js";
import * as avreichController from "../controllers/avreich.controller.js";

const router = express.Router();

router.get("/", verifyToken, avreichController.list);
router.get("/:id", verifyToken, avreichController.getById);
router.post("/", verifyToken, avreichController.create);
router.delete("/:id", verifyToken, avreichController.remove);

export default router;
