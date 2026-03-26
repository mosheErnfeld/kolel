import * as userRepo from "../repositories/user.repository.js";
import { rethrowAsAppError } from "../utils/dbError.mapper.js";

export async function list() {
  try {
    return await userRepo.findAll();
  } catch (error) {
    rethrowAsAppError(error);
  }
}

export async function findByEmail(email) {
  try {
    return await userRepo.findByEmail(email);
  } catch (error) {
    rethrowAsAppError(error);
  }
}

export async function findById(id) {
  try {
    return await userRepo.findById(id);
  } catch (error) {
    rethrowAsAppError(error);
  }
}
