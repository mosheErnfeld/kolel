import express from "express";
import * as userController from "../controllers/user.controller.js";
import verifyToken from "../middleware/auth.middleware.js";

const router = express.Router();

router.get("/",verifyToken, userController.list);

export default router;
