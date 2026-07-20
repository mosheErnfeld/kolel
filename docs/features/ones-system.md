# מערכת אונס מורחבת

> עודכן לאחרונה: 2026-07-12
>
> **עדכון UX (יוני 2026):** ממשק דיווח-האונס בטאב היומי עוצב-מחדש כחלק מ-`docs/features/attendance-daily-redesign.md` (Increments 1-6). השינויים הרלוונטיים: `OnesModal` הוחלף ב-`OnesEditSection`/`OnesPeriodForm`/`OnesPeriodCard` בתוך `AttendanceRowDetailDrawer` (`detail-modal/`); **`ones_type` נגזר אוטומטית מהטווח** (`deriveOnesType` — `regular` = כל הסדר, אחרת `partial`) במקום בחירה ידנית (`OnesTypeToggle` הוסר); נוסף שיקוף-חפיפה `client_mirror`. **חוזה ה-DB/שרת/הסטטוס ללא שינוי** — הסעיפים למטה תקפים, רק דרך-ההזנה ב-UI השתנתה.
>
> **מודל דו-צירי (יולי 2026):** אונס הוא תמיד תקופה על ציר-הזמן. **תפוסה:** כל סטטוס (כולל `rejected`) תופס את הטווח ונאכף בחפיפה. **"נחשב-כ":** `approved` = נוכחות, `rejected` = חיסור, `pending` = טרם הוכרע. סינון `rejected` קיים רק בציר הסמנטי (סטטוס יומי / סיכום / תזכורות), לא בחפיפה. מקור-אמת מרוכז: [`docs/attendance-ones-logic.md`](../attendance-ones-logic.md) §0.

## מטרה עסקית

מערכת האונס הנוכחית רושמת רק את קיום האונס וסיבתו, ברמת היום. הפיצ'ר מרחיב אותה לתמיכה ב:

1. **סוג אונס:** רגיל (היעדרות מלאה) או חלקי (טווח שעות בתוך הסדר).
2. **מרובי תקופות ביום:** אברך יכול להיות עם כמה אונסי חלקיים באותו סדר/יום (למשל איחור + יציאה מוקדמת).
3. **אישור per-period:** מנהל מאשר/דוחה כל תקופה בנפרד.
4. **טופס פיזי per-period:** כל תקופה דורשת טופס משלה (2 תקופות = 2 טפסים).
5. **לוח זמני הזכרה:** המערכת הטלפונית יודעת ממתי בכל חודש להזכיר לאברכים על אונסים פתוחים שלא הוגש להם טופס. הלוח ניתן לעדכון per-month.

המשתמש שנהנה: מנהל/צוות הכולל (קהל הממשק — ראה `docs/PRODUCT.md` → "קהל משתמשים").

## שלבים רלוונטיים לפיצ'ר זה

- [x] שלב 1 — DB
- [x] שלב 2 — Server
- [x] שלב 3 — Client ✅
- [x] שלב 4 — UX/UI ✅

## In Scope / Out of Scope

**בפנים:**

- החלפת טבלת `attendance_ones`: שורה אחת לכל **תקופת** אונס (לא ליום).
- שדות חדשים: `ones_type`, `absent_from`, `absent_to`, `status`, `form_submitted`, `reviewed_by`, `reviewed_at`.
- אכיפת invariants ב-service: XOR regular/partial, חוסר חפיפת תקופות, חוסר חפיפה ones↔attendance, טווח הסדר.
- סטטוסי שורה חדשים: `ones_regular` ו-`ones_partial`. אונס שנדחה לא מחליף את `flags.status` הממוחשב.
- עמוד נוכחות: `OnesModal` מורחב — רשימת תקופות, יצירה/עריכה/מחיקה לכל תקופה, אישור/דחייה inline, סימון טופס.
- טבלת `ones_reminder_schedule` וממשק לעדכון יום ההזכרה לכל חודש ב-`/management`.

**בחוץ (לא בפיצ'ר זה):**

- מימוש נקודת קצה ייעודית למערכת הטלפונית לדיווח partial (DB תומך, API ימומש בעתיד).
- לוגיקת שליחת ההזכרה עצמה (cron / שירות חיצוני).
- ממשק נפרד לניהול כלל האונסים (רשימה מרוכזת, סינון, חיפוש).
- מגבלת מס' אונסים מותרים בחודש לאברך.

## שאלות פתוחות + החלטות שאושרו

| שאלה | החלטה | תאריך |
|------|--------|-------|
| מי מדווח דרך האתר? | מנהל בלבד; אברכים דרך טלפון — עוגן גלובלי ב-`docs/PRODUCT.md` → "קהל משתמשים" | 2026-05-06 |
| סטטוס שורה לאונס חלקי | `ones_partial` (נפרד מ-`ones_regular`) | 2026-05-06 |
| דחייה — חוזר לסטטוס מקורי? | כן — `absent`/`partial`; רשומה נשמרת ב-DB לביקורת | 2026-05-06 |
| אישור מוצג כ-badge או סטטוס נפרד? | badge ירוק/אדום על גבי `ones_regular`/`ones_partial` | 2026-05-06 |
| מי מסמן טופס נמסר? | המנהל, בעת קבלת הטופס הפיזי | 2026-05-06 |
| איך מגדירים אונס חלקי? | טווח שעות `absent_from` + `absent_to` | 2026-05-07 |
| מרובי אונסים ביום? | כן — אברך יכול לפתוח כמה אונסי `partial` באותו יום | 2026-05-07 |
| גרנולריות אישור | per-period — כל תקופה מאושרת/נדחית בנפרד | 2026-05-07 |
| regular ו-partial יחד? | לא — XOR. רגיל = לא הגיע כלל; חלקי = הגיע אבל לא לכל הסדר | 2026-05-07 |
| עדכון אונס מאושר → מה קורה לסטטוס? | חוזר ל-`pending` | 2026-05-07 |
| גרנולריות הטופס הפיזי | per-period — 2 תקופות דורשות 2 טפסים | 2026-05-07 |
| יום הזכרה — איפה מוגדר? | טבלת `ones_reminder_schedule` עם semantics של "תוקף מהיום הזה והלאה" | 2026-05-07 |
| חפיפת ones↔attendance | אסור — service מחזיר 409 מול **כל** תקופת אונס כולל `rejected` (נדחה תופס משבצת-זמן) | 2026-07-12 |
| טווח הסדר | אונסים חייבים להיות בטווח `[seder.start_time, seder.end_time]`; דחייה ב-service | 2026-05-07 |
| נדחה - תפוסה מול ספירה | תופס טווח (חפיפה/טיימליין); = חיסור לסטטוס/סיכום/תזכורת (מצב-סופי) | 2026-07-12 |

---

## שלב 1 — DB

### שינויים (SQL להריץ ב-phpMyAdmin)

הטבלה `attendance_ones` ריקה כעת (אין INSERTs ב-`kolel.sql`), לכן `DROP TABLE` בטוח.

```sql
-- 1. החלפת attendance_ones — שורה לכל תקופת אונס (לא ליום)
DROP TABLE `attendance_ones`;

CREATE TABLE `attendance_ones` (
  `id`                  INT(11)       NOT NULL AUTO_INCREMENT,
  `avreich_id`          INT(11)       NOT NULL,
  `seder_id`            INT(11)       NOT NULL,
  `ones_date`           DATE          NOT NULL,
  `ones_type`           ENUM('regular','partial') NOT NULL,
  `absent_from`         TIME          NOT NULL,
  `absent_to`           TIME          NOT NULL,
  `reason`              VARCHAR(250)  DEFAULT NULL,
  `status`              ENUM('pending','approved','rejected') NOT NULL DEFAULT 'pending',
  `form_submitted`      TINYINT(1)    NOT NULL DEFAULT 0,
  `reviewed_by`         INT(11)       DEFAULT NULL,
  `reviewed_at`         TIMESTAMP     NULL DEFAULT NULL,
  `source_method`       ENUM('phone','manual') NOT NULL DEFAULT 'manual',
  `authorized_phone_id` INT(11)       DEFAULT NULL,
  `reported_by`         INT(11)       DEFAULT NULL,
  `created_at`          TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at`          TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `updated_by`          INT(11)       DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `ix_ones_lookup`      (`avreich_id`, `seder_id`, `ones_date`),
  KEY `ix_ones_date`        (`ones_date`),
  KEY `ix_ones_open_form`   (`form_submitted`, `ones_date`),
  KEY `fk_ones_seder`       (`seder_id`),
  KEY `fk_ones_phone`       (`authorized_phone_id`),
  KEY `fk_ones_reported_by` (`reported_by`),
  KEY `fk_ones_reviewed_by` (`reviewed_by`),
  KEY `fk_ones_updated_by`  (`updated_by`),
  CONSTRAINT `fk_ones_avreich`     FOREIGN KEY (`avreich_id`)          REFERENCES `avreichim`(`id`)         ON DELETE CASCADE,
  CONSTRAINT `fk_ones_seder`       FOREIGN KEY (`seder_id`)            REFERENCES `sedarim`(`id`)            ON DELETE CASCADE,
  CONSTRAINT `fk_ones_phone`       FOREIGN KEY (`authorized_phone_id`) REFERENCES `authorized_phones`(`id`)  ON DELETE SET NULL,
  CONSTRAINT `fk_ones_reported_by` FOREIGN KEY (`reported_by`)         REFERENCES `users`(`id`)              ON DELETE SET NULL,
  CONSTRAINT `fk_ones_reviewed_by` FOREIGN KEY (`reviewed_by`)         REFERENCES `users`(`id`)              ON DELETE SET NULL,
  CONSTRAINT `fk_ones_updated_by`  FOREIGN KEY (`updated_by`)          REFERENCES `users`(`id`)              ON DELETE SET NULL,
  CONSTRAINT `chk_ones_time_range` CHECK (`absent_from` < `absent_to`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- 2. לוח זמני יום ההזכרה החודשי (semantics: "תוקף מהחודש הזה והלאה")
CREATE TABLE `ones_reminder_schedule` (
  `id`           INT(11)   NOT NULL AUTO_INCREMENT,
  `year`         SMALLINT  NOT NULL,
  `month`        TINYINT   NOT NULL,
  `reminder_day` TINYINT   NOT NULL,
  `note`         VARCHAR(250) DEFAULT NULL,
  `created_at`   TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at`   TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `updated_by`   INT(11)   DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_year_month` (`year`, `month`),
  KEY `fk_schedule_user` (`updated_by`),
  CONSTRAINT `fk_schedule_user` FOREIGN KEY (`updated_by`) REFERENCES `users`(`id`) ON DELETE SET NULL,
  CONSTRAINT `chk_month_valid` CHECK (`month` BETWEEN 1 AND 12),
  CONSTRAINT `chk_day_valid`   CHECK (`reminder_day` BETWEEN 1 AND 31)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

INSERT INTO `ones_reminder_schedule` (`year`, `month`, `reminder_day`, `note`)
VALUES (2026, 1, 25, 'ערך התחלתי');
```

### מבנה ה-DB ויחסיו

```mermaid
erDiagram
    avreichim ||--o{ attendance_ones : ""
    sedarim   ||--o{ attendance_ones : ""
    users     ||--o{ attendance_ones : "reviewed_by / reported_by / updated_by"
    authorized_phones ||--o{ attendance_ones : "authorized_phone_id"
    users ||--o{ ones_reminder_schedule : "updated_by"
    attendance_ones {
        int id PK
        int avreich_id FK
        int seder_id FK
        date ones_date
        enum ones_type "regular | partial"
        time absent_from
        time absent_to
        varchar reason
        enum status "pending|approved|rejected"
        tinyint form_submitted
        int reviewed_by FK
        timestamp reviewed_at
        enum source_method "phone|manual"
        int authorized_phone_id FK
        int reported_by FK
    }
    ones_reminder_schedule {
        int id PK
        smallint year
        tinyint month
        tinyint reminder_day
        varchar note
    }
```

### invariants שייאכפו ב-service (לא ב-DB)

1. **XOR ones_type:** באותו `(avreich_id, seder_id, ones_date)` אסור שתהיה גם רשומת `regular` וגם `partial`. אם נוסף `regular` → אסור שיהיו עוד רשומות; אם נוסף `partial` → אסור שתהיה רשומת `regular` קיימת. **כולל תקופות `rejected`** (נדחה `regular` תופס את כל הסדר).
2. **חוסר חפיפה בין תקופות:** שתי תקופות `partial` של אותו אברך/סדר/יום אסור שיחפפו בשעות - **כולל `rejected`**.
3. **חוסר חפיפה ones↔attendance:** תקופת אונס לא יכולה לחפוף לזוג `(entry,exit)` קיים מאותו אברך/סדר/יום, ולהיפך - **כולל `rejected`**. לשחרר משבצת = מחיקה או עריכת טווח.
4. **טווח הסדר:** `absent_from ≥ seder.start_time AND absent_to ≤ seder.end_time`.
5. **איפוס סטטוס:** עדכון של `ones_type`, `absent_from`, `absent_to`, או `reason` → `status='pending', reviewed_by=NULL, reviewed_at=NULL`. עדכון של `form_submitted` בלבד → לא משנה סטטוס.
6. **ENUM לבדיקה ב-PATCH:** `status` חייב להיות `'approved'` או `'rejected'` בלבד; `form_submitted` boolean.
7. **ציר "נחשב-כ" (לא חפיפה):** `rejected` מסונן רק בחישוב `displayStatus` / סיכום / תזכורות - נדחה = חיסור, מצב-סופי. ראה [`attendance-ones-logic.md`](../attendance-ones-logic.md) §0.

### שאילתת תזכורת חודשית למערכת הטלפון

יום הזכרה אפקטיבי לחודש נוכחי:

```sql
SELECT reminder_day
FROM ones_reminder_schedule
WHERE (year < ?) OR (year = ? AND month <= ?)
ORDER BY year DESC, month DESC
LIMIT 1;
```

(שלוש פעמים אותו ערך: `YEAR(CURDATE())`, `YEAR(CURDATE())`, `MONTH(CURDATE())`.)

אברכים שצריכים תזכורת היום (אם `DAY(CURDATE()) >= effective_reminder_day`):

```sql
SELECT DISTINCT a.id, a.first_name, a.last_name, a.phone
FROM attendance_ones o
JOIN avreichim a ON a.id = o.avreich_id
WHERE o.form_submitted = 0
  AND o.status != 'rejected'
  AND o.ones_date < CURDATE()
  AND o.ones_date >= DATE_FORMAT(CURDATE(), '%Y-%m-01');
```

(האינדקס `ix_ones_open_form` תומך בשאילתה.)

### סטטוס: ✅ בוצע ב-phpMyAdmin

> הערה: `chk_day_valid` הורץ עם `BETWEEN 1 AND 31` (במקום 28 המתוכנן — לאפשר חודשים עם 29/30/31 ימים).

---

## שלב 2 — Server

### Endpoints חדשים / משתנים

| Method | Path | Auth | תיאור |
|--------|------|------|-------|
| `GET`    | `/api/attendance?date=&seder_id=` | ✓ | קיים — שדה `ones` בכל שורה הופך למערך של תקופות (במקום אובייקט יחיד); ראה schema למטה |
| `POST`   | `/api/attendance/ones`    | ✓ | משתנה — Body: `{ avreich_id, seder_id, date, ones_type, absent_from, absent_to, reason? }`. מחזיר `201 { id }`. אכיפת כל ה-invariants. |
| `PATCH`  | `/api/attendance/ones/:id` | ✓ | חדש — עדכון תקופה קיימת. Body חלקי: כל אחד מ-`ones_type`, `absent_from`, `absent_to`, `reason`, `status`, `form_submitted`. עדכון לוגי + איפוס סטטוס לפי הכללים. |
| `DELETE` | `/api/attendance/ones/:id` | ✓ | משתנה — מחיקת תקופה ספציפית לפי id (במקום הזוגית הישנה לפי avreich+seder+date). מחזיר `204`. |
| `DELETE` | `/api/attendance/ones`    | — | **בוטל** — הוחלף ב-DELETE לפי id |
| `POST`   | `/api/attendance`          | ✓ | קיים — יוסיף בדיקת חפיפת ones לפני יצירת זוג. שגיאה: `409 ONES_OVERLAPS_ATTENDANCE`. |
| `PUT`    | `/api/attendance/pairs/:entryId` | ✓ | קיים — אותה בדיקה כמו POST attendance. |
| `GET`    | `/api/ones-reminder-schedule` | ✓ | חדש — רשימת כל הרשומות, ממוין לפי year/month DESC. |
| `POST`   | `/api/ones-reminder-schedule` | ✓ | חדש — Body: `{ year, month, reminder_day, note? }`. UPSERT לפי `(year, month)`. |
| `DELETE` | `/api/ones-reminder-schedule/:id` | ✓ | חדש — מחיקת רשומה ספציפית. |

> לעדכן גם ב-`.cursor/rules/project-overview.mdc` אחרי מימוש.

### Response shape של `GET /api/attendance` (שדה `ones` לכל שורה)

```ts
ones: {
  periods: Array<{
    id: number,
    ones_type: 'regular' | 'partial',
    absent_from: string,    // "09:00:00"
    absent_to: string,      // "10:30:00"
    reason: string | null,
    status: 'pending' | 'approved' | 'rejected',
    form_submitted: boolean,
    source_method: 'phone' | 'manual',
    reported_at: string,    // created_at
    reported_by_name: string | null,
    phone_label: string | null,
    reviewed_by_name: string | null,
    reviewed_at: string | null,
  }>
} | null  // null אם אין כלל אונסים לאברך באותו יום/סדר
```

### חישוב `row.status` ב-service

```js
const periods = ones?.periods ?? [];
const activePeriods = periods.filter(p => p.status !== 'rejected');
const hasRegular = activePeriods.some(p => p.ones_type === 'regular');
const hasPartial = activePeriods.some(p => p.ones_type === 'partial');

let displayStatus;
if (hasRegular)      displayStatus = 'ones_regular';
else if (hasPartial) displayStatus = 'ones_partial';
else                 displayStatus = flags.status;  // absent/partial/present
```

### קבצים שמשתנים

- `server/repositories/attendance.repository.js`:
  - `findOnesByDateAndSeder` → מחזיר את כל השדות החדשים + JOIN ל-reviewer.
  - `upsertOnes` → מוחלף ב-`createOnes(payload)` + `updateOnesById(id, patch)` (אין יותר UPSERT כי אותו אברך יכול להיות עם כמה תקופות).
  - `deleteOnes` → `deleteOnesById(id)`.
  - חדש: `findOnesPeriodsForKey(avreichId, sederId, date)` — לבדיקות חפיפה ב-service.
- `server/services/attendance.service.js`:
  - `reportOnes` → אוכף את כל ה-invariants (XOR, חפיפת תקופות, חפיפה עם attendance, טווח סדר).
  - `updateOnesPeriod` → חדש; מקבל `id` + patch, אוכף איפוס סטטוס.
  - `deleteOnesPeriod` → חדש.
  - `getByDateAndSeder` → קבוצת תקופות לכל אברך, חישוב `displayStatus` חדש.
  - לוגיקת חפיפה: function משותף `intervalsOverlap` + helper `findOverlap(periodTimes, sessionPairs, otherPeriods)`.
- `server/controllers/attendance.controller.js` — handler חדש `patchOnes`, `deleteOnesById`.
- `server/routes/attendance.router.js` — `PATCH /ones/:id`, `DELETE /ones/:id`. הסרת `DELETE /ones`.
- `server/repositories/ones-reminder-schedule.repository.js` — חדש.
- `server/services/ones-reminder-schedule.service.js` — חדש; מימוש "תוקף מהחודש הזה והלאה" + helper `getEffectiveReminderDay(year, month)`.
- `server/controllers/ones-reminder-schedule.controller.js` — חדש.
- `server/routes/ones-reminder-schedule.router.js` — חדש.
- `server/app.js` — mount `/api/ones-reminder-schedule`.

### לוגיקה / כללי עסק (סיכום)

- POST/PATCH ones מבצע סדרת בדיקות בטרנזקציה (לפחות ברמת `START TRANSACTION`):
  1. שליפת seder times — ולידציית טווח.
  2. שליפת תקופות קיימות לאותו `(avreich, seder, date)` — בדיקת XOR + חפיפת תקופות.
  3. שליפת sessions+events לאותו `(avreich, seder, date)` — בדיקת חפיפה ones↔attendance.
  4. INSERT/UPDATE.
- POST/PUT attendance pair מבצע את אותה בדיקת חפיפה ones↔attendance (סעיף 3 בלבד).
- שגיאות עסקיות (codes ב-`AppError`):
  - `409 CONFLICT_ONES_TYPE` — XOR נשבר.
  - `409 OVERLAPPING_PERIODS` — חפיפת תקופות.
  - `409 ONES_OVERLAPS_ATTENDANCE` — חפיפת ones↔attendance.
  - `400 OUT_OF_SEDER_RANGE` — מחוץ לטווח הסדר.
  - `400 INVALID_TIME_RANGE` — `absent_from >= absent_to`.

### סטטוס: ✅ בוצע

**שינויים בביצוע לעומת התכנון:**
- `findEntryEventById` הורחב לכלול `s.avreich_id` (נדרש לבדיקת ones↔attendance ב-`updatePair`).
- `normalizedPatch` ב-`updateOnesPeriod` — נרמול `absent_from`/`absent_to` לפני השוואת `dataChanged`, למניעת איפוס מיותר של סטטוס כאשר הקליינט שולח "HH:MM" ו-DB מחזיר "HH:MM:SS".
- `checkAttendanceOnesOverlap` — helper פרטי ב-service במקום inline code, לשיתוף בין `addPair` ו-`updatePair`.

---

## שלב 3 — Client

### קבצים שמשתנים

| קובץ | סוג שינוי |
|------|-----------|
| `src/types/attendance.type.ts` | `AttendanceRow.status` מוסיף `ones_regular`\|`ones_partial` (מסיר `ones`); `OnesInfo` הופך ל-`{ periods: OnesPeriod[] }`; `OnesPeriod` חדש עם כל השדות; `ReportOnesPayload` כולל `ones_type`, `absent_from`, `absent_to`; `UpdateOnesPayload` חדש |
| `src/api/attendanceApi.ts` | `reportOnes` משתנה ל-payload חדש; `updateOnes(id, patch)` חדש; `deleteOnes(id)` חדש |
| `src/react-query/attendance/attendance.mutations.ts` | `useReportOnesMutation` מתעדכן; `useUpdateOnesMutation`, `useDeleteOnesMutation` חדשים |
| `src/pages/AttendancePage.tsx` | העברת mutations חדשים ל-`OnesModal` |
| `src/components/attendance/OnesModal.tsx` | עיצוב מחדש — רשימת תקופות + form ליצירה/עריכה (RHF), badge סטטוס, checkbox טופס, כפתורי אישור/דחייה inline, כפתור מחיקה לתקופה |
| `src/components/attendance/AttendanceTable.tsx` | pill dual-color (`ones_regular`=sky, `ones_partial`=violet); badge ירוק/אדום/אפור על ה-pill לפי סטטוסי כל התקופות; אם כל התקופות נדחו — חזרה ל-`absent`/`partial` |
| `src/components/attendance/AttendanceRowDetailModal.tsx` | רשימת תקופות עם כל השדות (סוג, שעות, סיבה, סטטוס, מי אישר, האם הטופס הוגש) |
| `src/api/onesReminderScheduleApi.ts` | חדש — `getReminderSchedule()`, `upsertReminderSchedule()`, `deleteReminderSchedule()` |
| `src/react-query/ones-reminder-schedule/` | חדש — keys, queries, mutations |
| `src/components/management/OnesReminderSchedule.tsx` | חדש — טבלת year/month/reminder_day, RHF להוספה/עריכה |
| `src/pages/ManagementPage.tsx` | הוספת `OnesReminderSchedule` |

### הערות מימוש

- `OnesModal` עכשיו עם state פנימי `editingPeriodId | 'new' | null` כדי לנהל יצירה/עריכה של תקופה אחת בכל פעם.
- toggle `ones_type` חסום אם כבר יש תקופה אחת מהסוג הנגדי בקאש (XOR client-side, אבל גם השרת אוכף).
- שדות `absent_from`/`absent_to` עם ולידציה: בתוך `[seder.start_time, seder.end_time]`, `from < to`. אינפוטים מסוג `time`.
- חפיפה: client לא בודק (השרת בודק ומחזיר 409). מציג שגיאה ב-`OnesModal`.
- כפתורי אישור/דחייה: `InlineConfirmDelete`-style, ירוק לאישור, אדום לדחייה.
- `OnesReminderSchedule`: שדה `note` אופציונלי, מציג "אפקטיבי לחודש X" עבור הרשומה הרלוונטית לחודש הנוכחי (badge).

### סטטוס: ✅ בוצע

---

## שלב 4 — UX/UI

### `OnesModal` — מעוצב מחדש

**מבנה (חלוקה ל-3 אזורים):**

1. **כותרת:** שם אברך + תאריך + סדר + מס' תקופות פעילות.
2. **רשימת תקופות (cards):** כל תקופה מוצגת ככרטיס:
   - סוג (badge: רגיל=כחול, חלקי=סגול)
   - טווח שעות (`09:00 — 10:30`, או "כל הסדר" עבור regular)
   - סיבה (text, ניתן לעריכה inline)
   - סטטוס (badge: ממתין=אפור, אושר=ירוק, נדחה=אדום)
   - checkbox "טופס נמסר"
   - כפתורי "אשר" / "דחה" (אם pending) או "ערוך" / "מחק"
3. **טופס יצירה (תחתית):** "הוסף תקופה חדשה" — toggle רגיל/חלקי, שני שדות time (לא מוצגים ב-regular).

**Edge cases:**

- אם יש כבר תקופת `regular` → טופס היצירה חסום עם הודעה "אברך מסומן כהיעדרות מלאה — מחק קודם כדי להוסיף תקופה חלקית".
- אם יש תקופות `partial` → ב-toggle, "רגיל" disabled עם tooltip "כבר יש תקופות חלקיות".
- חפיפה (השרת מחזיר 409) → toast אדום עם הודעת השרת.

### עמודת אונס בטבלה

- אין תקופות → pill עם מסגרת בלבד (כמו היום).
- כל התקופות הפעילות `regular` → pill **sky** מלא + אות "ר".
- כל התקופות הפעילות `partial` → pill **violet** מלא + אות "ח" (אם יש מספר תקופות, badge מספרי קטן בפינה: "2").
- badge עיגולי בפינת ה-pill לפי סיכום סטטוסי התקופות:
  - כולן approved → ירוק
  - כולן pending → אפור
  - חלקן rejected → צהוב מעורב (עם tooltip מפרט)
  - כולן rejected → ה-pill חוזר לשורה הרגילה (`absent`/`partial`)

### `/management` — קטע חדש "לוח זמני הזכרה"

- טבלה: שנה / חודש / יום / הערה / כפתורי עריכה+מחיקה.
- שורה "אפקטיבי לחודש זה" מודגשת.
- כפתור "הוסף שינוי" → modal עם year+month+day+note.

### Edge cases ומצבי שגיאה

- ניסיון לאשר/לדחות תקופה שכבר אושרה/נדחתה → השרת מחזיר 200 (idempotent) — אין שינוי DB אם הסטטוס כבר זהה.
- עדכון `reason` של תקופה approved → status חוזר ל-pending, UI מתעדכן.
- מחיקת התקופה האחרונה לאברך → השדה `ones` ב-API response חוזר ל-null, השורה חוזרת ל-`flags.status`.
- דיווח כניסה/יציאה שחופפת לאונס → 409, toast "האונס שכבר דווח חופף לזמן הזה".

### סטטוס: ✅ בוצע

---

## קריטריוני קבלה

- [ ] ניתן לדווח אונס regular דרך `OnesModal` (טווח אוטומטי = כל הסדר).
- [ ] ניתן לדווח אונס partial עם `absent_from`/`absent_to` בטווח הסדר.
- [ ] ניתן להוסיף 2+ תקופות `partial` באותו יום, כל אחת עם סיבה/סטטוס/טופס משלה.
- [ ] שורה עם תקופה `regular` פעילה (לא נדחתה) מציגה `ones_regular`.
- [ ] שורה עם רק תקופות `partial` פעילות מציגה `ones_partial`.
- [ ] שורה עם רק תקופות נדחות חוזרת ל-`absent`/`partial` הממוחשב.
- [ ] מנהל יכול לסמן "טופס נמסר" לכל תקופה בנפרד.
- [ ] מנהל יכול לאשר/לדחות כל תקופה בנפרד.
- [ ] עדכון של תקופה approved (ב-`reason`/שעות/סוג) מחזיר את הסטטוס ל-pending.
- [ ] חפיפת תקופות נדחית עם 409 ברורה.
- [ ] חפיפת ones↔attendance נדחית עם 409 ברורה (גם בעת ניסיון להוסיף ones על זמן שיש בו session, וגם להפך).
- [ ] מחוץ לטווח הסדר נדחה עם 400.
- [ ] עמוד `/management` מציג את הלוח, מאפשר הוספה/עריכה/מחיקה.
- [ ] השאילתה לחישוב יום הזכרה אפקטיבי לחודש נוכחי מחזירה את הערך הנכון (latest year+month <= current).

---

## יומן שינויים

| תאריך | שלב | תיאור |
|-------|-----|-------|
| 2026-05-06 | תכנון | תכנון ראשוני — Phase 0 + Phase 1 (form per-day, רשומה אחת ליום) |
| 2026-05-07 | תכנון מחדש | אחרי שאלות הכוונה: עברנו למודל "שורה לכל תקופה" (form per-period); הוסף `absent_from`/`absent_to`; אכיפת invariants ב-service (XOR, חפיפות, טווח סדר); הוחלף `system_settings` ב-`ones_reminder_schedule` עם semantics של "תוקף מהיום הזה והלאה" |
| 2026-05-07 | DB ✅ | הורץ ב-phpMyAdmin. שינוי: `chk_day_valid` → `BETWEEN 1 AND 31` |
| 2026-05-10 | Client ✅ | שלב 3+4 מומשו: עדכון types/API/react-query; `OnesStatusBadge` (ones_regular/ones_partial) ב-`AttendanceTable`; `OnesPeriodForm` + `OnesPeriodCard` + עיצוב מחדש `OnesModal`; עדכון `AttendancePage` + `AttendanceRowDetailModal`; `Tabs` גנרי ב-`components/ui`; `OnesReminderSchedule` + עדכון `ManagementPage` לטאבים |
| 2026-05-11 | Refactor | ריפקטור ארכיטקטוני לפיצ'ר Attendance (כולל ones): `OnesModal`/`OnesPeriodCard`/`OnesPeriodForm` הועברו ל-`components/attendance/ones-modal/`; הוצאת `OnesTypeToggle` כקומפוננטה נפרדת; constants → `constants/onesType.ts`, `constants/onesStatus.ts`; helpers → `utils/attendanceHelpers.ts` (`formatOnesTimeRange`, `computeExistingOnesType`); hook חדש `hooks/useOnesPeriodActions.ts` (עם `try/catch` ו-`toApiError`) מחליף את ה-handlers הכפולים שהיו ב-`OnesPeriodCard`; שימוש ב-`FormError`/`FormFooter`/`formInputClass` המשותפים ב-`OnesPeriodForm`. ראה גם הערה כללית ב-`docs/PRODUCT.md` ("נוכחות — ריפקטור ארכיטקטוני"). |
| 2026-07-12 | כלל תפוסה | אונס `rejected` תופס משבצת-זמן: הוסר סינון `rejected` מ-`checkAttendanceOnesOverlap` / `assertOnesInvariants` (שרת) ומ-`occupiedIntervals` / `computeSuggestedExit` / טיימליין (לקוח). סטטוס יומי/סיכום/תזכורות ללא שינוי (נדחה = חיסור). מקור-אמת: [`attendance-ones-logic.md`](../attendance-ones-logic.md) §0. |
