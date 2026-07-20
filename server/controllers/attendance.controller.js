import * as attendanceService from "../services/attendance.service.js";

export async function list(req, res, next) {
  const { date, seder_id } = req.query;
  try {
    const result = await attendanceService.getByDateAndSeder(
      date,
      Number(seder_id),
    );
    res.json(result);
  } catch (error) {
    next(error);
  }
}

export async function summary(req, res, next) {
  const { seder_id, from, to } = req.query;
  try {
    const result = await attendanceService.getSummaryByRange(
      Number(seder_id),
      from,
      to,
    );
    res.json(result);
  } catch (error) {
    next(error);
  }
}

export async function exportReport(req, res, next) {
  const { seder_id, from, to } = req.query;
  try {
    const result = await attendanceService.buildExportReport(
      Number(seder_id),
      from,
      to,
    );
    res.json(result);
  } catch (error) {
    next(error);
  }
}

export async function addPair(req, res, next) {
  const { avreich_id, seder_id, date, entry_time, exit_time, note, entry_note } =
    req.body;
  try {
    const result = await attendanceService.addPair(
      {
        avreich_id: Number(avreich_id),
        seder_id: Number(seder_id),
        date,
        entry_time,
        exit_time,
        note,
        entry_note,
      },
      req.user.userId,
    );
    res.status(201).json(result);
  } catch (error) {
    next(error);
  }
}

export async function updatePair(req, res, next) {
  const entryId = Number(req.params.entryId);
  const { entry_time, exit_time, entry_note } = req.body ?? {};
  try {
    const result = await attendanceService.updatePair(
      entryId,
      { entry_time, exit_time, entry_note },
      req.user.userId,
    );
    res.json(result);
  } catch (error) {
    next(error);
  }
}

export async function deletePair(req, res, next) {
  const entryId = Number(req.params.entryId);
  try {
    await attendanceService.deletePair(entryId);
    res.status(204).end();
  } catch (error) {
    next(error);
  }
}

export async function reportOnes(req, res, next) {
  const { avreich_id, seder_id, date, ones_type, absent_from, absent_to, reason } =
    req.body ?? {};
  try {
    const result = await attendanceService.reportOnes(
      {
        avreich_id: Number(avreich_id),
        seder_id: Number(seder_id),
        date,
        ones_type,
        absent_from,
        absent_to,
        reason,
      },
      req.user.userId,
    );
    res.status(201).json(result);
  } catch (error) {
    next(error);
  }
}

export async function patchOnes(req, res, next) {
  const id = Number(req.params.id);
  const patch = req.body ?? {};
  try {
    await attendanceService.updateOnesPeriod(id, patch, req.user.userId);
    res.status(200).json({ ok: true });
  } catch (error) {
    next(error);
  }
}

export async function deleteOnesById(req, res, next) {
  const id = Number(req.params.id);
  try {
    await attendanceService.deleteOnesPeriod(id);
    res.status(204).end();
  } catch (error) {
    next(error);
  }
}
