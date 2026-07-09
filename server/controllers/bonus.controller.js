import * as bonusService from "../services/bonus.service.js";

// ────────────────────────────────────────────────────────────────
// Bonus reports
// ────────────────────────────────────────────────────────────────

export async function postReport(req, res, next) {
  const { avreich_id, seder_id, date, bonus_code, value } = req.body ?? {};
  try {
    await bonusService.reportBonus(
      {
        avreich_id: Number(avreich_id),
        seder_id: seder_id != null ? Number(seder_id) : null,
        date,
        bonus_code,
        value: value ?? null,
      },
      req.user?.userId,
    );
    res.status(204).end();
  } catch (error) {
    next(error);
  }
}

export async function deleteReport(req, res, next) {
  const { avreich_id, bonus_code, date, seder_id } = req.body ?? {};
  try {
    await bonusService.removeBonus({
      avreich_id: Number(avreich_id),
      bonus_code,
      date,
      seder_id: seder_id != null ? Number(seder_id) : null,
    });
    res.status(204).end();
  } catch (error) {
    next(error);
  }
}

// ────────────────────────────────────────────────────────────────
// Bonus types (catalog)
// ────────────────────────────────────────────────────────────────

export async function listBonusTypes(_req, res, next) {
  try {
    const result = await bonusService.listBonusTypes();
    res.json(result);
  } catch (error) {
    next(error);
  }
}

export async function getBonusType(req, res, next) {
  const { id } = req.params;
  try {
    const result = await bonusService.getBonusType(Number(id));
    res.json(result);
  } catch (error) {
    next(error);
  }
}

export async function createBonusType(req, res, next) {
  try {
    const result = await bonusService.createBonusType(
      req.body ?? {},
      req.user?.userId,
    );
    res.status(201).json(result);
  } catch (error) {
    next(error);
  }
}

export async function updateBonusType(req, res, next) {
  const { id } = req.params;
  try {
    const result = await bonusService.updateBonusType(
      Number(id),
      req.body ?? {},
      req.user?.userId,
    );
    res.json(result);
  } catch (error) {
    next(error);
  }
}

export async function deleteBonusType(req, res, next) {
  const { id } = req.params;
  try {
    const result = await bonusService.deleteBonusType(
      Number(id),
      req.user?.userId,
    );
    res.json(result);
  } catch (error) {
    next(error);
  }
}

export async function replaceOptions(req, res, next) {
  const { id } = req.params;
  const { options } = req.body ?? {};
  try {
    const result = await bonusService.replaceOptions(Number(id), options);
    res.json(result);
  } catch (error) {
    next(error);
  }
}

export async function replaceSedarim(req, res, next) {
  const { id } = req.params;
  const { seder_ids } = req.body ?? {};
  try {
    const ids = Array.isArray(seder_ids)
      ? seder_ids.map((x) => Number(x))
      : seder_ids;
    const result = await bonusService.replaceSedarim(
      Number(id),
      ids,
      req.user?.userId,
    );
    res.json(result);
  } catch (error) {
    next(error);
  }
}
