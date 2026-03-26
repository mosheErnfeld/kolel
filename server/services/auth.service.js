import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import * as userService from "./user.service.js";
import { AppError } from "../utils/AppError.js";
import { rethrowAsAppError } from "../utils/dbError.mapper.js";

export async function login(email, password) {
  if (!email || !password) {
    throw new AppError({
      statusCode: 400,
      code: "VALIDATION_ERROR",
      message: "אימייל וסיסמה הם שדות חובה",
      fields: {
        ...(email ? {} : { email: "שדה חובה" }),
        ...(password ? {} : { password: "שדה חובה" }),
      },
    });
  }

  try {
    const user = await userService.findByEmail(email);
    if (!user) {
      throw new AppError({
        statusCode: 401,
        code: "INVALID_CREDENTIALS",
        message: "אימייל שגוי",
        fields: {
          email: "לא קיים במערכת"
        }
      });
    }

    const isMatch = await bcrypt.compare(password, user.password_hash);
    if (!isMatch) {
      throw new AppError({
        statusCode: 401,
        code: "INVALID_CREDENTIALS",
        message: "סיסמה שגויה",
        fields: {
          password: "סיסמה שגויה",
        },
      });
    }

    const token = jwt.sign({ userId: user.id }, process.env.JWT_SECRET, {
      expiresIn: process.env.JWT_EXPIRES_IN,
    });
    return {
      message: "Login successful",
      token,
      user,
    };
  } catch (error) {
    rethrowAsAppError(error);
  }
}

export async function getMe(userId) {
  try {
    const user = await userService.findById(userId);
    if (!user) {
      throw new AppError({
        statusCode: 404,
        code: "USER_NOT_FOUND",
        message: "המשתמש לא נמצא",
      });
    }
    return {
      message: "User found",
      user,
    };
  } catch (error) {
    rethrowAsAppError(error);
  }
}
