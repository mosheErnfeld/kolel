import * as avreichService from "../services/avreich.service.js";

export async function list(_req, res, next) {
  try {
    const rows = await avreichService.list();
    res.json(rows);
  } catch (error) {
    next(error);
  }
}

export async function getById(req, res, next) {
  const { id } = req.params;
  try {
    const row = await avreichService.getById(id);
    res.json(row);
  } catch (error) {
    console.log("hi")
    next(error);
  }
}

export async function remove(req, res, next) {
  const { id } = req.params;
  try {
    await avreichService.deleteById(id);
    res.status(204).end();
  } catch (error) {
    next(error);
  }
}

export async function create(req, res, next) {
  const {
    personal_code,
    first_name,
    last_name,
    id_number,
    phone,
    email,
    city,
    street,
    house_number,
    note,
  } = req.body;
  try {
    const result = await avreichService.create({
      personal_code,
      first_name,
      last_name,
      id_number,
      phone,
      email,
      city,
      street,
      house_number,
      note,
    });
    res.json(result);
  } catch (error) {
    next(error);
  }
}
