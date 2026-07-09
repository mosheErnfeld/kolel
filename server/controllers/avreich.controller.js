import * as avreichService from "../services/avreich.service.js";

export async function list(req, res, next) {
  try {
    const includeInactive = req.query?.include_inactive === "true";
    const rows = await avreichService.list({ includeInactive });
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
    next(error);
  }
}

export async function remove(req, res, next) {
  const { id } = req.params;
  try {
    const result = await avreichService.deactivate(
      id,
      req.body ?? {},
      req.user?.userId,
    );
    res.status(200).json(result);
  } catch (error) {
    next(error);
  }
}

export async function reactivate(req, res, next) {
  const { id } = req.params;
  try {
    const result = await avreichService.reactivate(id, req.body ?? {});
    res.status(201).json(result);
  } catch (error) {
    next(error);
  }
}

export async function cancelDeactivation(req, res, next) {
  const { id } = req.params;
  try {
    const result = await avreichService.cancelDeactivation(id);
    res.status(200).json(result);
  } catch (error) {
    next(error);
  }
}

export async function cancelActivation(req, res, next) {
  const { id } = req.params;
  try {
    const result = await avreichService.cancelActivation(id);
    res.status(200).json(result);
  } catch (error) {
    next(error);
  }
}

export async function update(req, res, next) {
  const { id } = req.params;
  const {
    personal_code,
    first_name,
    last_name,
    id_number,
    phone,
    phone_2,
    email,
    city,
    street,
    house_number,
    note,
  } = req.body;
  try {
    const result = await avreichService.update(id, {
      personal_code,
      first_name,
      last_name,
      id_number,
      phone,
      phone_2,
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

export async function bulkCreate(req, res, next) {
  try {
    const { avreichim, on_error = "abort" } = req.body ?? {};
    const result = await avreichService.bulkCreate(avreichim, on_error);
    const status =
      result.failed.length === 0 ? 201 : result.inserted === 0 ? 422 : 207;
    res.status(status).json(result);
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
    phone_2,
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
      phone_2,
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
