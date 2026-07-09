import * as authorizedPhoneService from "../services/authorizedPhone.service.js";

// ─── authorized phones ───────────────────────────────────────────────────────

export async function list(_req, res, next) {
  try {
    const result = await authorizedPhoneService.list();
    res.json(result);
  } catch (error) {
    next(error);
  }
}

export async function create(req, res, next) {
  const { phone, description } = req.body ?? {};
  try {
    const result = await authorizedPhoneService.create(
      { phone, description },
      req.user?.userId,
    );
    res.status(201).json(result);
  } catch (error) {
    next(error);
  }
}

export async function update(req, res, next) {
  const { id } = req.params;
  const { phone, description } = req.body ?? {};
  try {
    const result = await authorizedPhoneService.update(
      Number(id),
      { phone, description },
      req.user?.userId,
    );
    res.json(result);
  } catch (error) {
    next(error);
  }
}

export async function getUsage(req, res, next) {
  const { id } = req.params;
  try {
    const result = await authorizedPhoneService.getUsage(Number(id));
    res.json(result);
  } catch (error) {
    next(error);
  }
}

export async function deletePhone(req, res, next) {
  const { id } = req.params;
  try {
    const result = await authorizedPhoneService.deletePhone(Number(id));
    res.json(result);
  } catch (error) {
    next(error);
  }
}

// ─── grants ──────────────────────────────────────────────────────────────────

export async function listGrants(req, res, next) {
  const { id } = req.params;
  try {
    const result = await authorizedPhoneService.listGrants(Number(id));
    res.json(result);
  } catch (error) {
    next(error);
  }
}

export async function createGrant(req, res, next) {
  const { id } = req.params;
  const { expires_at, valid_from } = req.body ?? {};
  try {
    const result = await authorizedPhoneService.createGrant(
      Number(id),
      { expires_at, valid_from },
      req.user?.userId,
    );
    res.status(201).json(result);
  } catch (error) {
    next(error);
  }
}

export async function updateGrant(req, res, next) {
  const { id, grantId } = req.params;
  const { expires_at, valid_from } = req.body ?? {};
  try {
    const result = await authorizedPhoneService.updateGrant(
      Number(id),
      Number(grantId),
      { expires_at, valid_from },
    );
    res.json(result);
  } catch (error) {
    next(error);
  }
}

export async function deleteGrant(req, res, next) {
  const { id, grantId } = req.params;
  try {
    const result = await authorizedPhoneService.deleteGrant(Number(id), Number(grantId));
    res.json(result);
  } catch (error) {
    next(error);
  }
}
