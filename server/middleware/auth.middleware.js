import jwt from "jsonwebtoken";
import * as usersService from "../services/user.service.js";
import { AppError } from "../utils/AppError.js";

/**
 * מאמת חתימת JWT, ואז בודק שהמשתמש עדיין קיים ב-DB.
 * בלי צעד ה-DB, טוקן תקף יישאר בתוקף עד פקיעה גם אם המשתמש נמחק או הושבת.
 */
const verifyToken = async (req, _res, next) => {
  const authHeader = req.headers["authorization"];
  const token = authHeader && authHeader.split(" ")[1];
  if (!token) {
    return next(
      new AppError({
        statusCode: 401,
        code: "UNAUTHORIZED",
        message: "נדרשת התחברות",
      }),
    );
  }
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await usersService.findById(decoded.userId);
    if (!user) {
      return next(
        new AppError({
          statusCode: 401,
          code: "UNAUTHORIZED",
          message: "נדרשת התחברות",
        }),
      );
    }
    req.user = decoded;
    next();
  } catch (error) {
    if (
      error.name === "JsonWebTokenError" ||
      error.name === "TokenExpiredError" ||
      error.name === "NotBeforeError"
    ) {
      return next(
        new AppError({
          statusCode: 401,
          code: "UNAUTHORIZED",
          message: "נדרשת התחברות",
        }),
      );
    }
    next(error);
  }
};

export default verifyToken;
