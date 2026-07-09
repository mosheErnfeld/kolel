import { runsql } from "../functions.js";
import dayjs from "dayjs";
import customParseFormat from "dayjs/plugin/customParseFormat.js";
dayjs.extend(customParseFormat);

// עוגן-חמישי לבונוס שבועי - חייב להישאר זהה למימוש השרת:
// server/utils/time.js (normalizeToWeekThursday) + server/services/bonus.service.js (computePeriodFields).
// daysToThursday = 4 - dow (0=א' .. 6=ש'); week = ceil(יום-החמישי / 7) => 1..5.
function computeWeeklyPeriod(today) {
  const thursday = today.add(4 - today.day(), "day");
  return {
    weeklyYear: thursday.year(),
    weeklyMonth: thursday.month() + 1,
    weeklyWeek: Math.ceil(thursday.date() / 7),
  };
}

export async function presence(call) {
  const now_dt = dayjs().format("YYYY-MM-DD HH:mm:ss");
  const check_phone = await runsql(
    `SELECT * FROM authorized_phones ap
     WHERE ap.phone = ?
       AND EXISTS (
         SELECT 1 FROM phone_authorization_grants g
         WHERE g.phone_id = ap.id
           AND g.valid_from <= ?
           AND (g.expires_at IS NULL OR g.expires_at > ?)
       )`,
    [call.phone, now_dt, now_dt],
  );
  if (check_phone.length === 0) {
    return call.id_list_message([
      {
        type: "text",
        data: "טלפון זה אינו מאושר לכניסה לשלוחה, נא התקשרו מטלפון מאושר",
      },
    ]);
  }

  let check_user;
  const today_date = dayjs().format("YYYY-MM-DD");
  while (true) {
    const press_id = await call.read(
      [
        {
          type: "text",
          data: "נא הַקִישוּ את המספר האישי שלכם ובסיום הַקִישוּ סולמית",
        },
      ],
      "tap",
      {
        removeInvalidChars: true,
        val_name: "press_id",
        min_digits: 2,
        max_digits: 11,
        typing_playback_mode: "No",
      },
    );
    check_user = await runsql(
      `SELECT avreichim.*,
        EXISTS(
          SELECT 1 FROM avreich_active_periods aap
          WHERE aap.avreich_id = avreichim.id
            AND aap.valid_from <= ?
            AND (aap.valid_to IS NULL OR aap.valid_to >= ?)
        ) AS is_active_now
       FROM avreichim
       WHERE personal_code = ? or id_number = ?`,
      [today_date, today_date, press_id, press_id],
    );
    if (check_user.length === 0) {
      await call.read(
        [{ type: "text", data: `מספר אישי זה אינו קיים במערכת, נא לנסות שוב` }],
        "tap",
        { removeInvalidChars: true, val_name: `hello`, max_digits: 1, sec_wait: 0.1, allow_empty: true, typing_playback_mode: "No" },
      );
      continue;
    }
    break;
  }

  if (check_user[0].is_active_now != 1) {
    return call.id_list_message([
      { type: "text", data: "אינך פעיל במערכת בתאריך זה, לא ניתן לדווח" },
    ]);
  }

  await call.read(
    [{ type: "text", data: `שלום ${check_user[0].first_name} ${check_user[0].last_name}` }],
    "tap",
    { removeInvalidChars: true, val_name: `hello`, max_digits: 1, sec_wait: 0.1, allow_empty: true, typing_playback_mode: "No" },
  );

  const now = dayjs().format("HH:mm:ss");
  const check_seder = await runsql(
    `SELECT
        sedarim.id as id,
        sedarim.name,
        sedarim.start_time,
        sedarim.end_time,
        COALESCE(sp.phone_window_before_minutes, 0) AS phone_window_before_minutes,
        COALESCE(sp.phone_window_after_minutes, 0) AS phone_window_after_minutes,
        COALESCE(sp.auto_exit_offset_minutes, 0) AS auto_exit_offset_minutes
    FROM avreich_sedarim
    INNER JOIN sedarim ON sedarim.id = avreich_sedarim.seder_id
    LEFT JOIN (
        SELECT
            seder_id,
            MAX(phone_window_before_minutes) AS phone_window_before_minutes,
            MAX(phone_window_after_minutes) AS phone_window_after_minutes,
            MAX(auto_exit_offset_minutes) AS auto_exit_offset_minutes
        FROM seder_policies
        WHERE is_active = 1
        GROUP BY seder_id
    ) sp ON sp.seder_id = sedarim.id
    WHERE avreich_sedarim.avreich_id = ?
      AND sedarim.is_active = 1
      AND avreich_sedarim.valid_from <= CURDATE()
      AND (avreich_sedarim.valid_to IS NULL OR avreich_sedarim.valid_to >= CURDATE())
      AND ? >= DATE_SUB(sedarim.start_time, INTERVAL COALESCE(sp.phone_window_before_minutes, 0) MINUTE)
      AND ? <= DATE_ADD(sedarim.end_time, INTERVAL COALESCE(sp.phone_window_after_minutes, 0) MINUTE)`,
    [check_user[0].id, now, now],
  );
  if (check_seder.length === 0) {
    return call.id_list_message([
      { type: "text", data: "אין לך סדר פעיל כרגע, נא לנסות שוב מאוחר יותר" },
    ]);
  }

  const check_session = await runsql(
    `SELECT attendance_events.event_type, attendance_sessions.id as session_id
        FROM attendance_sessions
        INNER JOIN attendance_events ON attendance_sessions.id = attendance_events.session_id
        WHERE attendance_sessions.avreich_id = ? and attendance_sessions.seder_id = ?
          AND attendance_sessions.session_date = ?
        ORDER BY attendance_events.id DESC
        LIMIT 1`,
    [check_user[0].id, check_seder[0].id, dayjs().format("YYYY-MM-DD")],
  );

  if (check_session.length < 1 || check_session[0].event_type === "exit") {
    if (now > check_seder[0].end_time) {
      return call.id_list_message([
        { type: "text", data: "הסדר כבר הסתיים, לא ניתן לדווח כניסה" },
      ]);
    }
    const ok_entry = await call.read(
      [
        {
          type: "text",
          data: `לאישור דיווח כניסה ל${check_seder[0].name} הַקֶש 1, לביטול הַקֶש 2`,
        },
      ],
      "tap",
      {
        removeInvalidChars: true,
        val_name: "ok_entry",
        max_digits: 1,
        digits_allowed: [1, 2],
        typing_playback_mode: "No",
      },
    );
    if (ok_entry == "1") {
      let session_id;
      if (check_session.length < 1) {
        session_id = await runsql(
          `INSERT INTO attendance_sessions (avreich_id, seder_id, session_date) VALUES (?, ?, ?)`,
          [check_user[0].id, check_seder[0].id, dayjs().format("YYYY-MM-DD")],
        );
      } else {
        session_id = check_session[0].session_id;
      }
      const entry_time = now < check_seder[0].start_time
        ? `${dayjs().format("YYYY-MM-DD")} ${check_seder[0].start_time}`
        : dayjs().format("YYYY-MM-DD HH:mm:ss");
      await runsql(
        `INSERT INTO attendance_events (session_id, event_type, event_time, source_method, authorized_phone_id) VALUES (?, 'entry', ?, 'phone', ?)`,
        [session_id, entry_time, check_phone[0].id],
      );
      return call.id_list_message([
        { type: "text", data: "הכניסה דווחה בהצלחה" },
      ]);
    } else if (ok_entry == "2") {
      return call.id_list_message([
        { type: "text", data: "דיווח הכניסה בוטל" },
      ]);
    }
  }

  const ok_exit = await call.read(
    [
      {
        type: "text",
        data: `לאישור דיווח יציאה ל${check_seder[0].name} הַקֶש 1, לביטול הַקֶש 2`,
      },
    ],
    "tap",
    {
      removeInvalidChars: true,
      val_name: "ok_exit",
      max_digits: 1,
      digits_allowed: [1, 2],
      typing_playback_mode: "No",
    },
  );
  if (ok_exit == "1") {
    const exit_time = now > check_seder[0].end_time
      ? `${dayjs().format("YYYY-MM-DD")} ${check_seder[0].end_time}`
      : dayjs().format("YYYY-MM-DD HH:mm:ss");
    await runsql(
      `INSERT INTO attendance_events (session_id, event_type, event_time, source_method, authorized_phone_id) VALUES (?, 'exit', ?, 'phone', ?)`,
      [check_session[0].session_id, exit_time, check_phone[0].id],
    );

    // עוגני-תקופה מחושבים פעם-אחת ב-JS (לא CURDATE) - חלון-האיסוף חייב להישאר
    // זהה ללוגיקת השרת: server/repositories/reminder.repository.js
    // (findEffectiveScheduleByStream) + docs/phone-handoff-reminders.md סעיף 4.1.
    const today = dayjs();
    const todayStr = today.format("YYYY-MM-DD");
    const todayDow = today.day();   // 0=א' .. 6=ש' (תואם DAYOFWEEK-1 בשרת)
    const todayDom = today.date();  // 1..31

    const dailyYear = today.year();
    const dailyMonth = today.month() + 1;
    const dailyDay = today.date();

    const weekCur = computeWeeklyPeriod(today);
    const weekPrev = computeWeeklyPeriod(today.subtract(7, "day"));

    const monCur = { year: today.year(), month: today.month() + 1 };
    const monPrevAnchor = today.subtract(1, "month");
    const monPrev = { year: monPrevAnchor.year(), month: monPrevAnchor.month() + 1 };

    // מקור-אמת יחיד לתקופה - משמש גם לבדיקת-הקיום וגם ל-INSERT.
    function periodForBonus(bt) {
      if (bt.frequency === "one_time") return { year: 0, month: 0, week: 0, day: 0 };
      if (bt.frequency === "daily")
        return { year: dailyYear, month: dailyMonth, week: 0, day: dailyDay };
      const prev = bt.reminder_period_target === "previous";
      if (bt.frequency === "weekly") {
        const w = prev ? weekPrev : weekCur;
        return { year: w.weeklyYear, month: w.weeklyMonth, week: w.weeklyWeek, day: 0 };
      }
      const m = prev ? monPrev : monCur;
      return { year: m.year, month: m.month, week: 0, day: 0 };
    }

    // פאזה 1: מועמדים לפי שיוך-לסדר + חלון-תזכורת (זרם מאופשר + לוח אפקטיבי
    // + reminder_day<=). daily/one_time חוזרים תמיד. בלי דדופ - הוא בפאזה 2.
    const bonus_types = await runsql(
      `SELECT bt.id, bt.code, bt.name, bt.description, bt.frequency, bt.scope,
              bt.value_type, bt.display_order,
              rs.period_target AS reminder_period_target
    FROM bonus_types bt
    INNER JOIN seder_bonus_types sbt
            ON sbt.bonus_type_id = bt.id AND sbt.seder_id = ? AND sbt.is_active = 1
    LEFT JOIN reminder_streams st
           ON st.bonus_type_id = bt.id AND st.stream_kind = 'bonus' AND st.enabled = 1
    LEFT JOIN reminder_schedule rs
           ON rs.stream_id = st.id
          AND rs.id = (
            SELECT id FROM reminder_schedule
            WHERE stream_id = st.id AND effective_from <= ?
            ORDER BY effective_from DESC LIMIT 1
          )
    WHERE bt.is_active = 1
      AND (
        bt.frequency IN ('daily', 'one_time')
        OR (bt.frequency = 'weekly'  AND rs.id IS NOT NULL AND rs.reminder_day <= ?)
        OR (bt.frequency = 'monthly' AND rs.id IS NOT NULL AND rs.reminder_day <= ?)
      )
    ORDER BY bt.display_order ASC`,
      [check_seder[0].id, todayStr, todayDow, todayDom],
    );

    // פאזה 2: גייטינג לפי קיום דיווח (מחליף את הדדופ שהיה ב-SQL). מוחל על כל
    // מועמד - כולל daily/one_time - כדי לא לשאול פעמיים על אותה תקופה, וגם דדופ
    // מול דיווחי-דשבורד (אותו קידוד תקופה + seder_key). התקופה מ-periodForBonus.
    const to_ask = [];
    for (const bonus_type of bonus_types) {
      const period = periodForBonus(bonus_type);
      const seder_id_for_bonus = bonus_type.scope === "per_seder" ? check_seder[0].id : null;
      const already_reported = await runsql(
        `SELECT 1 FROM avreich_bonus_reports
    WHERE bonus_type_id = ? AND avreich_id = ?
      AND seder_key = ?
      AND period_year = ? AND period_month = ? AND period_week = ? AND period_day = ?
    LIMIT 1`,
        [
          bonus_type.id,
          check_user[0].id,
          seder_id_for_bonus ?? 0,
          period.year, period.month, period.week, period.day,
        ],
      );
      if (already_reported.length > 0) continue;
      to_ask.push({ bonus_type, period, seder_id_for_bonus });
    }
    if (to_ask.length < 1) {
      return call.id_list_message([
        { type: "text", data: "היציאה דווחה בהצלחה" },
      ]);
    }

    for (const { bonus_type, period, seder_id_for_bonus } of to_ask) {
      const p_year  = period.year;
      const p_month = period.month;
      const p_week  = period.week;
      const p_day   = period.day;

      if (bonus_type.value_type === "boolean") {
        const if_bonus_report = await call.read(
          [
            {
              type: "text",
              data: `האם ${bonus_type.description}? אם כן הַקֶש 1, אם לא הַקֶש 2`,
            },
          ],
          "tap",
          {
            removeInvalidChars: true,
            val_name: `if_bonus_${bonus_type.code}`,
            max_digits: 1,
            digits_allowed: [1, 2],
            typing_playback_mode: "No",
          },
        );
        if (if_bonus_report == "1") {
          await runsql(
            `INSERT IGNORE INTO avreich_bonus_reports (avreich_id, bonus_type_id, session_id, seder_id, report_date, period_year, period_month, period_week, period_day) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [
              check_user[0].id,
              bonus_type.id,
              check_session[0].session_id,
              seder_id_for_bonus,
              today.format("YYYY-MM-DD"),
              p_year, p_month, p_week, p_day,
            ],
          );
        }
      } else if (bonus_type.value_type === "select") {
        const options = await runsql(
          `SELECT * FROM bonus_type_options WHERE bonus_type_id = ? ORDER BY display_order ASC`,
          [bonus_type.id],
        );
        if (options.length === 0) {
          console.error(`לא נמצאו תשובות עבור שאלת בונוס ${bonus_type.code}`);
          continue;
        }
        const options_text = options.map((option, index) => `אם ${option.label} הַקֶש ${index + 1}`).join(", ");
        const keys = options.map((_, index) => index + 1);
        keys.push(0);
        const type_bonus_report = await call.read(
          [
            { type: "text", data: bonus_type.description },
            { type: "text", data: options_text },
            { type: "text", data: "לדילוג הַקֶש 0" },
          ],
          "tap",
          {
            removeInvalidChars: true,
            val_name: `if_bonus_${bonus_type.code}`,
            max_digits: keys.length.toString().length,
            digits_allowed: keys,
            typing_playback_mode: "No",
          },
        );
        if (type_bonus_report !== "0") {
          const selected_option = options[type_bonus_report - 1];
          await runsql(
            `INSERT IGNORE INTO avreich_bonus_reports (avreich_id, bonus_type_id, session_id, seder_id, report_date, period_year, period_month, period_week, period_day, value) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [
              check_user[0].id,
              bonus_type.id,
              check_session[0].session_id,
              seder_id_for_bonus,
              today.format("YYYY-MM-DD"),
              p_year, p_month, p_week, p_day,
              selected_option.value,
            ],
          );
        }
      }
    }
    return call.id_list_message([
      { type: "text", data: "דיווח היציאה הושלמה בהצלחה" },
    ]);
  } else if (ok_exit == "2") {
    return call.id_list_message([{ type: "text", data: "דיווח היציאה בוטל" }]);
  }
}
