import * as avreichRepo from "../repositories/avreich.repository.js";
import { AppError } from "../utils/AppError.js";
import { rethrowAsAppError } from "../utils/dbError.mapper.js";

export async function list() {
  try {
    return await avreichRepo.findAll();
  } catch (error) {
    rethrowAsAppError(error);
  }
}

export async function getById(id) {
  
  try {
    const row = await avreichRepo.findById(id);
    if (!row) {
      throw new AppError({
        statusCode: 404,
        code: "AVREICH_NOT_FOUND",
        message: "אברך לא נמצא",
        fields: { id: "לא נמצא רשומה מתאימה" },
      });
    }
    return row;
  } catch (error) {
    rethrowAsAppError(error);
  }
}

export async function create(payload) {
  try {
    return await avreichRepo.create(payload);
  } catch (error) {
    rethrowAsAppError(error);
  }
}

export async function deleteById(id) {
  try {
    const row = await avreichRepo.findById(id);
    if (!row) {
      throw new AppError({
        statusCode: 404,
        code: "AVREICH_NOT_FOUND",
        message: "אברך לא נמצא",
        fields: { id: "לא נמצא רשומה מתאימה" },
      });
    }
    return await avreichRepo.deleteById(id);
  } catch (error) {
    rethrowAsAppError(error);
  }
}
