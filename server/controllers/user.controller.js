import * as userService from "../services/user.service.js";

export async function list(_req, res, next) {
  try {
    const rows = await userService.list();
    res.json(rows);
  } catch (error) {
    next(error);
  }
}
