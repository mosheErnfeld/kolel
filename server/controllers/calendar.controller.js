import * as calendarService from "../services/calendar.service.js";

// ─── periods ────────────────────────────────────────────────────────────────

export async function listPeriods(_req, res) {
  const result = await calendarService.listPeriods();
  res.json(result);
}

export async function createPeriod(req, res) {
  const result = await calendarService.createPeriod(req.body ?? {}, req.user?.userId);
  res.status(201).json(result);
}

export async function updatePeriod(req, res) {
  const result = await calendarService.updatePeriod(
    Number(req.params.id),
    req.body ?? {},
    req.user?.userId,
  );
  res.json(result);
}

export async function deletePeriod(req, res) {
  await calendarService.deletePeriod(Number(req.params.id));
  res.status(204).end();
}

// ─── weekly activity patterns ─────────────────────────────────────────────

export async function listPatterns(req, res) {
  const includeInactive = req.query?.include_inactive === "true";
  const result = await calendarService.listPatterns({ includeInactive });
  res.json(result);
}

export async function createPattern(req, res) {
  const result = await calendarService.createPattern(req.body ?? {}, req.user?.userId);
  res.status(201).json(result);
}

export async function updatePattern(req, res) {
  const result = await calendarService.updatePatternDays(
    Number(req.params.id),
    req.body ?? {},
    req.user?.userId,
  );
  res.json(result);
}

export async function deletePattern(req, res) {
  await calendarService.deletePattern(Number(req.params.id));
  res.status(204).end();
}

// ─── days ───────────────────────────────────────────────────────────────────

export async function getDays(req, res) {
  const result = await calendarService.getDays(req.query.from, req.query.to);
  res.json(result);
}

export async function replaceDay(req, res) {
  const result = await calendarService.replaceDay(
    req.params.date,
    req.body ?? {},
    req.user?.userId,
  );
  res.json(result);
}

export async function clearDay(req, res) {
  await calendarService.clearDay(req.params.date);
  res.status(204).end();
}
