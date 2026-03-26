import express from "express";
import verifyToken from "../middleware/auth.middleware.js";
import * as sederController from "../controllers/seder.controller.js";

const router = express.Router();

router.get("/", verifyToken, sederController.list);

export default router;
