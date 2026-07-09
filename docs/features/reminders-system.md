# מערכת תזכורות (Reminders System)

> עודכן לאחרונה: 2026-06-01

## סטטוס כללי

| שלב | סטטוס |
|-----|--------|
| 0 — Intake | ✅ הושלם (20.5.2026) |
| 1 — Master Plan | ✅ הושלם (20.5.2026) — מסמך זה |
| 2 — DB (טבלאות חדשות + מיגרציה + DROP) | ✅ הושלם (20.5.2026) |
| 3 — Server (דומיין `reminder` + הרחבת `bonus-types` + ניקוי `ones-reminder-schedule`) | ✅ הושלם (24.5.2026) |
| 4 — Client (5 שלבי-משנה — ראה למטה) | ✅ הושלם (24.5.2026) |
| 4.1 — Data Layer (types + API + react-query) | ✅ הושלם (24.5.2026) |
| 4.2 — UI primitives (`Switch` + `Drawer`) + החלפת הטאב | ✅ הושלם (24.5.2026) |
| 4.3 — `RemindersTab` + `ReminderCard` | ✅ הושלם (24.5.2026) |
| 4.4 — `ScheduleDrawer` + `ScheduleEntryForm` | ✅ הושלם (24.5.2026) |
| 4.5 — Bonus integration + ניקוי הישן | ✅ הושלם (24.5.2026) |
| 5 — UX/UI פוליש + תיעוד (כולל תיקון TZ + frequency-aware) | ✅ הושלם (26.5.2026) |
| 6 — Refactor: `period_target` פר-row + `effective_from` (weekly≠monthly) | 🟡 בעבודה (26.5.2026) |
| 6.1 — DB (ALTER + מיגרציית נתונים + UNIQUE חדש) | ✅ הושלם (26.5.2026) |
| 6.2 — Server (`reminder.service` + `loadEffectiveSchedule` + `resetStreamForBonus`) | ✅ הושלם (26.5.2026) |
| 6.3 — Client (types) | ✅ הושלם (26.5.2026) |
| 6.4 — Client (utils — `formatEffectiveFromLabel`/`formatWeekPreview`) | ✅ הושלם (26.5.2026) |
| 6.5 — Client (UI — Drawer/Form/Card) | ✅ הושלם (26.5.2026) |
| 6.6 — Docs + Rules + Tests | ✅ הושלם (26.5.2026) |
| 6.7 — בדיקה ויזואלית + סגירת Backlog #3 ו-#7 | ⬜ ממתין (בדיקה ויזואלית בלבד) |
| 6.8 — UX copy polish (טקסטים, warning, Drawer משמאל) | ✅ הושלם (1.6.2026) |

## מטרה עסקית

המנהל מגדיר *מתי* המערכת הטלפונית (בעתיד) תזכיר על דיווחים: אונס פתוח ללא טופס, בונוסים שבועיים, ובונוסים חודשיים. הפיצ׳ר מספק רק את שכבת הקונפיגורציה — לא את מנוע הירי הטלפוני עצמו.

כיום קיים רק `OnesReminderSchedule` (לוח זמני הזכרה לאונס בלבד) עם UI נפרד ב-`/management`. אין שום דרך להגדיר תזכורות לבונוסים שבועיים/חודשיים, והמנהל נאלץ "לזכור לבד". הפיצ׳ר מאחד את כל ההגדרות לטאב יחיד "תזכורות" ומחליף את הטאב הקיים.

## שלבים רלוונטיים לפיצ׳ר זה

- [x] שלב 0 — Intake
- [x] שלב 1 — Master Plan
- [x] שלב 2 — DB
- [x] שלב 3 — Server
- [x] שלב 4 — Client (5 שלבי-משנה)
  - [x] 4.1 — Data Layer
  - [x] 4.2 — UI primitives + החלפת הטאב
  - [x] 4.3 — `RemindersTab` + `ReminderCard`
  - [x] 4.4 — `ScheduleDrawer` + `ScheduleEntryForm`
  - [x] 4.5 — Bonus integration + ניקוי הישן
- [x] שלב 5 — UX/UI + תיעוד
- [ ] שלב 6 — Refactor (`period_target` פר-row + `effective_from`)
  - [x] 6.1 — DB
  - [x] 6.2 — Server
  - [x] 6.3 — Client (types)
  - [x] 6.4 — Client (utils)
  - [x] 6.5 — Client (UI)
  - [x] 6.6 — Docs + Rules + Tests
  - [ ] 6.7 — בדיקה ויזואלית + סגירת Backlog #3/#7

## In Scope / Out of Scope

**בפנים:**
- שתי טבלאות חדשות: `reminder_streams` (זרם פר אונס/בונוס) + `reminder_schedule` (לוח חודשי פר זרם).
- מיגרציה אטומית מ-`ones_reminder_schedule` הקיימת לטבלאות החדשות + `DROP` של הישנה.
- דומיין שרת חדש `reminder` (repository/service/controller/router) עם 6 endpoints חדשים.
- הרחבת `POST /api/bonus-types` ל-create-with-reminder (transaction) ו-`GET /api/bonus-types/:id` להחזיר `reminder`.
- מחיקה מלאה של דומיין `ones-reminder-schedule` (server + client).
- טאב "תזכורות" ב-`/management` שמחליף את "לוח זמני הזכרה" — 3 אזורים (אונס / בונוסים שבועיים / בונוסים חודשיים).
- אונס מתנהג כמו בונוס חודשי מבחינת data ו-UI, כולל שדה "תקופה" (current/previous).
- Drawer גנרי חדש (`components/ui/Drawer.tsx`) לעריכת לוח של זרם.
- בונוס חדש שבועי/חודשי מקבל אוטומטית `reminder_streams` + שורת לוח לחודש הנוכחי (defaults: 25 לחודשי, יום חמישי לשבועי, `period_target=current`).
- `BonusTypeEditModal`: סיכום בלבד של ה-reminder + לינק לטאב התזכורות (לא עריכה).

**בחוץ (לא בפיצ׳ר זה):**
- מנוע הירי הטלפוני בפועל (תקרה: רק שכבת הקונפיגורציה).
- עריכה bulk לכל החודשיים/שבועיים יחד (Phase 2 עתידי).
- חד-פעמי `is_one_off` למבצעים (Phase 2).
- "סוף חודש - X" כיום יחסי במקום ערך קבוע (Phase 2).
- חישוב שבועות לפי פרשת השבוע (לוח גרגוריאני בלבד).
- אינטגרציה עם ימי נוכחות לסדר — יטופל ב-engine העתידי.
- Clamping של יום 29-31 בפברואר ב-UI — יבוצע ב-engine; ב-UI רק hint.

## שאלות פתוחות + החלטות שאושרו

| נושא | החלטה | תאריך |
|------|--------|-------|
| מיקום ה-UI | טאב יחיד "תזכורות" ב-`/management` שמחליף את "לוח זמני הזכרה" | 2026-05-20 |
| מבנה נתונים | שתי טבלאות חדשות (`reminder_streams` + `reminder_schedule`) במקום הרחבת הטבלה הקיימת | 2026-05-20 |
| הטיפול ב-`ones_reminder_schedule` | מיגרציה ל-`reminder_schedule` ואז `DROP TABLE` — לא להשאיר טבלה ישנה | 2026-05-20 |
| מיקום `period_target` | ~~על הזרם~~ → **שלב 6**: על שורת הלוח (`reminder_schedule.period_target`) — כל row היא "כלל מלא" (יום + period) | 2026-05-26 |
| התנהגות אונס | זהה לבונוס חודשי (כולל בחירת תקופה current/previous); הבדל: לא ב-`bonus_types`, ובכרטיס אין תג scope | 2026-05-20 |
| מתג "תזכורת פעילה" | פר-זרם, default ON, ללא ConfirmDialog בכיבוי | 2026-05-20 |
| אונס — מחיקת הזרם עצמו | חסומה ברמת ה-service (רק שורות הלוח ניתנות למחיקה) | 2026-05-20 |
| יצירת בונוס חדש שבועי/חודשי | אוטומטית גם `reminder_streams` + שורת לוח לחודש הנוכחי | 2026-05-20 |
| Defaults לבונוס חדש | יום 25 לחודשי, יום חמישי (`day=4`) לשבועי, `period_target=current`, `enabled=true` | 2026-05-20 |
| בונוסים קיימים במיגרציה | מקבלים גם שורת לוח לחודש הנוכחי עם אותם defaults (25/4) — לא רק stream ריק | 2026-05-20 |
| `fk_reminder_streams_bonus` action | `ON DELETE RESTRICT` (לא CASCADE) — באג ב-MySQL 8.0.45 עם base column של GENERATED indexed | 2026-05-20 |
| דפוס יצירת טבלאות | CREATE + ALTER נפרדים (לא FK inline) + ENGINE/CHARSET/COLLATE מפורשים תואמים ל-`bonus_types` | 2026-05-20 |
| Edit modal של בונוס | סיכום read-only + לינק לטאב התזכורות (לא עריכה inplace) | 2026-05-20 |
| בונוס מושבת בקטלוג | לא מופיע ברשימת הזרמים (הנתונים נשמרים ב-DB) | 2026-05-20 |
| בונוס עם מתג כבוי | מופיע דהוי (60% opacity), לא נעלם | 2026-05-20 |
| `reminder_day` בחודשי 29-31 | input 1-31 רגיל + hint "תוצא ב-28/29 בפברואר"; clamp במנוע, לא ב-UI | 2026-05-20 |
| Drawer vs Modal | Drawer גנרי חדש (`components/ui/Drawer.tsx`) — לא Modal — לעריכת לוח של זרם | 2026-05-20 |
| API contract | 6 endpoints חדשים תחת `/api/reminders/streams`; מחיקה מלאה של `/api/ones-reminder-schedule` | 2026-05-20 |
| מודל מנטלי — תזכורות תגובתיות | המערכת לא מחייגת; האברך מתקשר → policy lookup בכל שיחה. אין event log → `reminder_day`/`period_target`/`note` ניתנים לעריכה; רק `effective_from` (זהות השורה) חסום | 2026-05-26 |
| `reminder_day` — סמנטיקת חלון | נקודת **התחלה** של חלון תזכורת (`<=`), לא יום-בודד (`=`). תיקון SQL ב-`docs/PRODUCT.md` כחלק משלב 6 | 2026-05-26 |
| UX weekly date picker | `<input type="date">` + preview "ייבחר השבוע: ראשון X.Y - שבת X.Y"; snap ל-ראשון בשרת | 2026-05-26 |
| Backlog #7 — frequency change ללא דיווחים | איפוס אוטומטי: מחיקת stream+schedule + `createDefaultStreamForBonus` עם frequency חדש, בטרנזקציה | 2026-05-26 |
| עריכת `period_target` ב-PUT schedule | ניתן לעריכה (כמו `reminder_day`/`note`); רק `effective_from` חסום | 2026-05-26 |

---

## שלב 2 — DB

### שינויים (SQL להריץ ב-phpMyAdmin)

**A. יצירת הטבלאות החדשות** (CREATE + ALTER נפרדים — דפוס מומלץ עבור MySQL 8.0.45 בproduction):

```sql
-- A.1 — reminder_streams (בלי FK)
CREATE TABLE `reminder_streams` (
  `id` int NOT NULL AUTO_INCREMENT,
  `stream_kind` enum('ones','bonus') NOT NULL,
  `bonus_type_id` int DEFAULT NULL,
  `enabled` tinyint(1) NOT NULL DEFAULT '1',
  `period_target` enum('current','previous') NOT NULL DEFAULT 'current',
  `bonus_key` int GENERATED ALWAYS AS (COALESCE(`bonus_type_id`, 0)) STORED,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_reminder_stream` (`stream_kind`, `bonus_key`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- A.2 — FK ל-bonus_types (RESTRICT — לא CASCADE; ראו הסבר למטה)
ALTER TABLE `reminder_streams`
  ADD CONSTRAINT `fk_reminder_streams_bonus`
    FOREIGN KEY (`bonus_type_id`)
    REFERENCES `bonus_types` (`id`) ON DELETE RESTRICT;

-- A.3 — reminder_schedule (בלי FK)
CREATE TABLE `reminder_schedule` (
  `id` int NOT NULL AUTO_INCREMENT,
  `stream_id` int NOT NULL,
  `year` smallint NOT NULL,
  `month` tinyint NOT NULL,
  `reminder_day` tinyint NOT NULL,
  `note` varchar(250) DEFAULT NULL,
  `updated_by` int DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_schedule_period` (`stream_id`, `year`, `month`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- A.4 — 2 FKs ל-reminder_schedule (CASCADE ל-stream, SET NULL ל-user)
ALTER TABLE `reminder_schedule`
  ADD CONSTRAINT `fk_reminder_schedule_stream`
    FOREIGN KEY (`stream_id`)
    REFERENCES `reminder_streams` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `fk_reminder_schedule_user`
    FOREIGN KEY (`updated_by`)
    REFERENCES `users` (`id`) ON DELETE SET NULL;
```

> **הערות מימוש שזוהו ב-production**:
> 1. **שמות FK ייחודיים ברמת ה-DB**: `fk_schedule_user` (שם המקורי שתוכנן) מתנגש עם constraint קיים על `ones_reminder_schedule`. השם הסופי `fk_reminder_schedule_user`.
> 2. **`ON DELETE CASCADE` נכשל ב-`#1215`** כאשר ה-FK הוא על base column של indexed GENERATED column. `bonus_type_id` הוא בסיס של `bonus_key` המאונדקס ב-UNIQUE — לכן `fk_reminder_streams_bonus` נשאר `ON DELETE RESTRICT`. אין השפעה אמיתית על הפיצ׳ר: באפליקציה נעשה רק soft-delete של בונוסים (`is_active=0`). הסרת ה-stream בעת hard-delete של bonus_type תטופל ב-Stage 3 (`bonus.service.deleteBonusType` — למחוק stream קודם בטרנזקציה).
> 3. **דפוס CREATE + ALTER** במקום FK inline — תואם לדפוס שיוצר phpMyAdmin בקובץ ה-dump, וגם עוקף את המגבלה למעלה.
> 4. **`ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci`** במפורש — תואם ל-`bonus_types` (לעומת ברירת המחדל של ה-DB בproduction שהיא `utf8mb4_unicode_ci`).

**B. בדיקת בטיחות לפני מיגרציה:**

```sql
-- צפי: 3 (תואם ל-INSERT בקטע 'Dumping data for table ones_reminder_schedule' ב-kolel.sql)
SELECT COUNT(*) AS ones_rows_before FROM ones_reminder_schedule;

-- צפי: מספר הבונוסים הפעילים שבועי/חודשי בקטלוג
SELECT COUNT(*) AS active_weekly_monthly_bonuses
FROM bonus_types
WHERE is_active = 1 AND frequency IN ('weekly','monthly');
```

**C. מיגרציה אטומית (בתוך טרנזקציה):**

```sql
START TRANSACTION;

-- C.1: יצירת stream ייחודי לאונס
INSERT INTO `reminder_streams` (`stream_kind`, `bonus_type_id`, `enabled`, `period_target`)
VALUES ('ones', NULL, 1, 'current');

SET @ones_stream_id = LAST_INSERT_ID();

-- C.2: העתקת כל הלוח הקיים של אונס
INSERT INTO `reminder_schedule` (`stream_id`, `year`, `month`, `reminder_day`, `note`, `updated_by`, `created_at`, `updated_at`)
SELECT @ones_stream_id, `year`, `month`, `reminder_day`, `note`, `updated_by`, `created_at`, `updated_at`
FROM `ones_reminder_schedule`;

-- C.3: יצירת stream לכל בונוס פעיל שבועי/חודשי
INSERT INTO `reminder_streams` (`stream_kind`, `bonus_type_id`, `enabled`, `period_target`)
SELECT 'bonus', `id`, 1, 'current'
FROM `bonus_types`
WHERE `is_active` = 1 AND `frequency` IN ('weekly','monthly');

-- C.4: יצירת שורת לוח default לחודש הנוכחי לכל בונוס פעיל
--      (יום 25 לחודשי, יום 4=חמישי לשבועי)
INSERT INTO `reminder_schedule` (`stream_id`, `year`, `month`, `reminder_day`, `note`)
SELECT
  st.`id`, YEAR(CURDATE()), MONTH(CURDATE()),
  CASE bt.`frequency` WHEN 'monthly' THEN 25 WHEN 'weekly' THEN 4 END,
  'ערך התחלתי - יצירה אוטומטית מהמיגרציה'
FROM `reminder_streams` st
JOIN `bonus_types` bt ON bt.`id` = st.`bonus_type_id`
WHERE st.`stream_kind` = 'bonus';

-- C.5: אימות לפני COMMIT
-- אם השורות הבאות לא תואמות לציפי — לבצע ROLLBACK
SELECT
  (SELECT COUNT(*) FROM reminder_schedule WHERE stream_id = @ones_stream_id) AS migrated_ones_rows,
  (SELECT COUNT(*) FROM ones_reminder_schedule) AS original_ones_rows,
  (SELECT COUNT(*) FROM reminder_streams WHERE stream_kind = 'bonus') AS bonus_streams_created,
  (SELECT COUNT(*) FROM reminder_schedule rs
     JOIN reminder_streams st ON st.id = rs.stream_id
     WHERE st.stream_kind = 'bonus') AS bonus_schedule_rows_created;

COMMIT;
```

**D. מחיקת הטבלה הישנה (אחרי אימות C.4):**

```sql
DROP TABLE `ones_reminder_schedule`;
```

### אימותים לאחר ההרצה

```sql
-- 1. stream אונס יחיד
SELECT COUNT(*) FROM reminder_streams WHERE stream_kind = 'ones';
-- צפי: 1

-- 2. שורות הלוח של אונס תואמות למקור
SELECT COUNT(*) FROM reminder_schedule rs
JOIN reminder_streams st ON rs.stream_id = st.id
WHERE st.stream_kind = 'ones';
-- צפי: זהה ל-ones_rows_before

-- 3. stream לכל בונוס פעיל שבועי/חודשי
SELECT bt.id, bt.code, bt.frequency, st.id AS stream_id, st.enabled
FROM bonus_types bt
LEFT JOIN reminder_streams st ON st.bonus_type_id = bt.id
WHERE bt.is_active = 1 AND bt.frequency IN ('weekly','monthly')
ORDER BY bt.id;
-- צפי: כל שורה עם stream_id מלא, אין NULL

-- 4. UNIQUE עובד — אי-אפשר ליצור stream כפול
-- INSERT INTO reminder_streams VALUES ... יכשל עם uq_reminder_stream
```

### מה נשמר ומה משתנה

| נתון קיים | מה קורה לו |
|---|---|
| `ones_reminder_schedule` (3 שורות) | מועתק במלואו ל-`reminder_schedule` תחת stream_kind='ones'; הטבלה הישנה נמחקת |
| `bonus_types` | לא משתנה; נוצרים `reminder_streams` חדשים עם FK ל-id |
| `seder_bonus_types` / `bonus_type_options` / `avreich_bonus_reports` | לא נוגעים |
| FK של אונס ל-`users(id) updated_by` | משתמר ב-`reminder_schedule.updated_by` (אותו `ON DELETE SET NULL`) |

**יש להריץ את ה-SQL ב-phpMyAdmin ולאשר 'בוצע' לפני שממשיכים לשלב Server.**

### סטטוס: ⬜ ממתין לביצוע ב-phpMyAdmin

---

## שלב 3 — Server

### Endpoints חדשים / משתנים / נמחקים

| Method | Path | Auth | תיאור |
|--------|------|------|-------|
| `GET` | `/api/reminders/streams` | ✓ | רשימת כל הזרמים עם metadata (kind, bonus snapshot) + `effective_schedule` (השורה הרלוונטית לחודש הנוכחי) |
| `PUT` | `/api/reminders/streams/:id` | ✓ | Body: `{ enabled?, period_target? }` — עדכון הגדרות זרם |
| `GET` | `/api/reminders/streams/:id/schedule` | ✓ | היסטוריית הלוח של זרם (כל השורות, ordered desc) |
| `POST` | `/api/reminders/streams/:id/schedule` | ✓ | Body: `{ year, month, reminder_day, note? }` — יצירת שורת לוח |
| `PUT` | `/api/reminders/streams/:id/schedule/:scheduleId` | ✓ | Body: `{ reminder_day?, note? }` — עדכון שורה (לא ניתן לשנות year+month) |
| `DELETE` | `/api/reminders/streams/:id/schedule/:scheduleId` | ✓ | מחיקת שורה |
| `POST` | `/api/bonus-types` | ✓ | **הרחבה**: כש-`frequency=weekly\|monthly` מקבל גם `reminder_enabled?`, `reminder_day?`, `reminder_period_target?` (defaults: ON, 25/4, current). יצירת bonus + stream + schedule בטרנזקציה. |
| `GET` | `/api/bonus-types/:id` | ✓ | **הרחבה**: מחזיר גם `reminder: { stream_id, enabled, period_target, effective_schedule } \| null` |
| `~~GET~~` `~~POST~~` `~~DELETE~~` | `~~/api/ones-reminder-schedule~~` | — | **נמחקים לחלוטין** |

> מעודכן גם ב-`.cursor/rules/project-overview.mdc` אחרי המימוש.

### קבצים חדשים

- `server/repositories/reminder.repository.js`
- `server/services/reminder.service.js`
- `server/controllers/reminder.controller.js`
- `server/routes/reminder.router.js`

### קבצים שמשתנים

- `server/app.js` — mount של `reminderRouter` תחת `/api/reminders`; הסרת ה-mount של `ones-reminder-schedule`
- `server/services/bonus.service.js` — הרחבת `createBonusType` ליצור stream + schedule בתוך אותה טרנזקציה; הרחבת `getBonusTypeById` להחזיר `reminder`
- `server/controllers/bonus.controller.js` — קבלת השדות החדשים ב-`createBonusType`
- `server/utils/dbError.mapper.js` — מיפויים: `uq_reminder_stream` → `REMINDER_STREAM_EXISTS`, `uq_schedule_period` → `SCHEDULE_PERIOD_EXISTS`

### קבצים שיימחקו

- `server/routes/ones-reminder-schedule.router.js`
- `server/controllers/ones-reminder-schedule.controller.js`
- `server/services/ones-reminder-schedule.service.js`
- `server/repositories/ones-reminder-schedule.repository.js`

### לוגיקה / כללי עסק

- **`effective_schedule`** — שורת הלוח הרלוונטית לחודש הנוכחי לפי `period_target`:
  - `current` → השורה עם הצמד `(year, month)` הקרוב ביותר ≤ עכשיו
  - `previous` → השורה עם הצמד `(year, month)` הקרוב ביותר ≤ חודש קודם
  - אם אין שורה → `null` (UI יציג אזהרה "אין הגדרת לוח")
- **stream של אונס מוגן ממחיקה**: ה-service חוסם DELETE ל-stream עם `stream_kind='ones'`. (רק שורות הלוח שלו ניתנות למחיקה.)
- **stream של בונוס במחיקת bonus_type** (`bonus.service.deleteBonusType`): בגלל ש-FK הוא `ON DELETE RESTRICT` (לא CASCADE — ראו הסבר בשלב 2), ב-hard delete של bonus_type חובה למחוק קודם את ה-stream באותה טרנזקציה. soft delete (`is_active=0`) לא דורש שינוי.
- **בונוס מושבת** (`is_active=0`): ה-stream נשאר ב-DB, אבל ה-`GET /api/reminders/streams` מסנן אותו החוצה.
- **יצירת bonus חדש** (`frequency=weekly\|monthly`):
  1. INSERT ל-`bonus_types` (לוגיקה קיימת)
  2. INSERT ל-`reminder_streams` עם `enabled=true`, `period_target=current`
  3. INSERT ל-`reminder_schedule` עם `year+month` נוכחיים, `reminder_day` מ-payload (default 25 לחודשי, 4 לשבועי)
  4. הכל בתוך אותה טרנזקציה — אם השלב 2/3 נכשל, גם ה-bonus לא נוצר
- **ולידציות**:
  - `year >= 2020`, `month` ∈ 1-12, `note` ≤ 250 תווים
  - `reminder_day`: 1-31 (לכל הזרמים בשלב זה — שבועיים מטופלים ב-Phase 2)
  - `period_target` ∈ `'current' | 'previous'`
- **שגיאות חדשות**:

| Code | Status | מתי |
|---|---|---|
| `REMINDER_STREAM_EXISTS` | 409 | INSERT כפול ל-`reminder_streams` (UNIQUE) |
| `SCHEDULE_PERIOD_EXISTS` | 409 | INSERT שורת לוח עם `(year,month)` שכבר קיים לזרם |
| `REMINDER_STREAM_NOT_FOUND` | 404 | GET/PUT/DELETE ל-stream שלא קיים |
| `REMINDER_SCHEDULE_NOT_FOUND` | 404 | GET/PUT/DELETE לשורה שלא קיימת |
| `ONES_STREAM_DELETE_BLOCKED` | 409 | ניסיון למחוק את ה-stream של אונס |

### סטטוס: ✅ בוצע (24.5.2026)

המימוש הושלם:
- **דומיין `reminder` חדש** — `reminder.repository.js` (כולל `conn` אופציונלי בכל פונקציה ל-cross-domain transactions), `reminder.service.js` (עם helpers DRY: `validateScheduleFields`/`validateStreamFields`/`throwIfInvalid`/`assertStreamExists`/`assertScheduleEntryExists`/`computeEffectivePeriod`/`enrichStreamWithEffective`/`shapeStreamRow`/`shapeScheduleEntry`/`loadEffectiveSchedule`/`getReminderDayDefault`), `reminder.controller.js`, `reminder.router.js` עם 6 endpoints.
- **הרחבת `bonus-types`** — `POST` קולט `reminder_enabled?`/`reminder_day?`/`reminder_period_target?` ויוצר stream + schedule בטרנזקציה אטומית; `GET /:id` מחזיר `reminder | null`; `DELETE` מוחק stream קודם בטרנזקציה משותפת בגלל FK RESTRICT.
- **מיפויי dbError** — `uq_reminder_stream` → `REMINDER_STREAM_EXISTS` (409); `uq_schedule_period` → `SCHEDULE_PERIOD_EXISTS` (409).
- **ניקוי הישן** — נמחקו 4 קבצי `ones-reminder-schedule` בשרת + הסרת ה-mount מ-`app.js`.
- **התאמה ל-FK RESTRICT** — בהתאם להחלטת שלב 2 (`fk_reminder_streams_bonus` הוא RESTRICT בגלל `#1215` של MySQL 8 על base column של GENERATED), `bonus.service.deleteBonusType` מטפל ב-hard delete ע"י מחיקת stream במפורש בטרנזקציה משותפת לפני מחיקת ה-bonus_type.
- **בדיקות** — `server/dev/test-reminders.ps1` עם 24 תרחישים — **24/24 PASS** (list, schedule CRUD, validation, atomic transactions, FK RESTRICT cleanup, soft/hard delete, ones endpoint 404, deactivation filter).

---

## שלב 4 — Client

> **תכנית-אב לשלב 4**: שלב הקליינט גדול ולכן מחולק ל-5 שלבי-משנה עצמאיים עם approval gate בסוף כל אחד מהם. סדר השלבים נבחר כך שכל שלב משאיר את האפליקציה בקומפילציה תקינה, ושלא יישכפל קוד.

### סטטוס שלבי-משנה

| שלב-משנה | תיאור קצר | סטטוס |
|----------|-----------|--------|
| 4.1 | Data Layer — types + API + react-query + cross-domain invalidation | ✅ |
| 4.2 | UI primitives — `Switch` + `Drawer` + החלפת label/קומפוננטת הטאב | ✅ |
| 4.3 | `RemindersTab` + `ReminderCard` — תצוגה ראשית + toggle | ✅ |
| 4.4 | `ScheduleDrawer` + `ScheduleEntryForm` — CRUD מלא ללוח חודשי | ✅ |
| 4.5 | Bonus integration + ניקוי הישן — `AddModal`/`EditModal` + מחיקה | ✅ |

---

### עקרונות reuse (חובה לעבור על checklist לפני כתיבת קוד)

הסוכן חייב לוודא שהוא משתמש בקיים, ולא מעתיק/כותב מחדש:

- **Modal**: השתמש ב-`client/src/components/ui/Modal.tsx` כבסיס לכל מודלים. הוא כבר תומך ב-portal, overlay click, ESC key, header עם X, scrollable body, footer slot.
- **ConfirmDialog**: השתמש ב-`client/src/components/ui/ConfirmDialog.tsx` לכל אישורי מחיקה — **לא** לחזור על דפוס ה-`ConfirmDeleteModal` הפנימי שב-`OnesReminderSchedule.tsx`.
- **FormField + formStyles**: כל שדה טופס עטוף ב-`FormField` (`client/src/components/ui/FormField.tsx`) ו-`className={formInputClass}` מ-`client/src/components/ui/formStyles.ts` — לא לכתוב inline CSS string כפי שב-`OnesReminderSchedule.tsx`.
- **ErrorPanel**: לשגיאות API כלליות (לא field-level) — `variant="compact"` בתוך טפסים, כמו ב-`BonusTypeAddModal.tsx`.
- **SectionHeader**: לכותרות "אונס" / "בונוסים שבועיים" / "בונוסים חודשיים" — `client/src/components/ui/SectionHeader.tsx`.
- **Accordion / AccordionItem**: ל-section ה-reminder ב-`BonusTypeEditModal` (אותו דפוס כמו `options` ו-`sedarim`).
- **formatMonthHeLabel** מ-`client/src/utils/time.ts` → תווית "מאי 2026" — לא לכתוב `MONTH_NAMES` מקומי כפי שב-`OnesReminderSchedule.tsx`.
- **bonusLabels.ts** — `client/src/utils/bonusLabels.ts` — לתוויות עבריות של `scope`/`frequency` (per_avreich/per_seder וכו').
- **react-hook-form**: לפי convention הפרויקט (כתוב ב-`project-overview.mdc`). `useForm` + `register`, `Controller` רק כשאין `ref forwarding`.
- **Mutations pattern**: זהה ל-`client/src/react-query/authorizedPhones/authorizedPhones.mutations.ts` — `useMutation<TResult, ApiError, TVars>` + `onSuccess: invalidateQueries({ queryKey: remindersKeys.all })`. ל-mutations שמשפיעות על schedule ספציפי — להוסיף גם `remindersKeys.schedule(streamId)`.
- **`is_effective` מגיע מהשרת**: אל תחשב client-side איזו שורה אפקטיבית. השרת כבר מסמן את זה ב-`schedule[].is_effective: true` (ראו `reminder.service.listSchedule`) וגם מחזיר `stream.effective_schedule` ישירות. זה שונה מ-`OnesReminderSchedule.tsx` הישן שעשה חישוב client-side.

---

### שלב 4.1 — Data Layer

**מטרה**: לבסס את ה-data layer לפני שנכתב UI כלשהו. בסיום השלב — `useQuery(remindersQueries.list())` בכל קומפוננטה תחזיר נתונים מהשרת בטיפוסים נכונים.

**קבצים חדשים** (4 לוגיים, 6 פיזיים):

- `client/src/types/reminder.type.ts` — types על בסיס הסכמה של `reminder.service.js` (התואם 1:1 לתשובת השרת):
  - `ReminderStreamKind = 'ones' | 'bonus'`
  - `ReminderPeriodTarget = 'current' | 'previous'`
  - `EffectiveSchedule = { id, year, month, reminder_day, note, is_effective: true } | null`
  - `ReminderBonusSnapshot = { id, code, name, frequency: BonusFrequency, scope: BonusScope }` — ייבוא enums מ-`bonus.type.ts`
  - `ReminderStream` — מבוסס על `shapeStreamRow` ב-`server/services/reminder.service.js` (שורות 160–179) + `effective_schedule: EffectiveSchedule`
  - `ReminderScheduleEntry` — מבוסס על `shapeScheduleEntry` (שורות 136–154) + `is_effective: boolean`
  - `ScheduleListResponse = { stream_id: number, schedule: ReminderScheduleEntry[] }` — תואם `reminder.service.listSchedule`
  - `UpdateStreamPayload = { enabled?: boolean, period_target?: ReminderPeriodTarget }`
  - `CreateScheduleEntryPayload = { year: number, month: number, reminder_day: number, note?: string }`
  - `UpdateScheduleEntryPayload = { reminder_day?: number, note?: string }` (השרת חוסם year/month גם אם נשלחים)
- `client/src/api/remindersApi.ts` — 6 פונקציות, אחת לכל endpoint. דפוס זהה ל-`client/src/api/authorizedPhonesApi.ts`:
  - `listStreams(): Promise<ReminderStream[]>`
  - `updateStream(id, payload): Promise<ReminderStream>`
  - `listSchedule(streamId): Promise<ScheduleListResponse>`
  - `createScheduleEntry(streamId, payload): Promise<ReminderScheduleEntry>`
  - `updateScheduleEntry(streamId, scheduleId, payload): Promise<ReminderScheduleEntry>`
  - `deleteScheduleEntry(streamId, scheduleId): Promise<void>`
**סטטוס: ✅ הושלם (24.5.2026)** — 6 קבצים חדשים + 2 עדכונים. `npm run build` עובר נקי. ה-export `./reminders` נוסף ל-`client/src/react-query/index.ts` *לפני* `./ones-reminder-schedule` (שיוסר רק ב-4.5). `useInvalidateBonusTypesAndAttendance` הורחב ב-`bonusTypes.mutations.ts` לבטל גם את `remindersKeys.all` (פגיעה זניחה ב-update/options/sedarim, אך מבטיח עקביות אחרי create/delete של bonus_type שיוצרים/מוחקים stream).

- `client/src/react-query/reminders/` — 4 קבצים:
  - `reminders.keys.ts`:
    ```ts
    export const remindersKeys = {
      all: ['reminders'] as const,
      list: () => [...remindersKeys.all, 'list'] as const,
      schedule: (streamId: number) => [...remindersKeys.all, 'schedule', streamId] as const,
    }
    ```
  - `reminders.queries.ts` — שני `queryOptions()` factories: `list()` ו-`schedule(streamId)`.
  - `reminders.mutations.ts` — 4 mutations:
    - `useUpdateStreamMutation` → invalidate `remindersKeys.all`
    - `useCreateScheduleEntryMutation` → invalidate `remindersKeys.all` + `remindersKeys.schedule(streamId)`
    - `useUpdateScheduleEntryMutation` → invalidate שניהם
    - `useDeleteScheduleEntryMutation` → invalidate שניהם
  - `index.ts` — re-export.
- עדכון `client/src/react-query/index.ts` — re-export של `reminders/`.

**עדכוני cross-domain ל-mutations קיימים**:

- `client/src/react-query/bonusTypes/bonusTypes.mutations.ts` — להוסיף invalidation של `remindersKeys.all` ב-`onSuccess` של:
  - `useCreateBonusTypeMutation` — כי יצירת bonus שבועי/חודשי יוצרת stream בשרת (ראו `bonus.service.createBonusType`)
  - `useDeleteBonusTypeMutation` — כי hard-delete של bonus מוחק stream במפורש (ראו `bonus.service.deleteBonusType` ו-FK RESTRICT)
  - `useUpdateBonusTypeMutation` — לא נחוץ כאן (לא משפיע על stream)

**אישור מהמשתמש לפני המעבר ל-4.2.**

---

### שלב 4.2 — UI primitives (`Switch` + `Drawer`) + החלפת הטאב

**מטרה**: להוסיף את שני ה-UI primitives הגנריים שלא קיימים בפרויקט, ולהחליף את הטאב הישן בקומפוננטה ריקה (placeholder) — כדי שלא יישבר build.

**קבצים חדשים** (2 ב-`client/src/components/ui/`):

- `client/src/components/ui/Switch.tsx` — toggle button מעוצב, 15–20 שורות.
  - Props: `checked: boolean`, `onChange: (next: boolean) => void`, `disabled?: boolean`, `aria-label?: string`.
  - מבוסס על checkbox-style מ-`BonusTypeBasicFields.tsx` שורות 173–180, בעיצוב סוויץ' (track + thumb עם transition).
  - **סיבת ההוספה**: חוזר ב-3+ כרטיסים + ב-`BonusTypeReminderSection`. כתיבה inline בכל מקום = duplication.
- `client/src/components/ui/Drawer.tsx` — drawer גנרי, מבוסס על המבנה של `Modal.tsx`:
  - Props: `isOpen`, `onClose`, `title`, `children`, `footer?`. width default `w-[420px]`.
  - אותה לוגיקת `useEffect` ל-ESC, `createPortal`, `aria-modal` כמו `Modal`.
  - HE difference: container `fixed inset-y-0 left-0` (RTL → drawer מימין). animation `transform` עם `transition-transform`.
  - אין צורך ב-`focus-trap-react` — `autoFocus` על כפתור ה-X מספיק (זה הדפוס הקיים ב-`Modal`).

**עדכון** (1):

- `client/src/pages/ManagementPage.tsx`:
  - שינוי label של הטאב `'reminder'` מ-"לוח זמני הזכרה" ל-"תזכורות".
  - החלפת `<OnesReminderSchedule />` ב-`<RemindersTab />` (placeholder ריק או shell עם הודעה "טוען..." — ייבנה במלואו ב-4.3).
  - **לא לגעת בלוגיקת ה-modals ברמת ה-page** — `RemindersTab` יהיה self-contained כמו `BonusTypesList`.

**מצב סוף השלב**: האפליקציה compilable, הטאב נראה ריק. זה מקובל כי 4.3 מגיע מיד אחרי.

**סטטוס: ✅ הושלם (24.5.2026)** — 3 קבצים חדשים + עדכון אחד. `npm run build` עובר נקי. ה-`Switch` משתמש בעיצוב iOS קלאסי עם track 36x20px ו-thumb 16px לבן, מותאם RTL (anchor ל-`right-0.5` + `-translate-x-[16px]` כשמופעל). ה-`Drawer` נפתח מימין (`right-0` + `translate-x-full→translate-x-0` עם `transition-transform duration-300`), תומך באנימציית כניסה ויציאה חלקה (overlay opacity + drawer transform כל הזמן ב-DOM כדי שתנועה תעבוד גם בסגירה). `RemindersTab.tsx` הוא placeholder פשוט עם הודעת "הטאב בבנייה...". `ManagementPage.tsx` עודכן: label `'תזכורות'` ו-`<RemindersTab />` במקום `<OnesReminderSchedule />` (הקובץ הישן נשאר ב-codebase עד 4.5).

**אישור מהמשתמש לפני המעבר ל-4.3.**

---

### שלב 4.3 — `RemindersTab` + `ReminderCard`

**מטרה**: התצוגה הראשית של 3 הסקציות עם כרטיסים פעילים. בסיום — אפשר להפעיל/לכבות זרם, ולראות את ה-effective schedule שלו.

**קבצים חדשים** (2 ב-`client/src/components/reminders/`):

- `client/src/components/reminders/RemindersTab.tsx` — orchestrator (לא תופס mutation):
  - `useQuery(remindersQueries.list())`
  - חלוקה ל-3 קבוצות:
    - אונס: `stream_kind === 'ones'` (תמיד אחד)
    - שבועיים: `stream_kind === 'bonus' && bonus.frequency === 'weekly'`
    - חודשיים: `stream_kind === 'bonus' && bonus.frequency === 'monthly'`
  - 3 sections עם `SectionHeader` ו-`<ReminderCard>` per stream.
  - state יחיד: `openDrawerStreamId: number | null` (לפתיחת ה-Drawer ב-4.4 — בשלב 4.3 רק הכפתור קיים, פתיחה אמיתית מגיעה ב-4.4).
  - **לא** מטפל ב-deleteSchedule — זה ב-`ScheduleDrawer`.
- `client/src/components/reminders/ReminderCard.tsx` — כרטיס יחיד:
  - Props: `stream: ReminderStream`, `onOpenDrawer: () => void`.
  - תצוגה:
    - כותרת: `bonus.name` או "אונס".
    - תג scope (per_avreich/per_seder) — **רק לבונוסים**. תרגום דרך `bonusLabels.ts`.
    - `Switch` ל-`enabled`.
    - שורת summary: "כל יום {reminder_day} לחודש · על החודש {הנוכחי/הקודם}". fallback "אין הגדרת לוח לחודש הנוכחי" אם `effective_schedule === null`.
    - תווית "אפקטיבי מ: {month-label}" עם `formatMonthHeLabel` מ-`time.ts` (בנייה: `${year}-${String(month).padStart(2,'0')}-01`).
    - כפתור "ערוך לוח →" (קורא ל-`onOpenDrawer`).
  - mutation מקומי: `useUpdateStreamMutation` ל-toggle של `enabled`. גם invalidation אוטומטי מטעם ה-mutation.
  - דהיה: `className="opacity-60"` כל הכרטיס כאשר `!stream.enabled`.

**ללא** קומפוננטות עזר נוספות. `Switch` נלקח מ-4.2, `SectionHeader` קיים, `formatMonthHeLabel` קיים.

**סטטוס: ✅ הושלם (24.5.2026)** — 3 קבצים חדשים. `npm run build` עובר נקי. נוסף `utils/reminderLabels.ts` עם `periodTargetLabel`/`streamKindLabel` בדפוס זהה ל-`bonusLabels.ts` (ישמש גם ב-4.4 וב-4.5). `RemindersTab.tsx` שוכתב מ-placeholder ל-orchestrator עם 3 sections (אונס/שבועי/חודשי) ע"י helper `groupStreams` ו-sub-component פנימי `ReminderSection`, מציג סקציה גם כשהיא ריקה עם הודעה דהוית בתוך box dashed (לפי החלטה empty_section=show_empty). הכפתור "ערוך לוח" ב-`ReminderCard` כבר קורא ל-`onOpenDrawer` (לפי החלטה button_confirm=yes — חיבור ל-Drawer ב-4.4). `ReminderCard.tsx` עם כותרת (`bonus.name` או "אונס"), תג scope בצבע `primary-soft` רק לבונוסים, `Switch` עם `useUpdateStreamMutation` (`disabled={isPending}` למניעת double-click), שורת summary "כל יום X לחודש · על החודש הנוכחי/הקודם" + "אפקטיבי מ: {month}" עם `formatMonthHeLabel`, fallback בצבע danger כש-`effective_schedule===null`, ודהיה `opacity-60` כל הכרטיס כשכבוי.

**תיקוני post-review (24.5.2026)** — ראה "Backlog / נושאים פתוחים" וביומן השינויים `4.3 (fix)`. תיקונים שבוצעו: הסתרת summary לבונוס שבועי (Phase 2 limitation), banner inline לשגיאת toggle, הסרת state ללא קורא, ו-`console.warn` defensive ב-`groupStreams`.

**אישור מהמשתמש לפני המעבר ל-4.4.**

---

### שלב 4.4 — `ScheduleDrawer` + `ScheduleEntryForm`

**מטרה**: CRUD מלא לשורות לוח של זרם — דרך ה-Drawer. בסיום — הפיצ'ר העיקרי שלם (`/api/reminders/streams` + `/schedule` עובד end-to-end).

**קבצים חדשים** (2 ב-`client/src/components/reminders/`):

- `client/src/components/reminders/ScheduleDrawer.tsx` — משתמש ב-`Drawer` מ-4.2:
  - Props: `streamId: number`, `streamTitle: string`, `isOpen: boolean`, `onClose: () => void`.
  - `useQuery(remindersQueries.schedule(streamId))`.
  - local state: `editingEntry: ReminderScheduleEntry | 'new' | null`, `deleteTargetId: number | null`.
  - תצוגה:
    - כפתור "+ הוסף הגדרה לחודש" → `setEditingEntry('new')`.
    - רשימה ממוינת (השרת כבר מחזיר DESC), עם השורה שבה `is_effective === true` מודגשת בתג ירוק "אפקטיבי".
    - בכל שורה: כפתור עריכה (`setEditingEntry(entry)`) + כפתור מחיקה (`setDeleteTargetId(entry.id)`).
  - `ConfirmDialog` (מ-`components/ui/`) למחיקה — עם message מותנה:
    - אם השורה היחידה: "לאחר המחיקה לא יישאר לוח לזרם זה — התזכורת לא תופעל".
    - אם אפקטיבית אבל יש קודמות: "ההגדרה הקודמת תחול".
    - אחרת: "האם למחוק הגדרת הזכרה זו?".
  - שילוב עם `ScheduleEntryForm` כאשר `editingEntry !== null` (מודל nested או section פתוח בתוך ה-Drawer — לבחור בהתאם לתחושת ה-UX).
- `client/src/components/reminders/ScheduleEntryForm.tsx` — RHF form יחיד ל-add+edit:
  - Props: `mode: 'create' | 'edit'`, `streamId: number`, `initial?: ReminderScheduleEntry`, `onSuccess: () => void`.
  - שדות:
    - `year` — input number, min 2020 max 2100, **disabled במצב edit** (השרת חוסם שינוי, ראו `reminder.service.updateScheduleEntry`).
    - `month` — input number 1–12, **disabled במצב edit**.
    - `reminder_day` — input number 1–31. ב-edit: editable.
    - `note` — text optional, 250 chars max.
  - hint ליום 29–31: טקסט מתחת לשדה אם `watch('reminder_day') >= 29` — "אם החודש קצר יותר (28/29/30 ימים), התזכורת תופעל ביום האחרון של החודש".
  - שגיאות שדה: `ApiError.fields` → `setError` (אותו דפוס כמו ב-`BonusTypeAddModal.tsx` שורות 102–108).
  - שגיאות כלליות: `ErrorPanel variant="compact"`.
  - שימוש ב-`FormField` + `formInputClass` — לא לכתוב inline class. שורות 102–158 ב-`OnesReminderSchedule.tsx` יכולות לשמש בסיס להעתקה ולעיבוד.
  - mutations: `useCreateScheduleEntryMutation` ו-`useUpdateScheduleEntryMutation` מ-4.1.

**סטטוס: ✅ הושלם (24.5.2026)** — 2 קבצים חדשים + עדכון `RemindersTab`. `npm run build` ו-`npm run lint` עוברים נקי.
- **`ScheduleDrawer.tsx`** — orchestrator עם 2 modes (view ↔ edit) באותו body של ה-Drawer. אזור עליון קבוע במצב view: `Switch` ל-`enabled` + segmented buttons ל-`period_target` (`current`/`previous`) — שניהם קשורים ל-`useUpdateStreamMutation`. הוחלט שהאזור העליון מוסתר במצב עריכה כדי לרכז את המיקוד. רשימת history עם `is_effective` מסומן בתג ירוק. 3 הודעות מותנות ל-`ConfirmDialog` (שורה יחידה / אפקטיבית עם previous / אחר). `ConfirmDialog` ניתן ב-portal נפרד מ-`Drawer`, ויושב בז-index 50 — בגלל סדר ה-DOM הוא יופיע מעל ה-Drawer. `useEffect` המאזין ל-`isOpen=false` מאפס `editingEntry`/`deleteTargetId`/mutation errors כדי שפתיחה הבאה תהיה נקייה.
- **`ScheduleEntryForm.tsx`** — RHF עם 4 שדות (year/month/reminder_day/note), `year`+`month` ב-`grid-cols-2` לחסכון במקום, disabled ב-edit mode (השרת חוסם שינוי). hint ל-`reminder_day >= 29`. `ApiError.fields` → `setError` (דפוס מ-`BonusTypeAddModal.tsx`). שגיאה כללית → `ErrorPanel variant="compact"`. הטופס self-contained עם כפתורי "ביטול"/"שמור" שלו (לא דרך `Drawer.footer` כדי לשמור encapsulation). default חכם ל-create: החודש שאחרי האחרון הקיים — מקטין דרמטית שגיאות `SCHEDULE_PERIOD_EXISTS`.
- **`RemindersTab.tsx`** — 2 states נפרדים: `openStreamId` (null = drawer closed) + `lastStreamId` (id האחרון, לא מתאפס בסגירה — שומר על streamId יציב במהלך אנימציית-יציאה של 300ms). `useCallback` ל-handlers למניעת re-render מיותר. Drawer מרונדר conditionally `{lastStreamId !== null && ...}` כדי שלא יווצר לפני הלחיצה הראשונה. אנימציית כניסה ראשונה לא חלקה (compromise מקובל) — כל פתיחה לאחר מכן וכל סגירה אנימטיביות.

**אישור מהמשתמש לפני המעבר ל-4.5.**

---

### שלב 4.5 — Bonus integration + ניקוי הישן

**מטרה**: לסגור את הלולאה — יצירת bonus שבועי/חודשי מ-AddModal צריכה להעביר את שדות ה-reminder, ה-EditModal צריך להציג summary, וכל הקוד הישן צריך להימחק.

**עדכוני types** (1):

- `client/src/types/bonusType.type.ts`:
  - הוספה ל-`CreateBonusTypePayload`: `reminder_enabled?: boolean`, `reminder_day?: number`, `reminder_period_target?: ReminderPeriodTarget` (ייבוא מ-`reminder.type.ts`).
  - הוספה ל-`BonusType`: `reminder?: { stream_id: number, enabled: boolean, period_target: ReminderPeriodTarget, effective_schedule: EffectiveSchedule } | null` — JSDoc: "מגיע רק מ-`GET /:id`. null עבור daily/one_time."
  - הוספה ל-`BonusTypeFormValues`: `reminder_enabled: boolean`, `reminder_day: number`, `reminder_period_target: ReminderPeriodTarget`.

**קומפוננטה חדשה** (1):

- `client/src/components/bonus-types/BonusTypeReminderSection.tsx` — נכנס ל-`BonusTypeAddModal` כש-`watch('frequency')` הוא `weekly` או `monthly`:
  - Props: `register`, `watch`, `setValue`, `frequency` (כמו `BonusTypeBasicFields`).
  - שדות:
    - `Switch` עם `setValue('reminder_enabled', ...)` (default ON).
    - segmented buttons (כמו `OnesTypeToggle` ב-`attendance/ones-modal/`) ל-`reminder_period_target` (current/previous).
    - `FormField` ליום בחודש — input number עם default 25 (monthly) / 4 (weekly), עם hint ל-29–31.
  - הקלטים פעילים רק אם `reminder_enabled === true`.

**עדכוני קומפוננטות קיימות** (2):

- `client/src/components/bonus-types/BonusTypeAddModal.tsx`:
  - `buildDefaults()`: להוסיף `reminder_enabled: true, reminder_day: 25, reminder_period_target: 'current'`.
  - `formValuesToCreatePayload()`: אם `frequency` שבועי/חודשי — להוסיף את 3 השדות לפיילוד. אחרת — undefined.
  - JSX: לאחר section "שיוך לסדרים", להוסיף section "תזכורות" עם תנאי `valueOf frequency in ['weekly','monthly']` שמרנדר `<BonusTypeReminderSection>`.
- `client/src/components/bonus-types/BonusTypeEditModal.tsx`:
  - הוספת `<AccordionItem title="תזכורת">` חדש כש-`detail.reminder !== null`:
    - תצוגת summary read-only: "כל יום {X} לחודש · על החודש {Y}" + "אפקטיבי מ: {month-label}".
    - הודעה: "לעריכת התזכורת — מעבר לטאב 'תזכורות'".
    - לינק (כפתור או anchor) שמנווט ל-`/management` (אם יש tab routing → `?tab=reminder`, אחרת רק טקסט הוראה).

**מחיקות** (5 — רק אחרי שכל הקליינט עובד ו-RemindersTab מציג נתונים):

- `client/src/components/management/OnesReminderSchedule.tsx`
- `client/src/api/onesReminderScheduleApi.ts`
- `client/src/types/onesReminderSchedule.type.ts`
- `client/src/react-query/ones-reminder-schedule/` — כל התיקייה (`keys.ts`, `queries.ts`, `mutations.ts`, `index.ts`)
- הסרת ה-re-export של `ones-reminder-schedule` מ-`client/src/react-query/index.ts` (אם קיים).

**סטטוס: ✅ הושלם (24.5.2026)** — שלב 4.5 הושלם ובכך שלב 4 כולו. הוחלט במכוון להציג את סקציית התזכורות ב-`BonusTypeAddModal` רק עבור `frequency==='monthly'` (לבונוס שבועי השרת ייצור stream אוטומטית עם defaults; UI ייעודי לימי-שבוע ייווסף ב-Phase 2 לפי Backlog #1). 1 קובץ חדש (`BonusTypeReminderSection.tsx`), 5 קבצים עודכנו (`bonusType.type.ts`, `BonusTypeAddModal.tsx`, `BonusTypeEditModal.tsx`, `BonusTypesList.tsx`, `ManagementPage.tsx`), 8 קבצים נמחקו (4 קבצי domain `ones-reminder-schedule` + 4 ב-`react-query/ones-reminder-schedule/` + הסרת ה-re-export ב-`react-query/index.ts`). `Tabs` עבר ל-controlled mode ב-`ManagementPage` עם `useState('phones')` ו-`onTabChange={setActiveTab}`; ה-prop `onSwitchToRemindersTab` מועבר מ-`ManagementPage` דרך `BonusTypesList` ל-`BonusTypeEditModal` ולחיצה עליו סוגרת את ה-Modal וקופצת לטאב `'reminder'`. `BonusTypeEditModal` מציג `AccordionItem "תזכורת"` כש-`data.reminder !== null` — summary read-only עם `periodTargetLabel` ו-`formatMonthHeLabel`, כולל fallback "תזכורת מוגדרת ללא לוח לחודש הנוכחי" כש-`effective_schedule===null`. `bonusTypeToFormValues` כולל ערכי-מילוי ל-`reminder_enabled`/`reminder_day`/`reminder_period_target` כדי שה-RHF form יהיה תקני (העריכה עצמה נעשית ב-RemindersTab). `npm run build` עובר נקי (2031 modules), `npm run lint` נקי (7 warnings pre-existing).

**אישור מהמשתמש לפני סיום שלב 4.**

---

### Cheatsheet — מה כן ליצור (סך הכל 13 קבצים חדשים)

| # | קובץ | שלב | סיבה |
|---|------|-----|------|
| 1 | `components/ui/Switch.tsx` | 4.2 | חוזר ב-3+ כרטיסים — קומפוננטה גנרית |
| 2 | `components/ui/Drawer.tsx` | 4.2 | קומפוננטה גנרית, חסרה בפרויקט |
| 3 | `types/reminder.type.ts` | 4.1 | טיפוסים תואמי שרת |
| 4 | `api/remindersApi.ts` | 4.1 | 6 פונקציות endpoint |
| 5 | `react-query/reminders/reminders.keys.ts` | 4.1 | keys hierarchy |
| 6 | `react-query/reminders/reminders.queries.ts` | 4.1 | queryOptions factories |
| 7 | `react-query/reminders/reminders.mutations.ts` | 4.1 | 4 mutations |
| 8 | `react-query/reminders/index.ts` | 4.1 | re-export |
| 9 | `components/reminders/RemindersTab.tsx` | 4.3 | orchestrator |
| 10 | `components/reminders/ReminderCard.tsx` | 4.3 | כרטיס פר-זרם |
| 11 | `components/reminders/ScheduleDrawer.tsx` | 4.4 | Drawer של לוח |
| 12 | `components/reminders/ScheduleEntryForm.tsx` | 4.4 | RHF add/edit |
| 13 | `components/bonus-types/BonusTypeReminderSection.tsx` | 4.5 | section ב-AddModal |

### Cheatsheet — מה לא ליצור (השתמש בקיים)

| צורך | פתרון קיים |
|---|---|
| מודל בסיסי | `client/src/components/ui/Modal.tsx` |
| אישור מחיקה | `client/src/components/ui/ConfirmDialog.tsx` |
| שדה עם label + שגיאה | `client/src/components/ui/FormField.tsx` |
| Class לקלט טופס | `formInputClass` מ-`client/src/components/ui/formStyles.ts` |
| שגיאת API כללית | `client/src/components/ui/ErrorPanel.tsx` (`variant="compact"`) |
| כותרת לקטגוריה | `client/src/components/ui/SectionHeader.tsx` |
| תווית חודש בעברית | `formatMonthHeLabel(YYYY-MM-DD)` מ-`client/src/utils/time.ts` |
| תוויות bonus enums | `client/src/utils/bonusLabels.ts` (scope, frequency) |
| פריסת Tabs | `client/src/components/ui/Tabs.tsx` (כבר בשימוש ב-`ManagementPage`) |
| Accordion ל-EditModal | `client/src/components/ui/Accordion.tsx` |
| חישוב "effective" | **מגיע מהשרת** — `schedule[].is_effective` ו-`stream.effective_schedule` |
| State לכמה modals | `useModalState` מ-`client/src/hooks/useModalState.ts` (אופציונלי) |
| ApiError + setError | `ApiError.fields` → `setError` (דפוס מ-`BonusTypeAddModal.tsx` שורות 102–108) |

### קבצים שיימחקו בסוף שלב 4.5

- `client/src/components/management/OnesReminderSchedule.tsx`
- `client/src/api/onesReminderScheduleApi.ts`
- `client/src/types/onesReminderSchedule.type.ts`
- `client/src/react-query/ones-reminder-schedule/` — כל התיקייה

### סטטוס כולל לשלב 4: ✅ הושלם (24.5.2026)

---

## שלב 5 — UX/UI

### תיאור הממשק

```
┌─── [ תזכורות ] ────────────────────────────────────────────┐
│ כאן מגדירים מתי המערכת הטלפונית תזכיר על דיווחים.          │
│                                                              │
│ ── אונס ───────────────────────────────────────────────     │
│ ┌─────────────────────────────────────────────────────┐    │
│ │ אונס                              ●━━○  פעילה       │    │
│ │ כל יום 25 לחודש · על החודש הקודם                    │    │
│ │ אפקטיבי מ: יוני 2026                                  │    │
│ │                                  ערוך לוח →           │    │
│ └─────────────────────────────────────────────────────┘    │
│                                                              │
│ ── בונוסים שבועיים ────────────────────────────────────     │
│ ┌─────────────────────────────────────────────────────┐    │
│ │ סיכום שבועי   [פר אברך]           ●━━○ פעילה        │    │
│ │ כל יום חמישי · על השבוע הנוכחי                       │    │
│ │ אפקטיבי מ: מאי 2026                                   │    │
│ │                                  ערוך לוח →           │    │
│ └─────────────────────────────────────────────────────┘    │
│                                                              │
│ ── בונוסים חודשיים ────────────────────────────────────     │
│ [כרטיסים נוספים בהתאם לבונוסים בקטלוג]                     │
└─────────────────────────────────────────────────────────────┘
```

### Drawer לעריכת לוח של זרם

```
[X]  ערוך לוח — אונס                                          │
─────────────────────────────────────────────────────────────  │
  מתג "תזכורת פעילה"  ●━━○                                    │
  תקופה: ( ) החודש הנוכחי   (●) החודש הקודם                   │
─────────────────────────────────────────────────────────────  │
  [ + הוסף הגדרה לחודש ]                                       │
                                                                │
  היסטוריית הלוח                                                │
  ┌──────────────────────────────────────┐                     │
  │ ► יוני 2026 · יום 25  [אפקטיבי]      │  [ערוך] [מחק]      │
  │   מאי 2026  · יום 28  "דוגמא"        │  [ערוך] [מחק]      │
  │   ינואר 2026 · יום 25 "ערך התחלתי"  │  [ערוך] [מחק]      │
  └──────────────────────────────────────┘                     │
```

### Edge cases ומצבי שגיאה

| מצב | התנהגות |
|------|----------|
| מתג כבוי + יש לוח | הכרטיס דהוי (60% opacity), הטקסט נשאר קריא |
| מתג דלוק + אין לוח (`effective_schedule=null`) | אזהרה inline "אין הגדרת לוח" + כפתור CTA "הוסף הגדרה" |
| מחיקת שורה אפקטיבית | `ConfirmDialog` "ההגדרה הקודמת תחול: יום X (חודש Y)" |
| מחיקת השורה היחידה | `ConfirmDialog` "לאחר המחיקה לא יישאר לוח לזרם זה — התזכורת לא תופעל" |
| input `reminder_day=31` בחודשי | hint inline "אם החודש קצר יותר (28/29/30 ימים), התזכורת תופעל ביום האחרון של החודש" |
| `year+month` קיים בשרת | שגיאה inline על השדה: "כבר קיימת הגדרה לחודש זה" |
| בונוס מושבת בקטלוג (`is_active=0`) | לא מופיע ברשימת הזרמים |
| אונס — כפתור מחיקה ל-stream | לא מוצג (רק לשורות הלוח) |
| בונוס פעיל אך stream חסר (לא אמור לקרות) | hint למפתח: ב-console.warn + הכרטיס לא מוצג |

### סטטוס: ✅ הושלם (26.5.2026) — ראו שלב 5 למטה.

---

## שלב 5 — סיכום ביצוע (26.5.2026)

**מטרה**: סגירת הפיצ'ר — תיקון באג TZ ב-`computeEffectivePeriod`, הוספת תמיכה מלאה ב-frequency-aware ל-weekly (`reminder_day` כיום-בשבוע 0-6), עדכון תיעוד.

### הקשר — איך עובדת תזכורת שבועית מול חודשית

- **DB (לא משתנה)**: `reminder_day` ב-`reminder_schedule` הוא tinyint פולימורפי — `monthly`/`ones` → יום-בחודש 1-31; `weekly` → יום-בשבוע 0-6 (קונבנציית JS: ראשון=0, שבת=6).
- **למה ל-weekly יש `(year, month)`?** ה-schedule שומר את ה**הגדרה לאורך זמן**, לא את הירי. לדוגמה: שורה `(2026, 6, 4)` = "החל מיוני 2026, מתזכרים כל יום חמישי"; שורה `(2026, 8, 3)` = "החל מאוגוסט 2026, מתזכרים כל יום רביעי". ה-stream פועל בכל שבוע — אבל ה-day-of-week ניתן לשינוי בגרעיניות חודשית.
- **Server**: `computeEffectivePeriod(period_target)` + `loadEffectiveSchedule` עובדים אותו דבר ל-weekly ו-monthly — ההבדל הוא רק בפירוש של `reminder_day` ובלייבלים ב-UI.
- **חוזה למערכת הטלפונית**: ראו [docs/PRODUCT.md](../PRODUCT.md) — סעיף "תזכורות — חוזה נתונים למערכת הטלפונית" עם דוגמת SQL.

### תיקונים שבוצעו

**תיקון 1 — TZ bug ב-`computeEffectivePeriod`**:
- בעיה: `computeEffectivePeriod` ו-`createDefaultStreamForBonus` השתמשו ב-`new Date()` (UTC ב-process שרץ ב-UTC). בין 21:00-23:59 UTC = 00:00-02:59 IL התקבל חודש שגוי.
- פתרון: helper חדש `currentYearMonthInIsrael()` ב-[server/utils/time.js](../../server/utils/time.js) — מבוסס על `todayInIsrael()` הקיים. החלפת השימוש ב-2 המקומות.

**תיקון 2 — frequency-aware ל-weekly**:
- שרת ([server/services/reminder.service.js](../../server/services/reminder.service.js)): `validateScheduleFields(payload, { partial, frequency })` — מקבל פרמטר `frequency` ומאמת `0-6` ל-weekly, `1-31` ל-monthly/ones. `createScheduleEntry`/`updateScheduleEntry` מעבירים `stream.bonus_frequency` (שכבר נטען ב-`assertStreamExists`). `createDefaultStreamForBonus` — ולידציה פנימית מותאמת ל-frequency. ones streams (`bonus_frequency=NULL`) → 1-31.
- קליינט — helpers חדשים ב-[client/src/utils/reminderLabels.ts](../../client/src/utils/reminderLabels.ts):
  - `dayOfWeekLabel(0..6)` — "ראשון" עד "שבת".
  - `periodTargetLabelByFrequency(target, frequency)` — "החודש הנוכחי" / "השבוע הנוכחי" / וכו'.
  - `buildReminderSummary(reminderDay, frequency, periodTarget)` — מקור יחיד לטקסט הסיכום, משמש את `ReminderCard` ו-`BonusTypeEditModal` (DRY — אין יותר duplication של הטקסט).
- 7 קבצי קליינט עודכנו:
  - `ReminderCard.tsx` — הסרת `isWeekly` band-aid; שימוש ב-`buildReminderSummary`.
  - `ScheduleEntryForm.tsx` — prop `frequency`; כש-weekly מציג 7 segmented buttons (ראשון..שבת) במקום input מספרי + default 4 + ללא hint 29-31.
  - `ScheduleDrawer.tsx` — מעביר `frequency` ל-`ScheduleEntryForm`; היסטוריית הלוח מציגה "ראשון"/"חמישי" וכו' לבונוס שבועי; `PERIOD_OPTIONS` דינמיים דרך `getPeriodOptions(frequency)` — "השבוע" vs "החודש".
  - `BonusTypeReminderSection.tsx` — prop `frequency`; segmented buttons + default 4 ל-weekly; PERIOD_OPTIONS דינמיים.
  - `BonusTypeAddModal.tsx` — מציג סקציית תזכורות גם ל-weekly (לא רק monthly); `formValuesToCreatePayload` שולח את שדות ה-reminder גם ל-weekly; `useEffect` שמאפס `reminder_day` ל-default המתאים (4/25) בכל שינוי `frequency` (מונע שליחת 25 ל-weekly).
  - `BonusTypeEditModal.tsx` — `ReminderSummaryPanel` משתמש ב-`buildReminderSummary` במקום הטקסט הקבוע "כל יום X לחודש" שהיה שגוי לבונוסים שבועיים.

**תיקון 3 — תיעוד**:
- [docs/PRODUCT.md](../PRODUCT.md) — עדכון שורת `/management` עם הטאב "תזכורות"; סעיף חדש "תזכורות — חוזה נתונים למערכת הטלפונית" עם זיהוי, מבני הטבלאות, סמנטיקת `reminder_day` הפולימורפית, חישוב `effective_schedule`, דוגמת SQL לחיוג טלפוני, וסעיף cross-reference; שורת changelog חדשה.
- מסמך זה — סטטוס שלב 5 ✅, Backlog #1 ✅ סגור, Backlog #7 חדש (frequency-change edge case), עדכון קריטריוני קבלה.

### סטטוס: ✅ הושלם (26.5.2026)

---

## שלב 6 — Refactor: `period_target` פר-row + `effective_from` (weekly≠monthly)

> **Master Plan** — 26.5.2026. מסמך הקשר מלא: `.cursor/plans/reminders_refactor_context_997bf7ca.plan.md`. כל ההחלטות נסגרו ב-§7 ו-§10 של אותו מסמך.

### מטרה

שיפור מודל הנתונים וה-UI לאחר סגירת הפיצ'ר המקורי (שלבים 0–5). שתי דרישות עסקיות:

1. **`period_target` פר-הגדרה** — כל שורת לוח (אונס / חודשי / שבועי) מגדירה בנפרד "על התקופה הנוכחית" או "על הקודמת", במקום ערך גלובלי על הזרם.
2. **בונוס שבועי לפי שבועות** — מעבר מ-`(year, month)` ל-`effective_from DATE` עם סמנטיקה שבועית; אין יותר "מאי 2026 · חמישי" ב-UI.

**Out of scope לשלב 6:** מנוע הירי הטלפוני; endpoints חדשים (6 ה-endpoints הקיימים נשארים — רק shape משתנה).

### מודל מנטלי (תזכורות תגובתיות)

- המערכת **לא מחייגת** — האברך מתקשר (IVR) והמערכת מצרפת הזכרות לתשובה.
- ה-DB = **policy lookup** בכל שיחה; אין event log של "ירי תזכורת".
- **`reminder_day`** = נקודת **התחלה** של חלון (`<=`), לא יום-בודד.
- **שורת schedule = כלל מלא**: `effective_from` (מתי) + `reminder_day` + `period_target` + `note`.
- **עריכה**: `reminder_day`, `period_target`, `note` — ניתנים לעריכה; `effective_from` — חסום (זהות השורה; תיקון = מחיקה+יצירה).

### In Scope / Out of Scope (שלב 6)

**בפנים:**
- ALTER `reminder_schedule`: `effective_from`, `period_target` על row; DROP `year`, `month`; DROP `period_target` מ-`reminder_streams`.
- מיגרציית נתונים קיימים (4 שורות schedule) + UNIQUE `(stream_id, effective_from)`.
- שרת: הסרת `computeEffectivePeriod`; `loadEffectiveSchedule` = `effective_from <= today ORDER BY DESC LIMIT 1`; snap rules; `resetStreamForBonus` ב-frequency change.
- קליינט: הסרת סקציית `period_target` מ-`ScheduleDrawer`; `period_target` ב-`ScheduleEntryForm`; date picker ל-weekly; helpers `formatEffectiveFromLabel` / `formatWeekPreview`.
- סגירת Backlog **#3** (CTA "הוסף הגדרה") ו-**#7** (איפוס stream ב-frequency change).
- עדכון `test-reminders.ps1`, `kolel.sql`, `kolel-xampp.sql`, `docs/PRODUCT.md`, rules.

**בחוץ:**
- Backlog #2 (`--color-warning-*` tokens) — UX polish נפרד.
- שינוי endpoints או מנוע טלפוני.

---

### שלב 6.1 — DB

#### שינויים (SQL להריץ ב-phpMyAdmin)

```sql
START TRANSACTION;

-- A. הוספת עמודות חדשות
ALTER TABLE reminder_schedule
  ADD COLUMN effective_from DATE NULL AFTER stream_id,
  ADD COLUMN period_target enum('current','previous') NOT NULL DEFAULT 'current' AFTER reminder_day;

-- B. מיגרציית period_target מ-stream לכל row
UPDATE reminder_schedule rs
  JOIN reminder_streams st ON rs.stream_id = st.id
  SET rs.period_target = st.period_target;

-- C. מיגרציית year+month → effective_from
--    monthly/ones → YYYY-MM-01
--    weekly       → ראשון של השבוע שמכיל את YYYY-MM-01
UPDATE reminder_schedule rs
  JOIN reminder_streams st ON rs.stream_id = st.id
  LEFT JOIN bonus_types bt ON bt.id = st.bonus_type_id
  SET rs.effective_from = CASE
    WHEN bt.frequency = 'weekly' THEN
      DATE_SUB(
        STR_TO_DATE(CONCAT(rs.year, '-', rs.month, '-01'), '%Y-%m-%d'),
        INTERVAL DAYOFWEEK(STR_TO_DATE(CONCAT(rs.year, '-', rs.month, '-01'), '%Y-%m-%d')) - 1 DAY
      )
    ELSE STR_TO_DATE(CONCAT(rs.year, '-', rs.month, '-01'), '%Y-%m-%d')
  END;

ALTER TABLE reminder_schedule MODIFY effective_from DATE NOT NULL;

-- D. החלפת UNIQUE — חדש קודם, ישן אחר כך (אחרת #1553: ה-FK fk_reminder_schedule_stream משתמש ב-uq_schedule_period כ-backing index)
ALTER TABLE reminder_schedule ADD UNIQUE KEY uq_schedule_effective (stream_id, effective_from);
ALTER TABLE reminder_schedule DROP INDEX uq_schedule_period;

-- E. ניקוי
ALTER TABLE reminder_schedule DROP COLUMN year, DROP COLUMN month;
ALTER TABLE reminder_streams DROP COLUMN period_target;

-- F. אימות לפני COMMIT (ויזואלי — לא רק COUNT)
SELECT id, stream_id, effective_from, reminder_day, period_target FROM reminder_schedule;
SELECT
  (SELECT COUNT(*) FROM reminder_schedule WHERE effective_from IS NOT NULL) AS migrated_rows,
  (SELECT COUNT(*) FROM reminder_schedule) AS total_rows;

COMMIT;
```

#### עיקרון `effective_from` (snap בשרת)

| frequency | משמעות | snap |
|---|---|---|
| `monthly` / ones | יום 1 של החודש שממנו הכלל תקף | תמיד `YYYY-MM-01` |
| `weekly` | תחילת השבוע (ראשון) | snap ל-ראשון של אותו שבוע |

> **הערת מיגרציה**: weekly rows קיימים עשויים לקבל `effective_from` בחודש קודם (שבוע שחוצה גבול) — לא breaking, אך התאריך-לוגי שהמנהל זוכר עלול להשתנות. ראו SELECT ב-F לפני COMMIT.

**יש להריץ את ה-SQL ב-phpMyAdmin ולאשר 'בוצע' לפני שממשיכים לשלב Server.**

#### סטטוס: ✅ הושלם (26.5.2026)

הורץ ב-XAMPP ובשרת. תיקון יחיד שהתגלה בזמן ההרצה: ב-D יש להוסיף את ה-UNIQUE החדש *לפני* מחיקת הישן (אחרת `#1553: Cannot drop index 'uq_schedule_period': needed in a foreign key constraint` — ה-FK `fk_reminder_schedule_stream` משתמש בו כ-backing index של `stream_id`). הסדר תוקן ב-SQL למעלה ובדמפים `kolel.sql` + `kolel-xampp.sql`. נתונים אומתו: שורת ה-weekly (stream_id=2) קיבלה `effective_from=2026-04-26` (ראשון של השבוע שמכיל את 2026-05-01, שהוא יום שישי), שאר השורות `YYYY-MM-01` רגיל. `uq_schedule_effective (stream_id, effective_from)` תקין; ניסיון INSERT כפול חוזר עם Duplicate entry.

---

### שלב 6.2 — Server

#### Endpoints — שינוי payload בלבד (אין endpoints חדשים)

| Method | Path | Body לפני | Body אחרי |
|--------|------|-----------|-----------|
| `PUT` | `/api/reminders/streams/:id` | `{ enabled?, period_target? }` | `{ enabled? }` |
| `GET` | `/api/bonus-types/:id` | `reminder: { stream_id, enabled, period_target, effective_schedule }` | `reminder: { stream_id, enabled, effective_schedule }` — `period_target` ב-`effective_schedule` |
| `GET` | `/api/reminders/streams/:id/schedule` | ממוין `year DESC, month DESC` | ממוין `effective_from DESC`; כל row כולל `period_target` |
| `POST` | `.../schedule` | `{ year, month, reminder_day, note? }` | `{ effective_from, reminder_day, period_target, note? }` |
| `PUT` | `.../schedule/:scheduleId` | `{ reminder_day?, note? }` | `{ reminder_day?, note?, period_target? }` — `effective_from` חסום |

> לעדכן גם ב-`.cursor/rules/project-overview.mdc` ו-`.cursor/rules/server.mdc` אחרי המימוש.

#### קבצים שמשתנים

| קובץ | שינוי |
|------|-------|
| `server/repositories/reminder.repository.js` | הסרת `period_target` מ-stream SELECT/INSERT/UPDATE; `findEffectiveScheduleByStream(streamId, today)` → `effective_from <= ? ORDER BY DESC LIMIT 1`; schedule CRUD עם `effective_from` + `period_target` |
| `server/services/reminder.service.js` | **מחיקה**: `computeEffectivePeriod`. **פישוט**: `loadEffectiveSchedule(streamId, conn)`. **חדש**: `resetStreamForBonus(bonusTypeId, newFrequency, conn)`. snap + ולידציה `period_target` ב-schedule |
| `server/services/bonus.service.js` | `reminder_period_target` נכתב על schedule row (לא stream); `updateBonusType` — frequency change ללא דיווחים → `resetStreamForBonus` |
| `server/utils/dbError.mapper.js` | `uq_schedule_effective` → `SCHEDULE_PERIOD_EXISTS` (שם קוד נשאר) |
| `server/dev/test-reminders.ps1` | ~10 תרחישים + תרחיש frequency change + PUT עם `period_target` |

#### לוגיקה / כללי עסק

- **`effective_schedule`**: השורה האחרונה עם `effective_from <= today` (Israel date) — **ללא** חישוב period_target נפרד.
- **`validateScheduleFields`**: `effective_from` כ-`YYYY-MM-DD`; snap לפי frequency; `period_target` ∈ current/previous.
- **`createScheduleEntry`**: auto-snap `effective_from`; weekly מקבל כל תאריך תקני (לא חוסם אם לא ראשון).
- **`updateScheduleEntry`**: לפחות אחד מ-`reminder_day`, `note`, `period_target`; `effective_from` נחסם.
- **`resetStreamForBonus`**: (1) מציאת stream; (2) מחיקת כל schedule rows; (3) מחיקת stream; (4) `createDefaultStreamForBonus` עם frequency חדש. daily/one_time → רק מחיקה.
- **`SCHEDULE_PERIOD_EXISTS`**: קוד אחיד; הקליינט בוחר טקסט לפי frequency ("לחודש זה" / "לשבוע זה").

#### סטטוס: ✅ הושלם (26.5.2026)

המימוש בוצע:

- **`server/utils/time.js`** — נוסף `snapEffectiveFrom(dateStr, frequency)` (monthly/ones → `YYYY-MM-01`; weekly → ראשון של אותו שבוע, ב-UTC טהור עם אותה לוגיקה כמו `DAYOFWEEK - 1` שב-SQL של 6.1). הוסר `currentYearMonthInIsrael` (היה צרכן יחיד `reminder.service` שעבר ל-`todayInIsrael` + `snapEffectiveFrom`).
- **`server/repositories/reminder.repository.js`** — הוסר `period_target` מכל ה-SELECT/INSERT/UPDATE של `reminder_streams`; `insertStream({ stream_kind, bonus_type_id, enabled })`; `updateStream(id, { enabled })`. `findEffectiveScheduleByStream(streamId, today)` עם `WHERE effective_from <= ? ORDER BY effective_from DESC LIMIT 1` (ה-`today` מועבר מהשירות — שום `CURDATE()`/`NOW()` ב-runtime). schedule CRUD עם `effective_from` + `period_target` per row; SELECTs ממוינים `effective_from DESC`.
- **`server/services/reminder.service.js`** — נמחק `computeEffectivePeriod`; `loadEffectiveSchedule(streamId, conn)` קורא תמיד ל-`todayInIsrael()` (אחיד בין פרודקשן TZ=`+00:00` ל-XAMPP TZ=`SYSTEM`). `shapeStreamRow` כבר לא מוציא `period_target`; `shapeScheduleEntry` מוציא `effective_from` + `period_target`. `validateScheduleFields` קיבל `effective_from` ו-`period_target` (frequency-aware נשמר ל-`reminder_day`). `updateStream` דורש רק `enabled`. `createScheduleEntry` עושה auto-snap לפני INSERT (ולכן גם תאריך לא-ראשון ל-weekly עובר). `updateScheduleEntry` חוסם `effective_from`, מאפשר עריכת `period_target`. **חדש** — `resetStreamForBonus(bonusTypeId, newFrequency, options, conn)` = `deleteStreamForBonus` + `createDefaultStreamForBonus` (daily/one_time → רק מחיקה). `createDefaultStreamForBonus` משתמש ב-`snapEffectiveFrom(todayInIsrael(), frequency)`.
- **`server/services/bonus.service.js`** — `updateBonusType` מזהה שינוי frequency ללא דיווחים ועוטף את ה-update + `resetStreamForBonus` בטרנזקציה אטומית (אותו דפוס של `createBonusType`).
- **`server/repositories/bonus.repository.js`** — `updateBonusType` קיבל פרמטר אופציונלי `conn = db` (תואם לאחור).
- **`server/utils/dbError.mapper.js`** — מיפוי `uq_schedule_period` → `uq_schedule_effective`; `error.code` נשאר `SCHEDULE_PERIOD_EXISTS` (חוזה API לא משתנה); `fields.month` → `fields.effective_from`; message → `"כבר קיימת הגדרה לתאריך זה"`.
- **`server/dev/test-reminders.ps1`** — 31 תרחישים, **31/31 PASS**. תרחישים מעודכנים: 4–6 (POST/PUT עם `effective_from` + `period_target`); 7+8 (PUT stream רק `enabled`, period_target לבד → 400); 20 (3 שדות שגיאה — `effective_from`/`reminder_day`/`period_target`); 1/3/12/16+17 (shape — `period_target` ב-`effective_schedule` בלבד). תרחישים חדשים: **A** PUT schedule עם `period_target` בלבד; **B** weekly snap (שבת → ראשון של אותו שבוע); **C** frequency change ללא דיווחים → stream חדש עם defaults; **D** frequency change עם דיווחים → 409 + stream שורד.
- **שער-אישור (§7a)** — הוצג למשתמש לפני הרצת הבדיקות; אושר.
- **תיקון נלווה ל-test script** (לא חלק מ-6.2 עצמו אבל נדרש להרצה): login עבר ל-JSON literal + `$script:AuthHeaders` גלובלי + `Invoke-Api` ממזג אוטומטית `Authorization: Bearer <token>` לכל request.

---

### שלב 6.3 — Client (types)

| קובץ | שינוי |
|------|-------|
| `client/src/types/reminder.type.ts` | הסרת `period_target` מ-`ReminderStream`/`UpdateStreamPayload`; `year`/`month` → `effective_from`; `period_target` על `EffectiveSchedule`/`ReminderScheduleEntry`; `CreateScheduleEntryPayload` + `UpdateScheduleEntryPayload.period_target?` |
| `client/src/types/bonusType.type.ts` | `BonusTypeReminderSummary` — הסרת `period_target` ברמת reminder; חי ב-`effective_schedule.period_target` |

#### סטטוס: ✅ הושלם (26.5.2026)

`reminder.type.ts` עודכן: `ReminderStream` בלי `period_target`; `EffectiveSchedule`/`ReminderScheduleEntry` עם `effective_from` + `period_target`; `UpdateStreamPayload = { enabled? }`; `CreateScheduleEntryPayload = { effective_from, reminder_day, period_target, note? }`; `UpdateScheduleEntryPayload` מקבל `period_target?`. `bonusType.type.ts`: `BonusTypeReminderSummary` בלי `period_target` בראש (חי על `effective_schedule.period_target`). **`api/remindersApi.ts` ו-`react-query/reminders/*`** — לא נדרשו שינויים בפועל (transport thin שמשתמש ב-types בלבד; `tsc --noEmit` עובר נקי).

---

### שלב 6.4 — Client (utils)

| קובץ | שינוי |
|------|-------|
| `client/src/utils/reminderLabels.ts` | **חדש**: `formatEffectiveFromLabel(date, frequency)` — monthly/ones → "יוני 2026"; weekly → "ראשון, 7.6.2026". **חדש**: `formatWeekPreview(dateString)` — preview ב-form: "ראשון 7.6 - שבת 13.6.2026" |

#### סטטוס: ✅ הושלם (26.5.2026)

נוספו 3 helpers ב-`reminderLabels.ts`:
- `formatEffectiveFromLabel(date, frequency)` — TZ-safe (anchor `T12:00:00Z` ל-weekly); monthly/ones → `formatMonthHeLabel`, weekly → "ראשון, 7.6.2026".
- `formatWeekPreview(dateString)` — משתמש ב-`getWeekDates` הקיים כדי לקבל [Sun..Sat] ולהציג "ראשון 7.6 - שבת 13.6.2026".
- `getPeriodTargetOptions(frequency)` — options ל-segmented buttons עם labels דינמיים ("השבוע" vs "החודש"); משמש את `ScheduleEntryForm` ו-`BonusTypeReminderSection` (DRY).

---

### שלב 6.5 — Client (UI)

| קובץ | שינוי |
|------|-------|
| `ScheduleDrawer.tsx` | **מחיקה**: סקציית `period_target` העליונה + `handlePeriodChange`. נשאר רק `Switch enabled`. היסטוריה: `formatEffectiveFromLabel` + תווית period לכל row |
| `ScheduleEntryForm.tsx` | `year`/`month` → `effective_from`; segmented `period_target` (חובה, גם ב-edit); weekly: `<input type="date">` + preview (`formatWeekPreview`); monthly: year+month → `YYYY-MM-01`; `SCHEDULE_PERIOD_EXISTS` frequency-aware |
| `ReminderCard.tsx` | `period_target` מ-`effective_schedule`; `formatEffectiveFromLabel`; **Backlog #3**: CTA "הוסף הגדרה" כש-`effective_schedule===null` |
| `BonusTypeEditModal.tsx` | `period_target` מ-`effective_schedule`; `formatEffectiveFromLabel` ב-summary |

`BonusTypeReminderSection` / `BonusTypeAddModal` — ללא שינוי מבני (השרת ממפה ל-schedule row).

#### סטטוס: ✅ הושלם (26.5.2026)

- **`ScheduleDrawer.tsx`** — נמחקה סקציית `period_target` הגלובלית בראש ה-Drawer (כיום נקבע פר-שורת לוח). נשאר רק `Switch enabled` (קורא ל-`useUpdateStreamMutation` עם `{ enabled }` בלבד). היסטוריית הלוח מציגה לכל row: `formatEffectiveFromLabel` + chip של יום (`reminderDayChip` — "יום 25" / "ראשון..שבת") + chip של `period_target` (`periodTargetLabelByFrequency`). הודעת המחיקה של שורה אפקטיבית משתמשת ב-`effective_from <= todayISO()` ב-string-compare בלי `Date` arithmetic.
- **`ScheduleEntryForm.tsx`** — split פנימי בין `monthly/ones` (year+month → `YYYY-MM-01` ב-submit) ל-`weekly` (`<input type="date">` + `formatWeekPreview` כ-hint). segmented `period_target` הוא **חובה גם ב-edit** (השרת מקבל `period_target?` בעדכון). default חכם ל-create: `computeNextEffectiveFromDefault` — חודש אחרי האחרון, או שבוע אחרי האחרון, TZ-safe.
- **`ReminderCard.tsx`** — `effective.period_target` נקרא מתוך `effective_schedule` (לא מהזרם). תווית "אפקטיבי מ:" משתמשת ב-`formatEffectiveFromLabel(effective.effective_from, frequency)`. **Backlog #3 נסגר** — נוסף CTA "+ הוסף הגדרה" כש-`effective_schedule===null`, שקורא ל-`onOpenDrawer()`.
- **`BonusTypeEditModal.tsx`** — `ReminderSummaryPanel` שולף `period_target` מ-`effective_schedule` (במקום `reminder.period_target`); תווית "אפקטיבי מ:" עוברת ל-`formatEffectiveFromLabel`. `bonusTypeToFormValues` מאכלס `reminder_period_target` מ-`bt.reminder?.effective_schedule?.period_target ?? 'current'`.
- **`BonusTypeReminderSection` / `BonusTypeAddModal`** — ללא שינוי (השרת ממפה את `reminder_period_target` לשורת ה-schedule הראשונה).

---

### שלב 6.6 — Docs + Rules + Tests

- `server/dev/test-reminders.ps1` — עדכון + הרצה **31/31 PASS**
- `kolel.sql` + `kolel-xampp.sql` — schema dump מעודכן
- `docs/PRODUCT.md` — rewrite סעיף "תזכורות — חוזה נתונים למערכת הטלפונית": הסרת `period_target` מ-stream; `effective_from`; SQL לחיוג עם `effective_from <= CURDATE()` ו-`<=` ל-`reminder_day` (לא `=`)
- `.cursor/rules/project-overview.mdc` + `server.mdc` — payload shapes + schema

#### סטטוס: ✅ הושלם (26.5.2026)

- **`test-reminders.ps1`** — 31/31 תרחישים עוברים (הורץ בשלב 6.2; נוספו 7 תרחישים כולל A=`period_target` בלבד ב-PUT, B=weekly snap, C+D=frequency change חיובי/שלילי).
- **`kolel.sql` + `kolel-xampp.sql`** — שניהם מציגים את הסכמה החדשה: `reminder_schedule.effective_from DATE NOT NULL`, `reminder_schedule.period_target enum NOT NULL DEFAULT 'current'`, UNIQUE `(stream_id, effective_from)`. `reminder_streams.period_target` הוסר.
- **`docs/PRODUCT.md`** — סעיף "תזכורות — חוזה נתונים למערכת הטלפונית" שוכתב:
  - הסרת `period_target` מ-`reminder_streams` (טבלת השדות).
  - לוח התזכורת: UNIQUE `(stream_id, effective_from)`, תיאור snap (`monthly/ones → YYYY-MM-01`, `weekly → ראשון של אותו שבוע`), הסבר על `reminder_day` כ-**נקודת התחלת חלון** (`<=`, לא `=`).
  - דוגמת SQL לחיוג טלפוני: שאילתה חדשה עם `effective_from <= CURDATE()` ב-JOIN ובסאב-קוורי, `ORDER BY effective_from DESC LIMIT 1` ל-effective row, ו-`rs.reminder_day <= CASE ...` במקום `=`.
  - השורה האפקטיבית: הסרת `computeEffectivePeriod`; הפישוט ל-`effective_from <= today ORDER BY DESC LIMIT 1`.
  - שורת changelog חדשה בסוף.
- **`.cursor/rules/server.mdc`** — endpoints (`POST/PUT/GET .../schedule`, `PUT /streams/:id`) עם payload חדש; `GET /bonus-types/:id` בלי `period_target` בראש; טבלת DB schema עם `effective_from` + `period_target` על `reminder_schedule`; הערת `resetStreamForBonus` ב-`PUT /bonus-types/:id`.
- **`.cursor/rules/project-overview.mdc`** — בלוק ה-endpoints החד-שורתי עודכן בהתאם (כל ה-payloads + הסבר ה-auto-snap + הערה על `effective_schedule.period_target`).

---

### שלב 6.7 — בדיקה ויזואלית + סגירת Backlog

- בדיקה ידנית: Drawer (היסטוריה weekly/monthly), create/edit עם `period_target`, frequency change על bonus ללא דיווחים.
- סימון Backlog **#3** ו-**#7** כסגורים.

#### סטטוס: ⬜ ממתין

---

### קריטריוני קבלה (שלב 6)

- [x] SQL הורץ ב-phpMyAdmin; 4 שורות schedule עם `effective_from` + `period_target` על row; אין `year`/`month`/`reminder_streams.period_target`. **(6.1)**
- [x] `GET /api/reminders/streams` — `period_target` רק ב-`effective_schedule`, לא על stream. **(6.2)**
- [x] `PUT /api/reminders/streams/:id` — Body `{ enabled? }` בלבד. **(6.2)**
- [x] `POST`/`PUT` schedule — `effective_from` + `period_target`; PUT מאפשר עריכת `period_target`. **(6.2)**
- [x] `effective_schedule` = latest row עם `effective_from <= today` (ללא `computeEffectivePeriod`). **(6.2)**
- [x] frequency change ללא דיווחים → stream+schedule מאופסים עם defaults של frequency חדש. **(6.2 — Backlog #7 שרת)**
- [x] UI weekly: date picker + preview; היסטוריה/card בלי "חודש" לזרם שבועי. **(6.5)**
- [x] `ScheduleDrawer` — אין סקציית period גלובלית; period בכל row וב-form. **(6.5)**
- [x] `ReminderCard` — CTA "הוסף הגדרה" כש-`effective_schedule===null`. **(6.5 — Backlog #3)**
- [x] `test-reminders.ps1` — **31/31 PASS** (היה 24; נוספו 7 תרחישים ל-6.2: A/B/C/D + 3 assertions על shape חדש). **(6.2)**
- [x] `docs/PRODUCT.md` + rules + dumps מעודכנים; SQL לחיוג משתמש ב-`<=`. **(6.6)**

---

## קריטריוני קבלה

- [x] טאב "תזכורות" החליף את "לוח זמני הזכרה" ב-`/management` והוא מכיל 3 אזורים: אונס / בונוסים שבועיים / בונוסים חודשיים.
- [x] אונס מתנהג כמו בונוס חודשי (כולל תקופה current/previous), אבל בלי תג scope ובלי אפשרות למחיקת ה-stream עצמו.
- [x] ניתן ליצור / לערוך / למחוק שורות לוח בכל זרם דרך ה-Drawer.
- [x] מתג "תזכורת פעילה" עובד פר-זרם, default ON, ללא ConfirmDialog בכיבוי.
- [x] בונוס חדש שבועי/חודשי מקבל אוטומטית `reminder_streams` + שורת לוח לחודש הנוכחי עם defaults הנכונים (25/4, current). הערה: ב-`BonusTypeAddModal` ה-UI לעריכה ידנית מוצג רק ל-monthly (לשבועי השרת משתמש ב-defaults — Phase 2 / Backlog #1).
- [x] `BonusTypeEditModal` מציג summary של ה-reminder + לינק לטאב התזכורות (לא עריכה inplace).
- [x] מיגרציה מ-`ones_reminder_schedule` עוברת בלי איבוד נתונים, והטבלה הישנה נמחקת.
- [x] אין endpoints `/api/ones-reminder-schedule` בקוד וב-`.cursor/rules/project-overview.mdc`; קיימים כל 6 ה-endpoints החדשים של `/api/reminders/streams`.
- [x] בונוס מושבת בקטלוג לא מופיע ברשימת הזרמים; בונוס פעיל עם מתג כבוי מופיע דהוי.
- [x] `docs/PRODUCT.md` מתועד עם הטאב החדש, סמנטיקת `reminder_day` הפולימורפית, וסעיף "תזכורות — חוזה נתונים למערכת הטלפונית" עם דוגמת SQL.
- [x] תיקון TZ ב-`computeEffectivePeriod` — שימוש ב-`currentYearMonthInIsrael` מ-`server/utils/time.js` במקום `new Date()` (אחרת בין 21:00-23:59 UTC = 00:00-02:59 IL החודש שגוי).
- [x] תמיכה מלאה ב-frequency-aware ל-weekly: ולידציה תלוית `frequency` בשרת (0-6 ל-weekly, 1-31 ל-monthly/ones); helpers `dayOfWeekLabel` + `buildReminderSummary` בקליינט; segmented buttons (ראשון..שבת) ב-`ScheduleEntryForm` ו-`BonusTypeReminderSection` ל-weekly; labels "השבוע" vs "החודש" ל-period_target.
- [x] `BonusTypeAddModal` מציג סקציית תזכורות גם ל-weekly + useEffect לאיפוס `reminder_day` ל-default (4/25) בכל שינוי frequency.

---

## תיעוד נוסף

- אחרי שלב 2 (DB) — עדכון `kolel.sql` עם הסכמה החדשה (בנוסף להרצת ה-SQL ב-phpMyAdmin).
- אחרי שלב 3 (Server) — עדכון טבלת ה-API ב-`.cursor/rules/project-overview.mdc` (6 endpoints חדשים + הסרת `/api/ones-reminder-schedule` + הרחבת `POST /api/bonus-types` ו-`GET /api/bonus-types/:id`).
- אחרי שלב 4 (Client) — עדכון `docs/PRODUCT.md` עם הטאב החדש ומחיקת התיעוד הישן של `OnesReminderSchedule`.
- בסיום — סימון כל השלבים ✅ + רישום סופי ב-יומן השינויים.

---

## Backlog / נושאים פתוחים

נושאים שזוהו במהלך 4.3 ונדחו במכוון. כל אחד דורש החלטה לפני יישום.

### 1. בונוס שבועי — מודל יום-בשבוע אמיתי (✅ נסגר 26.5.2026)

**הפתרון שמומש**: ולידציה תלוית `frequency` ב-`server/services/reminder.service.js` — `validateScheduleFields` מקבל פרמטר `frequency` ומאמת `0-6` ל-weekly, `1-31` ל-monthly/ones. אותה לוגיקה ב-`createDefaultStreamForBonus` (defense-in-depth). אין שינוי DB — אותה עמודה `reminder_day`, פירוש פולימורפי.

**UI**: helper חדש `dayOfWeekLabel(0..6)` ב-`utils/reminderLabels.ts` + `buildReminderSummary(reminderDay, frequency, periodTarget)` כמקור יחיד לטקסט הסיכום. `ReminderCard` מציג "כל יום חמישי · על השבוע הנוכחי" לבונוס שבועי במקום ה-band-aid הקודם. `ScheduleEntryForm` ו-`BonusTypeReminderSection` מציגים 7 segmented buttons (ראשון..שבת) במקום input מספרי כש-`frequency='weekly'`. `ScheduleDrawer` ו-`BonusTypeReminderSection` עברו ל-`getPeriodOptions(frequency)` דינמי — "החודש" vs "השבוע" בלייבלים. `BonusTypeAddModal` מציג את הסקציה גם ל-weekly + useEffect שמאפס `reminder_day` ל-default המתאים (4/25) בכל שינוי frequency.

### 2. `--color-warning-*` tokens (Phase 5 — UX polish)

**מצב נוכחי**: אזהרת "אין הגדרת לוח לחודש הנוכחי" משתמשת ב-`bg-(--color-danger-bg)` / `text-(--color-danger-text)` (אדום). הצבע מבהיל יותר ממה שמתאים — המצב אינו שגיאה, רק "טרם הוגדר".

**פתרון**: להוסיף ב-[client/src/index.css](client/src/index.css) tokens חדשים:
```css
--color-warning-bg: #fef3c7;     /* amber-100 */
--color-warning-text: #92400e;    /* amber-800 */
```
ולהחליף ב-`ReminderCard.tsx` (גם בכרטיס ב-`null effective_schedule` וגם בבאנר השגיאה של toggle אם רוצים אזהרה במקום שגיאה אמיתית).

### 3. CTA "הוסף הגדרה" במצב אין-לוח (✅ נסגר 26.5.2026 — שלב 6.5)

**הפתרון שמומש**: ב-`ReminderCard.tsx` בענף ה-`effective_schedule===null` נוסף כפתור פרימרי "+ הוסף הגדרה" (קלאס `bg-primary`) מתחת להודעת האזהרה, שקורא ל-`onOpenDrawer()` (אותו handler של כפתור "ערוך לוח"). בתוך ה-Drawer המנהל יכול ללחוץ "+ הוסף הגדרה לחודש" וליצור את השורה הראשונה. הכרטיס משמר גם את כפתור "ערוך לוח" התחתון כדי לאפשר גישה ידנית.

### 4. Drawer mount strategy ל-4.4 (✅ נסגר 24.5.2026)

**ההחלטה**: אופציה ג (hybrid) — מומשה ב-`RemindersTab.tsx`:
- 2 state-ים נפרדים: `openStreamId` (null = סגור) + `lastStreamId` (id האחרון, **לא** מתאפס בסגירה).
- ה-Drawer מרונדר conditionally `{lastStreamId !== null && <ScheduleDrawer streamId={lastStreamId} isOpen={openStreamId !== null} ... />}`.
- בתוך `ScheduleDrawer`: `useQuery(remindersQueries.schedule(streamId), { enabled: isOpen })` — אין fetch מיותר כשה-Drawer מוסתר.
- ה-streamId נשאר יציב במהלך 300ms של אנימציית-יציאה, ולכן title והרשימה לא קורסים.
- **טרייד-אוף ידוע**: אנימציית כניסה ראשונה לא חלקה (Drawer mounts ישירות עם `isOpen=true`). כל פתיחה לאחר מכן וכל סגירה אנימטיביות מלאות. הוחלט להעדיף פשטות על-פני "כפול-RAF / mount-then-trigger".

### 5. הצגת שגיאת mutation של toggle (✅ טופל ב-4.3-fix)

תועד כדי לסמן שבוצע: `ReminderCard.tsx` מציג banner inline ב-`bg-danger-bg` כש-`toggleMutation.error`. לחיצה עליו קוראת ל-`reset()`.

### 6. `groupStreams` — `console.warn` ל-streams לא מזוהים (✅ טופל ב-4.3-fix)

תועד כדי לסמן שבוצע: `RemindersTab.tsx`. ה-`else` הסופי ב-לולאה כותב warning. ה-stream לא נכנס לאף קבוצה ולא מוצג ב-UI.

### 7. שינוי frequency של בונוס ללא דיווחים — איפוס stream (✅ שרת מומש 26.5.2026)

**החלטה (26.5.2026)**: אופציה (א) — איפוס אוטומטי. ב-`bonus.service.updateBonusType` כש-frequency משתנה ואין דיווחים → `resetStreamForBonus`: מחיקת כל schedule rows + stream, ו-`createDefaultStreamForBonus` עם frequency חדש (בטרנזקציה משותפת).

**נימוק**: אחרי מעבר ל-`effective_from`, שורות ישנות עם snap לפי frequency הישן הופכות לבעייתיות יותר; "בונוס ללא דיווחים = מצב נקי" תואם איפוס תזכורת.

**מימוש (6.2)**: `reminder.service.resetStreamForBonus(bonusTypeId, newFrequency, options, conn)` + טרנזקציה משותפת ב-`bonus.service.updateBonusType` + Test C (חיובי) ו-Test D (שלילי — חסום עם דיווחים, ה-stream שורד) ב-`test-reminders.ps1`. UI ידע על זה אוטומטית דרך `GET /api/bonus-types/:id` (ה-`reminder.stream_id` יחזור חדש).

---

## יומן שינויים

| תאריך | שלב | תיאור |
|-------|-----|-------|
| 2026-05-20 | 0 | Intake — כל ההחלטות סוכמו ותועדו (טאב יחיד שמחליף את הקיים, אונס כמו חודשי, 2 טבלאות חדשות, Drawer, אינטגרציה ביצירת בונוס). |
| 2026-05-20 | 1 | Master Plan נכתב על בסיס תכנון מפורט מ-`reminders_system_feature_1635618e.plan.md` — DB schema, 6 endpoints חדשים, רשימת קבצים מלאה, edge cases ו-UX mockups. |
| 2026-05-20 | 2 (תכנון) | הוספת החלטה: גם בונוסים קיימים במיגרציה מקבלים שורת לוח default לחודש הנוכחי (לא רק stream ריק). C.3 פוצל ל-C.3 (streams) + C.4 (schedule rows), אימות 4-ערכים. |
| 2026-05-20 | 2 (תיקון) | שמות FK ב-`reminder_schedule` שונו ל-`fk_reminder_schedule_stream`/`fk_reminder_schedule_user` — `fk_schedule_user` התנגש עם constraint קיים על `ones_reminder_schedule` (InnoDB דורש שמות FK ייחודיים ברמת ה-DB). |
| 2026-05-20 | 2 (תיקון) | `fk_reminder_streams_bonus` שונה מ-`ON DELETE CASCADE` ל-`ON DELETE RESTRICT` — `#1215` ב-MySQL 8.0.45 בגלל ש-`bonus_type_id` הוא base column של indexed GENERATED column (`bonus_key`). דפוס הרצה שונה ל-CREATE + ALTER נפרדים + ENGINE/CHARSET/COLLATE מפורשים. ל-Stage 3 (Server) נוסף requirement: hard-delete של bonus_type חייב למחוק קודם את ה-stream באותה טרנזקציה. **שלב 2 הושלם בהצלחה ב-production.** |
| 2026-05-24 | 3 | ✅ Server הושלם. דומיין `reminder` חדש (repo+service+controller+router) עם 6 endpoints. כל פונקציות repo מקבלות `conn` אופציונלי לטרנזקציות cross-domain. ב-service: helpers ל-DRY (`validateScheduleFields`, `validateStreamFields`, `throwIfInvalid`, `assertStreamExists`, `assertScheduleEntryExists`, `computeEffectivePeriod`, `enrichStreamWithEffective`, `loadEffectiveSchedule`, `getReminderDayDefault`). הרחבת `bonus.service`: `createBonusType` ב-orchestration אטומי עם `reminder.service.createDefaultStreamForBonus`; `getBonusType` מחזיר `reminder` או `null`; `deleteBonusType` עם hard delete מוחק stream קודם בטרנזקציה (FK RESTRICT). מיפויי dbError חדשים: `REMINDER_STREAM_EXISTS`/`SCHEDULE_PERIOD_EXISTS`. נמחקו 4 קבצי `ones-reminder-schedule`. נוצר `server/dev/test-reminders.ps1` (ASCII-only מסיבות PS5 encoding) — **24/24 בדיקות עוברות**. עודכנו `project-overview.mdc` ו-`server.mdc` עם 6 endpoints חדשים + הרחבות bonus-types + טבלאות `reminder_streams`/`reminder_schedule`. |
| 2026-05-24 | 4.3 (fix) | תיקוני בסיס לאחר code review בטרם המעבר ל-4.4: **(1) הסתרת summary לבונוס שבועי** עד Phase 2 (`ReminderCard.tsx`: `isWeekly` בדיקה — הטקסט "כל יום X לחודש" שגוי לבונוס שבועי כי `reminder_day` הוא יום-בשבוע ולא 0-31; הכרטיס לבונוס שבועי כעת מציג רק כותרת/scope/Switch/"אפקטיבי מ:"/כפתור ערוך). **(2) הצגת שגיאת toggle inline**: banner קליק-בריק ב-`bg-danger-bg` עם `toggleMutation.reset()` ב-onClick. **(3) ניקוי state ב-`RemindersTab`**: הוסר `useState<number\|null>` שלא נקרא; `handleOpenDrawer` הוא no-op זמני עם `TODO(4.4)` (יחובר ל-ScheduleDrawer בשלב 4.4). **(4) `console.warn` defensive ב-`groupStreams`**: streams לא מזוהים נכתבים ל-console (לא מוצגים ב-UI). **(5) תיעוד**: נוסף סעיף "Backlog / נושאים פתוחים" עם 6 פריטים (מודל יום-בשבוע ל-Phase 2, warning tokens ל-Phase 5, CTA ב-null schedule, Drawer mount strategy ל-4.4, ו-2 תיקונים שבוצעו עכשיו). `npm run build` עובר נקי + אין lint errors. |\n| 2026-05-24 | 4.3 | ✅ `RemindersTab` + `ReminderCard` הושלם. נוצרו 3 קבצים: `utils/reminderLabels.ts` (periodTargetLabel/streamKindLabel — דפוס זהה ל-`bonusLabels.ts`, ישמש גם ב-4.4 וב-4.5), `components/reminders/ReminderCard.tsx` (כרטיס פר-זרם: כותרת `bonus.name`/"אונס" + תג scope בצבע primary-soft רק לבונוסים, `Switch` עם `useUpdateStreamMutation` ו-`disabled={isPending}`, שורת summary "כל יום X לחודש · על החודש {הנוכחי/הקודם}" + "אפקטיבי מ: {formatMonthHeLabel}" כש-`effective_schedule!==null`, fallback "אין הגדרת לוח לחודש הנוכחי" בצבע danger כשנול, כפתור "ערוך לוח" שקורא ל-`onOpenDrawer` תמיד, `opacity-60` כשהזרם כבוי), ושכתוב מלא של `components/reminders/RemindersTab.tsx` (placeholder → orchestrator עם 3 sections באמצעות helper `groupStreams` + sub-component `ReminderSection` שמציג גם סקציות ריקות עם הודעה בתוך box dashed; state `openDrawerStreamId` קיים ויחובר ל-Drawer ב-4.4; loading/error states + header). ⌥ אי-שימוש מכוון ב-`useState` של `openDrawerStreamId` הסיבה: ב-4.3 אין `Drawer` שמרונדר; הוא ייטען ויקבל את ה-id ב-4.4 ע"י הוספת `{openDrawerStreamId && <ScheduleDrawer ... />}`. אין `lint errors`, `npm run build` עובר נקי (2027 modules). |\n| 2026-05-24 | 4.2 | ✅ UI primitives + tab swap הושלם. נוצרו 3 קבצים: `components/ui/Switch.tsx` (toggle iOS-style 36x20px עם track צבע primary, thumb לבן 16px, מותאם RTL ע"י anchor ל-`right-0.5` + transform שלילי כשמופעל, `role="switch"`/`aria-checked`/focus-visible ring), `components/ui/Drawer.tsx` (drawer מימין מבוסס Modal.tsx, `right-0`, `w-[420px] max-w-full`, אנימציה `translate-x-full→translate-x-0 duration-300`, overlay נפרד עם opacity transition, נשאר ב-DOM גם כשסגור כדי שאנימציית יציאה תעבוד), ו-`components/reminders/RemindersTab.tsx` (placeholder "הטאב בבנייה..."). עדכון: `ManagementPage.tsx` החליף import + label מ-"לוח זמני הזכרה" ל-"תזכורות" + content ל-`<RemindersTab />`. `OnesReminderSchedule.tsx` הישן נשאר ב-codebase (יוסר ב-4.5). `npm run build` עובר נקי. |
| 2026-05-24 | 4.1 | ✅ Data Layer הושלם. נוצרו 6 קבצים חדשים: `types/reminder.type.ts` (7 טיפוסים תואמי שרת — `ReminderStreamKind`, `ReminderPeriodTarget`, `EffectiveSchedule`, `ReminderBonusSnapshot`, `ReminderStream`, `ReminderScheduleEntry`, `ScheduleListResponse` + 3 payload types), `api/remindersApi.ts` (6 פונקציות endpoint), `react-query/reminders/{keys,queries,mutations,index}.ts` (4 mutations עם vars typing זהה ל-`authorizedPhones` ו-invalidation ספציפי לכל `schedule(streamId)`). עדכונים: `react-query/index.ts` (הוספת `export * from './reminders'`) ו-`bonusTypes.mutations.ts` (הוספת `remindersKeys.all` ל-`useInvalidateBonusTypesAndAttendance` בגלל ה-FK RESTRICT). `npm run build` עובר נקי. |
| 2026-05-24 | 4 (תכנון) | שלב 4 הורחב לתכנית-אב עם **5 שלבי-משנה** (4.1 Data Layer, 4.2 UI primitives + tab, 4.3 RemindersTab+Card, 4.4 ScheduleDrawer+Form, 4.5 Bonus integration + cleanup) עם approval gates. נוסף בלוק "עקרונות reuse" בראש השלב — checklist של 11 פריטים שמורה לסוכן להשתמש ב-`Modal`, `ConfirmDialog`, `FormField`, `formInputClass`, `ErrorPanel`, `SectionHeader`, `Accordion`, `formatMonthHeLabel`, `bonusLabels`, `useModalState`, ו-`is_effective` מהשרת — במקום לכתוב מחדש. נוספו 2 cheatsheets: "מה כן ליצור" (13 קבצים, מהם 2 UI primitives גנריים — `Switch` + `Drawer`) ו-"מה לא ליצור" (12 פתרונות קיימים). טבלת הסטטוס בראש המסמך וה-checklist של "שלבים רלוונטיים" עודכנו עם 5 השלבים-משנה. |
| 2026-05-24 | 4.4 | ✅ `ScheduleDrawer` + `ScheduleEntryForm` הושלם — הפיצ׳ר עובד end-to-end. נוצרו 2 קבצים חדשים: **`components/reminders/ScheduleDrawer.tsx`** (orchestrator עם 2 modes — view ↔ edit באותו body של ה-Drawer; אזור עליון `Switch enabled` + segmented buttons `period_target` שמוסתר במצב עריכה; רשימת history עם תג ירוק "אפקטיבי" על השורה ש-`is_effective=true`; `ConfirmDialog` עם 3 הודעות מותנות — שורה יחידה / אפקטיבית עם previous / אחר; `useEffect` המאזין ל-`isOpen=false` מאפס editingEntry/deleteTargetId/mutation errors), **`components/reminders/ScheduleEntryForm.tsx`** (RHF עם 4 שדות; year/month ב-`grid-cols-2` disabled ב-edit mode; hint ל-`reminder_day >= 29`; `ApiError.fields` → `setError`; `ErrorPanel compact` ל-general errors; default חכם ל-create — החודש שאחרי האחרון הקיים כדי להקטין `SCHEDULE_PERIOD_EXISTS`; טופס self-contained עם כפתורי שמור/ביטול שלו, לא דרך `Drawer.footer`). עדכון: **`components/reminders/RemindersTab.tsx`** (החלפת `handleOpenDrawer` ה-no-op בlogic אמיתי — 2 states נפרדים: `openStreamId` שמתאפס בסגירה + `lastStreamId` שלא מתאפס לאנימציית-יציאה יציבה; `useCallback` ל-handlers; Drawer מרונדר conditionally `{lastStreamId !== null && <ScheduleDrawer ... />}` כדי שלא יווצר לפני הפתיחה הראשונה). **Backlog #4 נסגר** עם אופציה ג (hybrid). אנימציית כניסה ראשונה לא חלקה — compromise מקובל. `npm run build` עובר נקי (2030 modules), `npm run lint` נקי (7 warnings pre-existing על `watch()` של RHF — דפוס כל ה-codebase). |
| 2026-05-24 | 4.5 | ✅ Bonus integration + ניקוי הישן — שלב 4 הושלם במלואו. **נוצר** קובץ 1: `components/bonus-types/BonusTypeReminderSection.tsx` (Switch ל-`reminder_enabled`, segmented buttons ל-`reminder_period_target` בעיצוב זהה ל-`ScheduleDrawer`, FormField ליום 1-31 עם hint ל-`reminder_day >= 29` ו-disabled כש-enabled=false; ה-section מקבל `register`/`watch`/`setValue`/`errors` כ-props). **עודכנו** 5 קבצים: `types/bonusType.type.ts` (טיפוס חדש `BonusTypeReminderSummary` + שדות חדשים ב-`CreateBonusTypePayload`/`BonusType.reminder`/`BonusTypeFormValues`), `BonusTypeAddModal.tsx` (defaults reminder, payload conversion שמוסיף את 3 השדות רק כש-`frequency==='monthly'`, section "תזכורות" אחרי "שיוך לסדרים" עם תנאי frequency, `setValue` נוסף ל-`useForm` destructure), `BonusTypeEditModal.tsx` (prop `onSwitchToRemindersTab`, helper component `ReminderSummaryPanel` עם summary "כל יום X לחודש · על החודש Y" + "אפקטיבי מ:" + fallback ל-`effective_schedule===null` + כפתור "פתח טאב תזכורות"; `bonusTypeToFormValues` כולל ערכי-מילוי לשדות החדשים מ-`bt.reminder?`), `BonusTypesList.tsx` (prop `onSwitchToRemindersTab` שמועבר ל-EditModal עם callback שסוגר את ה-modal לפני ה-tab switch), `pages/ManagementPage.tsx` (Tabs עבר ל-controlled mode — `useState('phones')` + `activeTab`/`onTabChange` במקום `defaultTab`; `BonusTypesList` מקבל `onSwitchToRemindersTab={() => setActiveTab('reminder')}`). **נמחקו** 8 פריטים: 4 קבצים בקליינט (`components/management/OnesReminderSchedule.tsx`, `api/onesReminderScheduleApi.ts`, `types/onesReminderSchedule.type.ts`, כל תיקיית `react-query/ones-reminder-schedule/`) + הסרת השורה `export * from './ones-reminder-schedule'` מ-`react-query/index.ts`. **החלטה**: סקציית התזכורות ב-AddModal מוצגת רק עבור `frequency==='monthly'`. לבונוס שבועי השרת ייצור stream אוטומטית עם defaults (day=4=חמישי, enabled=true, current); UI ייעודי לימי-שבוע יתווסף ב-Phase 2 לפי Backlog #1, ועקבי עם הסתרת summary בונוס שבועי ב-`ReminderCard`. **החלטה**: ל-EditModal נבחר Option C (Tabs controlled mode + callback) מתוך 4 חלופות — `Tabs.tsx` כבר תמך ב-controlled mode, prop drilling קצר (3 קבצים), חוויה נקייה של one-click switch. `npm run build` עובר נקי (2031 modules), `npm run lint` נקי (7 warnings pre-existing על `watch()` של RHF; `BonusTypeReminderSection` לא מוסיף warning בגלל ש-`watch` מועבר כ-prop ולא destructured מ-`useForm`). |
| 2026-06-01 | 6.8 | ✅ UX copy polish. **`reminderLabels.ts`** — refactor: `TEXT_SEP`, `reportingPeriodPhrase` כ-core, helpers לסטטוס/מחיקה/טפסים; מחיקת exports מתים. **`Drawer.tsx`** — נפתח משמאל. **`index.css`** — `--color-warning-*`. **`ReminderCard`**, **`ScheduleDrawer`**, **`ScheduleEntryForm`**, **`BonusTypeReminderSection`**, **`BonusTypeEditModal`** — טקסטים frequency-aware, `streamEnabledLabel` (החלפת "תזכורת פעילה"), warning ב-no-schedule, chips "בתוקף"/"עתידי". **`docs/PRODUCT.md`** — patch ממוקד. |
| 2026-05-26 | 6.6 | ✅ Docs + Rules + Tests הושלם. **`docs/PRODUCT.md`** — סעיף "תזכורות — חוזה נתונים למערכת הטלפונית" שוכתב: טבלת `reminder_streams` בלי `period_target`; טבלת `reminder_schedule` עם `effective_from` + `period_target` + הסבר snap (`monthly/ones → YYYY-MM-01`, `weekly → ראשון של אותו שבוע`); סמנטיקת `reminder_day` כ-נקודת התחלת חלון (`<=`, לא `=`); דוגמת SQL לחיוג טלפוני חדשה (`effective_from <= CURDATE()` + `ORDER BY effective_from DESC LIMIT 1` + `rs.reminder_day <= CASE...`); הסרת `computeEffectivePeriod` מהתיעוד; שורת changelog חדשה. **`.cursor/rules/server.mdc`** — `POST /api/bonus-types` הערה ש-`reminder_period_target` נכתב על שורת schedule הראשונה; `GET /api/bonus-types/:id` בלי `period_target` בראש (חי ב-`effective_schedule`); `PUT /api/bonus-types/:id` הערה על `resetStreamForBonus` ב-frequency change ללא דיווחים; `GET /api/reminders/streams` בלי `period_target` על stream; `PUT /streams/:id` body `{ enabled? }` בלבד; `GET .../schedule` ממוין `effective_from DESC` ועם `period_target` בכל row; `POST .../schedule` body חדש + auto-snap; `PUT .../schedule/:id` עם `period_target?`; טבלת DB schema של `reminder_streams`/`reminder_schedule` עודכנה. **`.cursor/rules/project-overview.mdc`** — בלוק ה-endpoints החד-שורתי עודכן בהתאם (כל ה-payloads + הסבר auto-snap + הערה על `effective_schedule.period_target`). **`test-reminders.ps1`** + **`kolel.sql`** + **`kolel-xampp.sql`** — היו כבר מעודכנים מ-6.1/6.2. **שלב 6.5** נוצר משלים — תיעוד הסטטוסים הפנימיים של 6.3/6.4/6.5 שהקוד שלהם בוצע בעבר אך לא תועד עד עכשיו. נשאר רק 6.7 (בדיקה ויזואלית). |
| 2026-05-26 | 6.5 | ✅ Client UI הושלם (קוד היה כתוב; תיעוד הוסף עכשיו). **`ScheduleDrawer.tsx`** — נמחקה סקציית `period_target` הגלובלית; נשאר רק `Switch enabled`; היסטוריה מציגה לכל row: `formatEffectiveFromLabel` + chip של יום (`יום 25` / `ראשון..שבת`) + chip של `period_target`; הודעת מחיקה של שורה אפקטיבית עם string-compare של `effective_from`. **`ScheduleEntryForm.tsx`** — split פנימי בין `monthly/ones` (year+month → `YYYY-MM-01`) ל-`weekly` (`<input type="date">` + `formatWeekPreview`); segmented `period_target` חובה גם ב-edit; default חכם ל-create (חודש/שבוע אחרי האחרון, TZ-safe). **`ReminderCard.tsx`** — קורא `period_target` מ-`effective_schedule`; **Backlog #3 נסגר** — נוסף CTA "+ הוסף הגדרה" כש-`effective_schedule===null`. **`BonusTypeEditModal.tsx`** — `ReminderSummaryPanel` שולף `period_target` מ-`effective_schedule`; `formatEffectiveFromLabel` בתווית "אפקטיבי מ:"; `bonusTypeToFormValues` מאכלס `reminder_period_target` מ-`bt.reminder?.effective_schedule?.period_target ?? 'current'`. `BonusTypeReminderSection` / `BonusTypeAddModal` — ללא שינוי מבני. |
| 2026-05-26 | 6.4 | ✅ Client utils הושלם (קוד היה כתוב; תיעוד הוסף עכשיו). 3 helpers חדשים ב-`client/src/utils/reminderLabels.ts`: `formatEffectiveFromLabel(date, frequency)` (monthly/ones → `formatMonthHeLabel`, weekly → "ראשון, 7.6.2026" עם `T12:00:00Z` anchor TZ-safe); `formatWeekPreview(dateString)` (מבוסס `getWeekDates` הקיים מ-`time.ts`, מחזיר "ראשון 7.6 - שבת 13.6.2026"); `getPeriodTargetOptions(frequency)` (options עם labels דינמיים "השבוע" vs "החודש" — DRY בין `ScheduleEntryForm` ו-`BonusTypeReminderSection`). |
| 2026-05-26 | 6.3 | ✅ Client types הושלם (קוד היה כתוב; תיעוד הוסף עכשיו). `reminder.type.ts`: `ReminderStream` בלי `period_target`; `EffectiveSchedule`/`ReminderScheduleEntry` עם `effective_from` + `period_target`; `UpdateStreamPayload = { enabled? }`; `CreateScheduleEntryPayload` חדש (`effective_from, reminder_day, period_target, note?`); `UpdateScheduleEntryPayload.period_target?`. `bonusType.type.ts` — `BonusTypeReminderSummary` בלי `period_target` בראש (חי ב-`effective_schedule.period_target`). `api/remindersApi.ts` ו-`react-query/reminders/*` — לא נדרשו שינויים בפועל (transport thin שמשתמש ב-types בלבד; `tsc --noEmit` נקי). |
| 2026-05-26 | 6 (Master Plan) | **שלב 6 — Refactor** נוסף למסמך זה (לא פיצ'ר נפרד). מטרה: `period_target` פר-row + `effective_from` במקום `year`/`month` ל-weekly. החלטות סגורות: UX weekly = native date picker + preview (§7.2); Backlog #7 = איפוס אוטומטי ב-frequency change (§7.1); `period_target` ניתן לעריכה ב-PUT schedule (§7.3); תיקון SQL `<=` ב-PRODUCT.md (§10). תת-שלבים 6.1–6.7: DB → Server → Client types/utils/UI → Docs → בדיקה. סגירת Backlog #3 ו-#7 מתוכננת בשלב 6. מקור: `.cursor/plans/reminders_refactor_context_997bf7ca.plan.md`. **ממתין לאישור לפני DB.** |
| 2026-05-26 | 6.2 | ✅ Server הושלם — **31/31 בדיקות עוברות**. **קבצים שונו**: `server/utils/time.js` (חדש: `snapEffectiveFrom`; הוסר: `currentYearMonthInIsrael` — היה צרכן יחיד שעבר); `server/repositories/reminder.repository.js` (drop `period_target` מ-streams; schedule עם `effective_from` + `period_target`; `findEffectiveScheduleByStream` עם `today` מועבר במפורש — אין `CURDATE()`/`NOW()`); `server/services/reminder.service.js` (נמחק: `computeEffectivePeriod`; `loadEffectiveSchedule(streamId, conn)` מפושט; shapes חדשים; ולידציה ל-`effective_from`/`period_target`; **חדש**: `resetStreamForBonus`); `server/services/bonus.service.js` (`updateBonusType` עם טרנזקציה אטומית כשמשנים frequency ללא דיווחים, סוגר Backlog #7); `server/repositories/bonus.repository.js` (`updateBonusType` קיבל `conn = db` אופציונלי); `server/utils/dbError.mapper.js` (constraint name → `uq_schedule_effective`; field name → `effective_from`). **TZ**: כל "today" עובר דרך `todayInIsrael()` — אחיד בפרודקשן (`+00:00`) וב-XAMPP (`SYSTEM`); snap דרך helper יחיד `snapEffectiveFrom` בלוגיקה זהה ל-SQL במיגרציית 6.1. **shape שינויים**: `GET /reminders/streams` — `period_target` רק על `effective_schedule`; `PUT /streams/:id` — body `{ enabled? }` בלבד (period_target לבד → 400); `POST /schedule` — `{ effective_from, reminder_day, period_target, note? }` עם auto-snap; `PUT /schedule/:id` — `effective_from` חסום, `period_target` ניתן לעריכה; `GET /bonus-types/:id` — `reminder.period_target` הוסר (חי ב-`effective_schedule.period_target`). **שער-אישור** (§7a) הוצג ואושר לפני הרצת הבדיקות. **לא שונו**: PRODUCT.md, `.cursor/rules/*`, `kolel*.sql` — שייכים לשלב 6.6 ותלויים בשלבי 6.3–6.5 (הקליינט עדיין שולח את ה-payload הישן; ייעדכן ברצף 6.3→6.6). |
| 2026-05-26 | 6.1 | ✅ DB הושלם — הורץ ב-XAMPP ובשרת. **תיקון יחיד שהתגלה בזמן ההרצה**: ב-D היה צריך להפוך את הסדר — להוסיף את `uq_schedule_effective (stream_id, effective_from)` *לפני* מחיקת `uq_schedule_period`, אחרת `#1553: Cannot drop index 'uq_schedule_period': needed in a foreign key constraint` (ה-FK `fk_reminder_schedule_stream` משתמש בו כ-backing index של עמודת `stream_id`). הסדר תוקן בבלוק ה-SQL בשלב 6.1 (שורות D). **אימותים שעברו**: 4 שורות `reminder_schedule` קיבלו `effective_from` נכון (שורה 4 weekly → 2026-04-26, ראשון של השבוע שמכיל את 2026-05-01 שהוא יום שישי; שאר ה-monthly/ones → `YYYY-MM-01` רגיל); `period_target` הועבר לכל row; `reminder_streams.period_target` הוסר; `uq_schedule_effective` תקין; ניסיון INSERT כפול חוזר עם Duplicate entry. **דמפים**: `kolel.sql` + `kolel-xampp.sql` עודכנו ידנית ל-schema החדש (effective_from DATE NOT NULL, period_target על schedule, אין יותר period_target ב-streams). |
| 2026-05-26 | 5 | ✅ שלב 5 הושלם — הפיצ׳ר סגור במלואו. **תיקון 1 (TZ bug, P0)**: helper חדש `currentYearMonthInIsrael()` ב-`server/utils/time.js` — מבוסס על `todayInIsrael()` הקיים, מחזיר `{ year, month }`. `computeEffectivePeriod` ו-`createDefaultStreamForBonus` ב-`reminder.service.js` הוחלפו לעבוד עם ה-helper במקום `new Date()` (אחרת בין 21:00-23:59 UTC נחזיר חודש שגוי בשעון ישראל). **תיקון 2 (frequency-aware, P1)**: שרת — `validateScheduleFields` מקבל פרמטר `frequency` ומאמת `0-6` ל-weekly, `1-31` ל-monthly/ones; `createScheduleEntry`/`updateScheduleEntry` מעבירים `stream.bonus_frequency`; `createDefaultStreamForBonus` עם ולידציה פנימית מותאמת ל-frequency (defense-in-depth); ones streams עם `bonus_frequency=NULL` נופלים ל-1-31. קליינט — 3 helpers חדשים ב-`utils/reminderLabels.ts`: `dayOfWeekLabel(0..6)`, `periodTargetLabelByFrequency(target, frequency)`, `buildReminderSummary(reminderDay, frequency, periodTarget)` (מקור יחיד לטקסט הסיכום, DRY ל-Card ול-EditModal). 7 קבצי קליינט עודכנו: `ReminderCard.tsx` (הסרת `isWeekly` band-aid, שימוש ב-`buildReminderSummary`); `ScheduleEntryForm.tsx` (prop `frequency`, 7 segmented buttons ראשון..שבת ל-weekly עם hidden input ל-RHF state, default 4, ללא hint 29-31); `ScheduleDrawer.tsx` (מעביר frequency ל-form, `getPeriodOptions(frequency)` דינמי, `reminderDayChip` ל-history list); `BonusTypeReminderSection.tsx` (prop `frequency`, segmented buttons + default 4 ל-weekly, PERIOD_OPTIONS דינמיים); `BonusTypeAddModal.tsx` (הצגה גם ל-weekly, payload conversion שולח לשני התדירויות, `useEffect` שמאפס `reminder_day` ל-4/25 בכל שינוי frequency); `BonusTypeEditModal.tsx` (`ReminderSummaryPanel` משתמש ב-`buildReminderSummary` עם `data.frequency`). **תיקון 3 (תיעוד)**: `docs/PRODUCT.md` — עדכון שורת `/management` עם הטאב "תזכורות"; סעיף חדש "תזכורות — חוזה נתונים למערכת הטלפונית" עם זיהוי, מבני הטבלאות, סמנטיקת `reminder_day` הפולימורפית, חישוב `effective_schedule`, דוגמת SQL לחיוג טלפוני (`DAYOFWEEK(CURDATE())-1` ל-weekly, `DAY(CURDATE())` ל-monthly/ones), וסעיף cross-reference; שורת changelog חדשה. מסמך זה — סטטוס שלב 5 ✅, Backlog #1 ✅ סגור, Backlog #7 חדש (frequency-change edge), עדכון קריטריוני קבלה. `npm run build` עובר נקי (2031 modules), `npm run lint` נקי (7 warnings pre-existing). |
