import * as sederService from "../services/seder.service.js";

export async function list(_req, res, next) {
  try {
    const result = await sederService.list();
    res.json(result);
  } catch (error) {
    next(error);
  }
}

export async function getById(req, res, next) {
  const { id } = req.params;
  try {
    const result = await sederService.getById(Number(id));
    res.json(result);
  } catch (error) {
    next(error);
  }
}

export async function listAvreichim(req, res, next) {
  const { id } = req.params;
  const includeHistory = req.query.include_history === "true";
  try {
    const result = await sederService.getAvreichim(Number(id), { includeHistory });
    res.json(result);
  } catch (error) {
    next(error);
  }
}

export async function create(req, res, next) {
  const { name, start_time, end_time, description, is_active } = req.body;
  try {
    const result = await sederService.create({ name, start_time, end_time, description, is_active });
    res.status(201).json(result);
  } catch (error) {
    next(error);
  }
}


export async function update(req, res, next) {
  const { id } = req.params;
  const { name, start_time, end_time, description, is_active } = req.body;
  try {
    const result = await sederService.update(Number(id), { name, start_time, end_time, description, is_active });
    res.json(result);
  } catch (error) {
    next(error);
  }
}

export async function remove(req, res, next) {
  const { id } = req.params;
  try {
    await sederService.deleteById(Number(id));
    res.status(204).end();
  } catch (error) {
    next(error);
  }
}

export async function upsertPolicy(req, res, next) {
  const { id } = req.params;
  const { phone_window_before_minutes, phone_window_after_minutes, is_active } = req.body;
  try {
    const result = await sederService.upsertPolicy(Number(id), {
      phone_window_before_minutes,
      phone_window_after_minutes,
      is_active,
    });
    res.json(result);
  } catch (error) {
    next(error);
  }
}

export async function assignAvreich(req, res, next) {
  const { id } = req.params;
  const { avreich_id, valid_from } = req.body;
  try {
    const result = await sederService.assignAvreich(Number(id), Number(avreich_id), valid_from);
    res.status(201).json(result);
  } catch (error) {
    next(error);
  }
}

export async function unassignAvreich(req, res, next) {
  const { id, avreichId } = req.params;
  const { valid_to } = req.body ?? {};
  try {
    const result = await sederService.unassignAvreich(Number(id), Number(avreichId), valid_to);
    res.json(result);
  } catch (error) {
    next(error);
  }
}

export async function updateAssignment(req, res, next) {
  const { id, assignmentId } = req.params;
  const { valid_from, valid_to } = req.body ?? {};
  try {
    const result = await sederService.updateAssignment(
      Number(id),
      Number(assignmentId),
      { validFrom: valid_from, validTo: valid_to },
    );
    res.json(result);
  } catch (error) {
    next(error);
  }
}

export async function reactivateAvreich(req, res, next) {
  const { id, avreichId } = req.params;
  const { valid_from } = req.body ?? {};
  try {
    const result = await sederService.reactivateAvreich(Number(id), Number(avreichId), valid_from);
    res.status(201).json(result);
  } catch (error) {
    next(error);
  }
}
