import express from "express";
import verifyToken from "../middleware/auth.middleware.js";
import * as authController from "../controllers/auth.controller.js";

const router = express.Router();

router.post("/login", authController.login);
router.get("/me", verifyToken, authController.me);

export default router;
