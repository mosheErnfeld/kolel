import * as reminderService from "../services/reminder.service.js";

// ─── streams ─────────────────────────────────────────────────────────────────

export async function listStreams(_req, res, next) {
  try {
    const result = await reminderService.listStreams();
    res.json(result);
  } catch (error) {
    next(error);
  }
}

export async function updateStream(req, res, next) {
  const { id } = req.params;
  try {
    const result = await reminderService.updateStream(Number(id), req.body ?? {});
    res.json(result);
  } catch (error) {
    next(error);
  }
}

// ─── schedule ────────────────────────────────────────────────────────────────

export async function listSchedule(req, res, next) {
  const { id } = req.params;
  try {
    const result = await reminderService.listSchedule(Number(id));
    res.json(result);
  } catch (error) {
    next(error);
  }
}

export async function createScheduleEntry(req, res, next) {
  const { id } = req.params;
  try {
    const result = await reminderService.createScheduleEntry(
      Number(id),
      req.body ?? {},
      req.user?.userId,
    );
    res.status(201).json(result);
  } catch (error) {
    next(error);
  }
}

export async function updateScheduleEntry(req, res, next) {
  const { id, scheduleId } = req.params;
  try {
    const result = await reminderService.updateScheduleEntry(
      Number(id),
      Number(scheduleId),
      req.body ?? {},
      req.user?.userId,
    );
    res.json(result);
  } catch (error) {
    next(error);
  }
}

export async function deleteScheduleEntry(req, res, next) {
  const { id, scheduleId } = req.params;
  try {
    await reminderService.deleteScheduleEntry(Number(id), Number(scheduleId));
    res.status(204).end();
  } catch (error) {
    next(error);
  }
}
