import * as sederService from "../services/seder.service.js";

export async function list(req, res, next) {
  try {
    const result = await sederService.listWithPoliciesAndAvreichim();
    res.json(result);
  } catch (error) {
    next(error);
  }
}
