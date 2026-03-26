import * as sederRepo from "../repositories/seder.repository.js";
import { rethrowAsAppError } from "../utils/dbError.mapper.js";

export async function listWithPoliciesAndAvreichim() {
  try {
    return await sederRepo.findAllWithPoliciesAndAvreichim();
  } catch (error) {
    rethrowAsAppError(error);
  }
}
