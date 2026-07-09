# השבתת אברכים (Soft Deactivation)

> עודכן לאחרונה: 2026-05-31

## סטטוס כללי

| שלב | סטטוס |
|-----|--------|
| 0 — Intake | ✅ הושלם (שיחת Ask + שאלות הכוונה) |
| 1 — Master Plan | ✅ הושלם (28.5.2026) — מסמך זה |
| 2 — DB | ✅ הושלם (28.5.2026) — phpMyAdmin, smoke test; dumps: `kolel.sql`, `kolel-xampp.sql`. ⚠️ נותר `DROP COLUMN is_active` (ראה 2.6) |
| 3 — Server | ✅ הושלם (29.5.2026) — smoke tests; **תוספות 31.5:** `effective_period_*`, `POST /:id/cancel-activation`, `server/utils/validity.js` |
| 4 — Client | ✅ הושלם (31.5.2026) — רשימה + דף סדר + מודלים + 4 מצבים; **נדחה:** דף פרטים (`AvreichDetailPage`) |
| 5 — UX/UI | ✅ הושלם (31.5.2026) — רשימה/סדר; **נדחה:** דף פרטים + `AvreichActivityHistory` |

> **שינוי תכנוני מהותי בשלב Server:** `is_active` **אינו עוד עמודה** ב-`avreichim` אלא **שדה נגזר** (derived) מ-`avreich_active_periods`. מקור אמת יחיד = הטבלה. הגבול **inclusive**: ביום ההשבתה (`valid_to == today`) האברך **עדיין פעיל**; רק מ-`valid_to + 1` הוא לא פעיל. אותו כלל חל גם על השבתה עתידית.

## מטרה עסקית

כיום, מחיקת אברך מדף **אברכים** (`DELETE /api/avreichim/:id`) מבצעת **מחיקה פיזית** מטבלת `avreichim` עם `ON DELETE CASCADE` — כל השיוכים לסדרים, נוכחות, אונסים ודיווחי בונוסים נמחקים לנצח. זה סותר את פיצ'ר [היסטוריית שיוך](assignment-history.md) ואת הצורך התפעולי לשמור תיעוד.

**הפיצ'ר הזה** מחליף "מחיקה" ב**השבתה רכה**: האברך נשאר ב-DB, היסטוריית נוכחות/בונוסים/שיוכים נשמרת, דוחות עבר ממשיכים להציג אותו, ומכאן והלאה הוא לא פעיל במערכת (לא ברשימות פעילות, לא שיוך חדש, לא דיווחים לתקופות שאחרי ההשבתה).

**משתמש יעד:** מנהל הכולל.

## שלבים רלוונטיים לפיצ'ר זה

- [x] שלב 0 — Intake
- [x] שלב 1 — Master Plan
- [x] שלב 2 — DB
- [x] שלב 3 — Server
- [x] שלב 4 — Client (רשימה + סדר; דף פרטים **נדחה**)
- [x] שלב 5 — UX/UI (רשימה + סדר; דף פרטים **נדחה**)

## In Scope / Out of Scope

**בפנים:**
- טבלה חדשה `avreich_active_periods` (דפוס זהה ל-`avreich_sedarim`)
- ~~`is_active` ב-`avreichim` נשאר כ-cache מנורמל~~ → **שונה במימוש:** `is_active` הוא **שדה נגזר** מ-`avreich_active_periods` (אין עמודה; מקור אמת יחיד = הטבלה)
- שינוי `DELETE /api/avreichim/:id` → השבתה רכה (לא מחיקה פיזית)
- `POST /api/avreichim/:id/reactivate` — הפעלה מחדש פשוטה
- סגירת כל שיוכים פעילים (`valid_to IS NULL`) + מחיקת שיוכים עתידיים (`valid_from > deactivated_at`)
- שינוי FK מ-`ON DELETE CASCADE` ל-`ON DELETE RESTRICT` על כל הטבלאות שמצביעות ל-`avreichim`
- תיקון שאילתות נוכחות — הסרת `AND a.is_active = 1`, בדיקת פעילות לפי תאריך דרך `avreich_active_periods`
- ולידציות: חסימת פעולות חדשות מחוץ לתקופות פעילות; דיווחים רטרואקטיביים מותרים בתוך תקופה
- ולידציית `deactivated_at` בעבר — בדיקת קונפליקטים עם נוכחות/אונסים/שיוכים/בונוסים
- Client: מודל השבתה, toggle "כולל לא פעילים", תג 4-מצבי, דף אברך read-only + הפעלה מחדש (**דף פרטים — נדחה, ראה Deferred**)
- מיגרציה: שורת תקופה לכל אברך קיים עם `is_active=1`

**בחוץ (לא בפיצ'ר זה):**
- מנוע IVR / זיהוי טלפון של אברך (לא קיים בקוד היום; `is_active` נגזר מוכן לעתיד)
- מערכת תזכורות (`reminders-system`) — לא נוגעת בנתוני אברך
- `deactivation_reason` (שדה סיבה חופשית)
- טבלת `avreich_status_log` נפרדת (אם יידרש בעתיד — ניתן להוסיף)
- שחזור אוטומטי של שיוכים לסדרים בהפעלה מחדש / ביטול השבתה (המנהל משייך ידנית דרך דף סדר)
- עדכון `kolel.sql` ישירות (רק SQL להרצה ב-phpMyAdmin)
- **דף פרטים (`AvreichDetailPage`) + היסטוריית פעילות (`AvreichActivityHistory`)** — נדחו במפורש (31.5.2026)
- **שיוך מראש לסדר לאברך עתידי** — follow-up (חסום ע"י `assertAvreichActive`)
- **"עריכת תאריך השבתה" בלחיצה אחת** — follow-up (workaround: בטל השבתה → השבת מחדש; endpoint ייעודי עתידי)

## שאלות פתוחות + החלטות שאושרו

| נושא | החלטה | תאריך |
|------|--------|-------|
| מחיקה פיזית | אסור — תמיד השבתה רכה | 2026-05-28 |
| מודל נתונים | טבלה `avreich_active_periods` עם `valid_from`, `valid_to`, `deactivated_by` | 2026-05-28 |
| ~~`is_active`~~ | ~~נשאר ב-`avreichim` כ-cache~~ → **שונה:** `is_active` **שדה נגזר** מ-`avreich_active_periods` דרך `EXISTS`; אין עמודה ב-`avreichim` (תימחק ב-`DROP COLUMN`) | 2026-05-29 |
| גבול פעילות (`is_active`) | **inclusive** — `valid_from <= today AND (valid_to IS NULL OR valid_to >= today)`. יום ההשבתה עצמו עדיין פעיל; לא-פעיל רק מ-`valid_to+1` | 2026-05-29 |
| תאריך השבתה/הפעלה עתידי | **מותר** — השבתה ל-`valid_to` עתידי = פעיל עד אותו יום ועד בכלל; אותה סמנטיקת גבול כמו השבתה היום | 2026-05-29 |
| FK CASCADE | כל FK של `avreich_id` → `ON DELETE RESTRICT` | 2026-05-28 |
| API השבתה | `DELETE /api/avreichim/:id` עם משמעות חדשה (soft) | 2026-05-28 |
| API הפעלה | `POST /api/avreichim/:id/reactivate` (חדש) | 2026-05-28 |
| הפעלה מחדש | פשוטה — שורת תקופה חדשה (`valid_to IS NULL`); שיוכים ידנית. חסומה כל עוד האברך פעיל; מותרת מ-`valid_to+1` (בדיקת חפיפה `findPeriodOverlappingWithOpenFrom`) | 2026-05-29 |
| תאריך השבתה | ניתן לעריכה במודל (ברירת מחדל היום); ולידציית קונפליקטים בעבר | 2026-05-28 |
| תצוגת לא פעילים | צ'יפ/טוגל "כולל לא פעילים" (כמו בשיוך לסדר) | 2026-05-28 |
| עריכת לא פעיל | View only — לעריכה צריך להפעיל מחדש | 2026-05-28 |
| דיווחים רטרואקטיביים | מותר רק לתקופה שהיה פעיל (יומי/אונס לפי תאריך; שבועי/חודשי אם תקופת הבונוס חופפת לפחות יום אחד) | 2026-05-28 |
| שיוכים עתידיים בהשבתה | נמחקים (`DELETE WHERE valid_from > deactivated_at`) | 2026-05-28 |
| מיגרציה `valid_from` | `2020-01-01` לכל אברך עם `is_active=1` (עקבי עם היסטוריית שיוך) | 2026-05-28 |
| מודל אישור UI | מודל מסודר (לא `window.confirm`) עם הסבר + date picker | 2026-05-28 |
| תזכורות טלפון | לא רלוונטי — אברך לא פעיל לא מתקשר בכל מקרה | 2026-05-28 |

---

## רקע — מצב נוכחי (לפני הפיצ'ר)

| פעולה | Endpoint | מנגנון היום | היסטוריה |
|--------|----------|-------------|----------|
| מחיקה מהכולל | `DELETE /api/avreichim/:id` | `DELETE FROM avreichim` + CASCADE | **נמחקת** |
| הסרה מסדר | `DELETE /api/sedarim/:id/avreichim/:avreichId` | `UPDATE valid_to` (soft) | **נשמרת** |

**CASCADE היום** (מ-`kolel.sql`): `attendance_ones`, `attendance_sessions`, `avreich_bonus_reports`, `avreich_sedarim`.

**סינון `is_active` היום** (רק ב-2 שאילתות):
- `server/repositories/attendance.repository.js` — `findAssignedWithSessions` (שורה 12)
- `server/repositories/attendance.repository.js` — `findSessionsInRange` (שורה 446)

אם רק נעביר ל-`is_active=0` **בלי** לתקן — אברך מושבת ייעלם מדוחות עבר.

---

## שלב 2 — DB

### שינויים (SQL להריץ ב-phpMyAdmin)

#### 2.1 יצירת טבלת תקופות פעילות

```sql
CREATE TABLE `avreich_active_periods` (
  `id` int NOT NULL AUTO_INCREMENT,
  `avreich_id` int NOT NULL,
  `valid_from` date NOT NULL,
  `valid_to` date DEFAULT NULL,
  `deactivated_by` int DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_avreich_period` (`avreich_id`, `valid_from`),
  KEY `idx_avreich_active_lookup` (`avreich_id`, `valid_from`, `valid_to`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
```

```sql
ALTER TABLE `avreich_active_periods`
  ADD CONSTRAINT `fk_avreich_active_periods_avreich`
    FOREIGN KEY (`avreich_id`) REFERENCES `avreichim` (`id`) ON DELETE RESTRICT,
  ADD CONSTRAINT `fk_avreich_active_periods_deactivated_by`
    FOREIGN KEY (`deactivated_by`) REFERENCES `users` (`id`) ON DELETE SET NULL;
```

**מודל:**
- `valid_to IS NULL` = תקופה **פתוחה** (לא נקבע לה תאריך השבתה). תנאי מקדים ל-deactivate.
- `deactivated_by` = מי ביצע השבתה (רק על שורה שנסגרה)
- תאריכי גבול **inclusive**: `valid_from <= date <= valid_to` (או `valid_to IS NULL`)

**הבחנה חשובה בין שתי שאלות (התבססה בשלב Server):**
| שאלה | פרדיקט | שימוש |
|------|--------|-------|
| "האם האברך פעיל בתאריך X?" (`is_active`, דיווח רטרואקטיבי, דוחות) | `valid_from <= X AND (valid_to IS NULL OR valid_to >= X)` (inclusive) | `is_active` נגזר, `findPeriodContainingDate`, קריאות attendance |
| "האם יש תקופה **פתוחה** לסגירה?" (תנאי מקדים ל-deactivate) | `valid_to IS NULL AND valid_from <= today` | `findCurrentPeriod` |

> שתי השאלות שונות במהותן: אברך שהושבת היום מוצג כ**פעיל** (גבול inclusive) אך **אין לו תקופה פתוחה** (השבתה כבר נרשמה) → השבתה כפולה תיחסם ב-`AVREICH_ALREADY_INACTIVE`.

#### 2.2 שינוי FK — CASCADE → RESTRICT

MySQL דורש להסיר ולהוסיף מחדש. סדר מומלץ:

```sql
-- attendance_ones
ALTER TABLE `attendance_ones` DROP FOREIGN KEY `fk_ones_avreich`;
ALTER TABLE `attendance_ones`
  ADD CONSTRAINT `fk_ones_avreich`
    FOREIGN KEY (`avreich_id`) REFERENCES `avreichim` (`id`) ON DELETE RESTRICT;

-- attendance_sessions
ALTER TABLE `attendance_sessions` DROP FOREIGN KEY `fk_attendance_sessions_avreich`;
ALTER TABLE `attendance_sessions`
  ADD CONSTRAINT `fk_attendance_sessions_avreich`
    FOREIGN KEY (`avreich_id`) REFERENCES `avreichim` (`id`) ON DELETE RESTRICT;

-- avreich_bonus_reports
ALTER TABLE `avreich_bonus_reports` DROP FOREIGN KEY `fk_bonus_reports_avreich`;
ALTER TABLE `avreich_bonus_reports`
  ADD CONSTRAINT `fk_bonus_reports_avreich`
    FOREIGN KEY (`avreich_id`) REFERENCES `avreichim` (`id`) ON DELETE RESTRICT;

-- avreich_sedarim
ALTER TABLE `avreich_sedarim` DROP FOREIGN KEY `fk_avreich_sedarim_avreich`;
ALTER TABLE `avreich_sedarim`
  ADD CONSTRAINT `fk_avreich_sedarim_avreich`
    FOREIGN KEY (`avreich_id`) REFERENCES `avreichim` (`id`) ON DELETE RESTRICT;
```

#### 2.3 בדיקה לפני מיגרציה

```sql
-- כמה אברכים פעילים יקבלו שורת תקופה
SELECT COUNT(*) AS active_avreichim FROM avreichim WHERE is_active = 1;

-- האם כבר יש שורות בטבלה החדשה (אמור להיות 0 לפני מיגרציה)
SELECT COUNT(*) AS existing_periods FROM avreich_active_periods;
```

#### 2.4 מיגרציית נתונים — תקופה ראשונה לכל אברך פעיל

```sql
INSERT INTO avreich_active_periods (avreich_id, valid_from, valid_to, deactivated_by)
SELECT id, '2020-01-01', NULL, NULL
FROM avreichim
WHERE is_active = 1;
```

#### 2.5 בדיקה אחרי מיגרציה

```sql
-- לכל אברך פעיל — בדיוק שורת תקופה אחת פתוחה
SELECT a.id, a.is_active, COUNT(p.id) AS period_count,
       SUM(CASE WHEN p.valid_to IS NULL THEN 1 ELSE 0 END) AS open_periods
FROM avreichim a
LEFT JOIN avreich_active_periods p ON p.avreich_id = a.id
WHERE a.is_active = 1
GROUP BY a.id, a.is_active
HAVING open_periods != 1 OR period_count = 0;

-- אמור להחזיר 0 שורות
```

```sql
-- אברכים עם is_active=0 שלא קיבלו תקופה (אם יש כאלה — לטפל ידנית)
SELECT id, first_name, last_name FROM avreichim
WHERE is_active = 0
  AND id NOT IN (SELECT avreich_id FROM avreich_active_periods);
```

#### 2.6 ⚠️ פעולה אחרונה (ממתינה) — הסרת עמודת `is_active`

הקוד בשלב Server **כבר לא תלוי** ב-`avreichim.is_active` (SELECT עם רשימת עמודות מפורשת, `is_active` נגזר מ-`avreich_active_periods`). יש להריץ ב-phpMyAdmin **אחרי גיבוי**:

```sql
-- 1. תקופה סגורה לאברכים שהיו is_active=0 וללא תקופה (שימור היסטוריה)
INSERT INTO avreich_active_periods (avreich_id, valid_from, valid_to, deactivated_by)
SELECT id, '2020-01-01', '2020-01-01', NULL
FROM avreichim WHERE is_active = 0
  AND id NOT IN (SELECT avreich_id FROM avreich_active_periods);

-- 2. הסרת העמודה הישנה
ALTER TABLE avreichim DROP COLUMN is_active;
```

> יש להריץ את ה-SQL ב-phpMyAdmin ולאשר "בוצע".

### סטטוס: ✅ הושלם (28.5.2026) — למעט `DROP COLUMN is_active` (סעיף 2.6, ממתין)

- טבלה `avreich_active_periods` + מיגרציה (`valid_from = 2020-01-01`) — אושרו מספרים שווים (פעילים = תקופות פתוחות)
- 4 FK ל-`avreichim` → `ON DELETE RESTRICT` (`attendance_ones`, `attendance_sessions`, `avreich_bonus_reports`, `avreich_sedarim`)
- Smoke test: `DELETE` על אברך פעיל → שגיאה 1451
- Dumps מסונכרנים: `kolel.sql`, `kolel-xampp.sql`

**מוכן לשלב Server.**

---

## שלב 3 — Server

### Endpoints חדשים / משתנים

| Method | Path | Auth | תיאור |
|--------|------|------|-------|
| `DELETE` | `/api/avreichim/:id` | ✓ | **משתנה** — השבתה רכה. Body: `{ deactivated_at?: "YYYY-MM-DD" }` (ברירת מחדל היום). מחזיר `200 { deactivated_at, closed_assignments, deleted_future_assignments }` |
| `POST` | `/api/avreichim/:id/reactivate` | ✓ | **חדש** — הפעלה מחדש. Body: `{ valid_from?: "YYYY-MM-DD" }` (ברירת מחדל היום). מחזיר `201 { valid_from }`. שגיאות: `AVREICH_NOT_INACTIVE` / `REACTIVATE_DATE_OVERLAP` |
| `POST` | `/api/avreichim/:id/cancel-deactivation` | ✓ | ביטול השבתה מתוזמנת/היום. פותח מחדש את התקופה הנוכחית (`valid_to=NULL, deactivated_by=NULL`). תקף רק כש-`effective_period_valid_to != null`. **לא** משחזר שיוכי סדרים. מחזיר `200 { valid_from }`. שגיאה: `NO_SCHEDULED_DEACTIVATION` |
| `POST` | `/api/avreichim/:id/cancel-activation` | ✓ | **חדש (31.5)** — ביטול הפעלה עתידית. מוחק תקופה עם `valid_from > today`. מחזיר `200 { canceled: true }`. שגיאה: `NO_FUTURE_ACTIVATION` |
| `GET` | `/api/avreichim` | ✓ | **משתנה** — ברירת מחדל **NOT_ENDED** (פעיל + פעיל-עד + **עתידי**; רק `ended` מוסתר). query `?include_inactive=true` לכל האברכים כולל ended. כל שורה: `is_active` נגזר + `effective_period_valid_from`/`effective_period_valid_to` |
| `GET` | `/api/avreichim/:id` | ✓ | **משתנה** — מחזיר גם ended; כולל `is_active` נגזר + `effective_period_*` + `active_periods: { id, valid_from, valid_to, deactivated_by, created_at }[]` |
| `POST` | `/api/avreichim` | ✓ | **משתנה** — בטרנזקציה: INSERT אברך + שורת תקופה (`valid_from` = היום) |
| `POST` | `/api/avreichim/bulk` | ✓ | **משתנה** — כל אברך שנוצר מקבל שורת תקופה בטרנזקציה |
| `PUT` | `/api/avreichim/:id` | ✓ | **משתנה** — חסום אם `is_active=0` → `AVREICH_INACTIVE` |

> לעדכן גם ב-`.cursor/rules/project-overview.mdc` אחרי מימוש.

### דיאגרמת זרימה — השבתה

```mermaid
flowchart TD
    A[DELETE /api/avreichim/:id] --> B{אברך קיים?}
    B -->|לא| E404[404 AVREICH_NOT_FOUND]
    B -->|כן| B2{יש תקופה פתוחה? findCurrentPeriod}
    B2 -->|לא| E409[409 AVREICH_ALREADY_INACTIVE]
    B2 -->|כן| C[parse deactivated_at ברירת מחדל היום]
    C --> C2{deactivated_at >= valid_from?}
    C2 -->|לא| V400[400 VALIDATION_ERROR]
    C2 -->|כן| D{תאריך בעבר?}
    D -->|כן| F[countConflictsAfterDate]
    F -->|קונפליקט| G409[409 DEACTIVATION_DATE_CONFLICT]
    F -->|אין| H[טרנזקציה]
    D -->|לא / היום / עתיד| H
    H --> K[מחק שיוכים עתידיים valid_from > deactivated_at]
    K --> L[סגור שיוכים פעילים valid_to = deactivated_at]
    L --> I[סגור תקופה valid_to = deactivated_at + deactivated_by]
    I --> M[200 + closed_assignments + deleted_future_assignments]
```

> אין עוד צעד `avreichim.is_active = 0` — אין עמודה. הסטטוס נגזר מסגירת התקופה. סדר קריטי בטרנזקציה: **מחיקת עתידיים → סגירת פעילים → סגירת תקופה** (מונע `valid_from > valid_to`).

### קבצים שמשתנים

**Repository — `server/repositories/avreich.repository.js`** (מומש):
- `findAll({ includeInactive, today })` — `SELECT` עם רשימת עמודות מפורשת (`AVREICH_COLUMNS`) + `is_active` נגזר דרך `EXISTS` (קבוע `IS_ACTIVE_DERIVED_SQL`, **inclusive `>= today`**); ברירת מחדל מסנן `WHERE EXISTS`. דורש `today`.
- `findById(id, today)` — אותו `SELECT` נגזר; service מעשיר ב-`active_periods`
- `create(payload, conn)` / `bulkCreateInTransaction(rows, { stopOnError, today })` — בטרנזקציה: גם `insertActivePeriod(avreichId, today)`
- `findCurrentPeriod(avreichId, today)` — שורה **פתוחה** (`valid_to IS NULL AND valid_from <= today`). תנאי מקדים ל-deactivate/reactivate
- `findPeriods(avreichId)` — כל התקופות, `ORDER BY valid_from ASC, id ASC`
- `findPeriodContainingDate(avreichId, date)` — דיווח רטרואקטיבי (inclusive)
- `periodOverlapsRange(avreichId, from, to)` — לבונוס שבועי/חודשי
- `findPeriodOverlappingWithOpenFrom(avreichId, validFrom)` — בדיקת חפיפה ל-reactivate (במקום `MAX(valid_to)`)
- `insertActivePeriod(avreichId, validFrom, conn)` / `closePeriodInTransaction(conn, periodId, validTo, deactivatedBy)`
- `countConflictsAfterDate(avreichId, deactivatedAt)` — סופר sessions/ones/bonuses (daily/weekly/monthly/one_time) אחרי התאריך
- **הסרה:** `deleteById` — הוסר; אין עוד מחיקה פיזית

**Repository — `server/repositories/attendance.repository.js` (קריטי, מומש):**
- `findAssignedWithSessions` — הוסר `AND a.is_active = 1`; הוחלף ב-`EXISTS` (לא JOIN — מונע כפילות שורות אם לאברך כמה תקופות):
  ```sql
  AND EXISTS (
    SELECT 1 FROM avreich_active_periods ap
    WHERE ap.avreich_id = a.id
      AND ap.valid_from <= ?
      AND (ap.valid_to IS NULL OR ap.valid_to >= ?)
  )
  ```
- `findSessionsInRange` — אותו `EXISTS` עם חפיפת טווח (`valid_from <= to AND (valid_to IS NULL OR valid_to >= from)`) — אברך מושבת עדיין מוצג בדוחות לטווח שבו היה פעיל
- `isAvreichAssigned` — ללא שינוי (שיוך לסדר נפרד מתקופת פעילות בכולל)

**Repository — `server/repositories/seder.repository.js`** (מומש):
- `closeAllActiveAssignments(avreichId, validTo, conn)` — `UPDATE valid_to WHERE valid_to IS NULL AND valid_from <= validTo`
- `deleteFutureAssignments(avreichId, afterDate, conn)` — `DELETE WHERE valid_from > afterDate`
- `findAvreichimBySederId` — `is_active` נגזר דרך `EXISTS` (**inclusive `>= today`**, זהה ל-avreich.repository)

**Service — `server/services/avreich.service.js`** (מומש):
- `list({ includeInactive })` / `getById` (מחזיר `active_periods`) / `create` / `bulkCreate` — בטרנזקציה עם תקופה ראשונה
- `update` — `assertAvreichActive(id)` לפני עדכון
- `deactivate(id, { deactivated_at }, userId)` — ראה זרימה; משתמש ב-`sederService.closeAndPurgeAssignmentsForAvreich` (cross-domain דרך service, לא repo)
- `reactivate(id, { valid_from })` — בדיקת `findCurrentPeriod` (NOT_INACTIVE) + `findPeriodOverlappingWithOpenFrom` (REACTIVATE_DATE_OVERLAP)
- **Assertions (exported):** `assertAvreichActive` (פעיל היום — inclusive), `assertActiveOnDate(id, date)` (תקופה מכילה תאריך), `assertActiveForPeriod(id, from, to)` (חפיפת טווח)
- **הסרה:** `deleteById`

**Service — `server/services/seder.service.js`** (מומש):
- `assignAvreich`, `reactivateAvreich` — קוראים `avreichService.assertAvreichActive(avreichId)` לפני שיוך
- **חדש:** `closeAndPurgeAssignmentsForAvreich(conn, avreichId, validTo)` — מריץ `deleteFutureAssignments` ואז `closeAllActiveAssignments`; מחזיר `{ closed, deleted_future }`

**Service — `server/services/attendance.service.js`:**
- `addPair`, `reportOnes` — `avreichService.assertActiveOnDate(avreichId, date)`
- `getByDateAndSeder` / `getSummaryByRange` — ללא שינוי לוגיקה (repository מתוקן)

**Service — `server/services/bonus.service.js`:**
- `reportBonus` — אחרי טעינת bonusType:
  - `daily` → `assertActiveOnDate(avreich_id, date)`
  - `weekly` / `monthly` → `assertActiveForPeriod(avreich_id, periodRange)` (חפיפה עם `avreich_active_periods`)
  - `one_time` → `assertAvreichActive` (פעיל היום)

**Assertions (מומשו בתוך `avreich.service.js`, מיוצאות):**
- `assertAvreichActive(avreichId)` — פעיל היום (is_active נגזר, inclusive) → `AVREICH_INACTIVE`
- `assertActiveOnDate(avreichId, date)` — קיימת תקופה שמכילה את התאריך → `AVREICH_INACTIVE_FOR_DATE`
- `assertActiveForPeriod(avreichId, from, to)` — חפיפה עם לפחות תקופה אחת → `AVREICH_INACTIVE_FOR_PERIOD`
- בדיקת קונפליקטים בהשבתה לעבר — `avreichRepo.countConflictsAfterDate` (לא helper נפרד) → `DEACTIVATION_DATE_CONFLICT`
- `bonusPeriodRange(frequency, dateStr)` (ב-`bonus.service.js`) — מחשב טווח לבונוס שבועי/חודשי (weekly מעוגן ל-`normalizeToWeekThursday`)

**ולידציית בונוסים לתאריך השבתה בעבר:**
- `attendance_sessions` WHERE `session_date > deactivated_at`
- `attendance_ones` WHERE `ones_date > deactivated_at`
- `avreich_sedarim` WHERE `valid_from > deactivated_at` (לפני המחיקה — אם יש, זה קונפליקט אלא אם המנהל מוחק ידנית קודם; לפי החלטה: שיוכים עתידיים **נמחקים** אוטומטית, אז לא קונפליקט)
- `avreich_bonus_reports` — לכל frequency, חישוב תאריך-סוף של period ולהשוות ל-`deactivated_at` (helper `periodEndDate(frequency, period_*)`)

**Controller — `server/controllers/avreich.controller.js`:**
- `remove` — קורא `deactivate`, מחזיר `200` + body (לא `204`)
- **חדש:** `reactivate`
- `list` — מעביר `include_inactive` מ-query

**Routes — `server/routes/avreich.router.js`:**
```js
router.post("/:id/reactivate", verifyToken, avreichController.reactivate);
// לפני router.delete — או אחרי get /:id; חשוב שלא יבלע "reactivate" כ-id
router.delete("/:id", verifyToken, avreichController.remove);
```

> `POST /:id/reactivate` חייב להיות **לפני** `GET /:id` אם Express מפרש — בפועל `reactivate` הוא path ספציפי; לרשום:
> `router.post("/:id/reactivate", ...)` לפני `router.get("/:id", ...)`.

### לוגיקה / כללי עסק

**השבתה (`deactivate`):**
1. אברך קיים (`findById`) — אחרת `AVREICH_NOT_FOUND`
2. יש תקופה **פתוחה** (`findCurrentPeriod`) — אחרת `AVREICH_ALREADY_INACTIVE`
3. `deactivated_at` = body או `todayInIsrael()`; חייב `>= currentPeriod.valid_from` (אחרת `VALIDATION_ERROR`)
4. אם `deactivated_at < today` → `countConflictsAfterDate`; קונפליקט → `DEACTIVATION_DATE_CONFLICT`
5. בטרנזקציה (סדר קריטי):
   - `sederService.closeAndPurgeAssignmentsForAvreich` → `DELETE` עתידיים (`valid_from > date`) ואז `UPDATE valid_to=date` לפעילים
   - `avreichRepo.closePeriodInTransaction` → `UPDATE avreich_active_periods SET valid_to=?, deactivated_by=?`
6. מחזיר `200 { deactivated_at, closed_assignments, deleted_future_assignments }`

> **אין** `UPDATE avreichim SET is_active=0` — אין עמודה; הסטטוס נגזר.

**הפעלה מחדש (`reactivate`):**
1. אברך קיים — אחרת `AVREICH_NOT_FOUND`
2. אין תקופה פתוחה (`findCurrentPeriod` = null) — אחרת `AVREICH_NOT_INACTIVE`
3. `valid_from` = body או היום; `findPeriodOverlappingWithOpenFrom` — חפיפה → `REACTIVATE_DATE_OVERLAP` (עם `earliest_allowed = valid_to+1`). חוסם הפעלה ביום ההשבתה; מתיר מ-`valid_to+1`
4. בטרנזקציה: `INSERT` period חדשה (`valid_to IS NULL`)
5. **לא** משחזר שיוכים — המנהל משתמש ב-`POST /api/sedarim/:id/avreichim/:avreichId/reactivate`
6. מחזיר `201 { valid_from }`

**סטטוס `is_active` (נגזר, אין סנכרון):**
- `is_active = true` ⇔ קיימת תקופה עם `valid_from <= today AND (valid_to IS NULL OR valid_to >= today)` (**inclusive**)
- מחושב בכל `SELECT` דרך `EXISTS`; אין עמודה ואין צורך בסנכרון טרנזקציוני

### קודי שגיאה חדשים

| code | status | מצב |
|------|--------|-----|
| `AVREICH_INACTIVE` | 409 | עריכה / שיוך חדש / דיווח לעתיד על אברך לא פעיל |
| `AVREICH_INACTIVE_FOR_DATE` | 409 | נוכחות/אונס/בונוס יומי לתאריך מחוץ לתקופות |
| `AVREICH_INACTIVE_FOR_PERIOD` | 409 | בונוס שבועי/חודשי לתקופה ללא חפיפה עם פעילות |
| `DEACTIVATION_DATE_CONFLICT` | 409 | `deactivated_at` בעבר עם דיווחים מאוחרים; `details: { sessions?, ones?, bonuses? }` |
| `AVREICH_NOT_INACTIVE` | 409 | הפעלה מחדש על אברך שכבר פעיל |
| `AVREICH_ALREADY_INACTIVE` | 409 | השבתה כפולה (אין תקופה פתוחה) |
| `REACTIVATE_DATE_OVERLAP` | 409 | `valid_from` חופף לתקופה קיימת; `details: { last_valid_to, earliest_allowed }` |
| `NO_SCHEDULED_DEACTIVATION` | 409 | ביטול השבתה כשאין השבתה מתוזמנת (תקופה פתוחה / כבר ended) |
| `NO_FUTURE_ACTIVATION` | 409 | ביטול הפעלה כשאין תקופה עתידית (`valid_from > today`) |

### סטטוס: ✅ הושלם (29.5.2026, עדכון 31.5.2026)

- כל הקבצים מומשו; lint נקי
- smoke tests: `server/scripts/smoke-avreich-deactivation.mjs` (22 בדיקות, כולל cancel-*)
- תיקון תוך כדי QA: `is_active` נגזר שונה ל-**inclusive `>= today`** (ביום ההשבתה האברך עדיין פעיל; חל גם על השבתה עתידית) — ב-`avreich.repository.js` וב-`seder.repository.js`
- `findCurrentPeriod` = `valid_to IS NULL` (תנאי מקדים ל-deactivate, שונה מ-`is_active`)
- **ממתין:** `DROP COLUMN is_active` ב-DB (סעיף 2.6)

---

## שלב 4 — Client

### קבצים שמשתנים

| קובץ | סוג שינוי |
|------|-----------|
| `client/src/types/avreich.type.ts` | `is_active`, `active_periods`, `DeactivateAvreichPayload`, `ReactivateAvreichResult` |
| `client/src/api/avreichimApi.ts` | `getAvreichim({ includeInactive })`, `deactivateAvreich(id, body)`, `reactivateAvreich(id, body?)` |
| `client/src/react-query/avreichim/avreichim.keys.ts` | `list(includeInactive?)` |
| `client/src/react-query/avreichim/avreichim.queries.ts` | query עם `includeInactive` |
| `client/src/react-query/avreichim/avreichim.mutations.ts` | `useDeactivateAvreichMutation` (מחליף delete), `useReactivateAvreichMutation` |
| `client/src/pages/AvreichimPage.tsx` | toggle, modals, הסרת `window.confirm` |
| `client/src/components/avreichim/Avreichim.tsx` | props: `includeInactive`, `onToggleInactive`, `onReactivate` |
| `client/src/components/avreichim/AvreichimList.tsx` | תג לא פעיל, opacity, פעולות מותאמות |
| `client/src/constants/avreichColumns.ts` | אופציונלי: עמודת סטטוס כש-toggle דלוק |
| `client/src/pages/AvreichDetailPage.tsx` | **נדחה** — legacy; עריכה תמיד זמינה, נכשלת ב-`AVREICH_INACTIVE` ל-ended |
| **חדש** `client/src/components/avreichim/AvreichDeactivateModal.tsx` | RHF + date + הסבר + שגיאת קונפליקט |
| **חדש** `client/src/components/avreichim/AvreichReactivateModal.tsx` | RHF + date (כולל עתידי) + `REACTIVATE_DATE_OVERLAP` |
| `client/src/utils/validity.ts` + `ValidityBadge` | מודל 4 מצבים משותף (אברך + שיוך) |
| `client/src/components/sedarim/SederAvreichimGrid.tsx` | עמודות סטטוס שיוך + סטטוס בכולל; "החזרה לסדר" מנוטרל ל-`is_active=0` |

### הערות מימוש

- כל הטפסים החדשים — **react-hook-form**
- `useDeleteAvreichMutation` → שם `useDeactivateAvreichMutation`; API שולח body עם `deactivated_at`
- invalidation: אחרי deactivate/reactivate — `avreichimKeys.all`, `sedarimKeys` (שיוכים), `attendanceKeys.all`
- `GET /avreichim/:id` — משמש דף פרטים גם ללא פעיל (ללא redirect)

### תוספת 4b + refactor 31.5 — 4 מצבים + `effective_period_*`

מאחר ש-`is_active` נגזר **inclusive**, אברך שהושבת היום/לעתיד מגיע כ-`is_active: 1` עד `valid_to`. מודל UI אחיד (4 מצבים) דרך `getTemporalStatus` / `ValidityBadge`:

| מצב | תנאי | תג (דוגמה) |
|-----|------|------------|
| `active` | פעיל היום, תקופה פתוחה | 🟢 "פעיל" |
| `ending` | פעיל היום, `effective_period_valid_to != null` | 🟠 "פעיל עד DD/MM" |
| `future` | `effective_period_valid_from > today` | 🔵 "פעיל מ-DD/MM" |
| `ended` | אין תקופה NOT_ENDED | ⚪ "לא פעיל" |

- **שרת:** `effective_period_valid_from`/`effective_period_valid_to` (התקופה NOT_ENDED המוקדמת); `POST /:id/cancel-deactivation`, `POST /:id/cancel-activation`
- **רשימה:** סינון ברירת מחדל = **NOT_ENDED** (כולל future/ending; רק ended מוסתר). toggle "כולל לא פעילים" = `include_inactive=true` (מציג גם ended)
- **פעולות לפי מצב:** active → צפייה + עריכה + השבת; ending → צפייה + בטל השבתה; future → צפייה + בטל הפעלה; ended → צפייה + הפעל מחדש
- **דף סדר:** עמודת "סטטוס בכולל"; שיוך חדש רק ל-`is_active===1`; "החזרה לסדר" מנוטרל לאברך לא-פעיל בכולל

### סטטוס: ✅ 4a + 4b + refactor 31.5 הושלמו; 4c (דף פרטים + ActivityHistory) **נדחה**

---

## שלב 5 — UX/UI

### סטטוס: ✅ הושלם (רשימה + סדר); דף פרטים **נדחה**

### תיאור הממשק

**רשימת אברכים (`/avreichim`):**
- toggle **"כולל לא פעילים"** — מציג גם **ended** (`include_inactive=true`)
- ברירת מחדל: **NOT_ENDED** — פעיל + פעיל-עד + עתידי; רק ended מוסתר
- עמודת **סטטוס** (תמיד) — תג **4-מצבי** (`ValidityBadge`): פעיל / פעיל עד / פעיל מ- / לא פעיל. שורת ended: `row-assignment-closed`
- פעולות לפי מצב (ראה טבלה בסעיף 4b)

**מודל השבתה (`AvreichDeactivateModal`):**
- כותרת: "השבתת אברך"
- טקסט: "האברך **{שם}** יושבת מהתאריך שנבחר והלאה. השיוכים הפעילים שלו לסדרים ייסגרו. **כל ההיסטוריה תישמר** (נוכחות, בונוסים, אונסים) — הדוחות לימים שבהם היה פעיל יראו אותו כרגיל."
- שדה: "תאריך השבתה" (`type="date"`, ברירת מחדל היום)
- כפתורים: "ביטול" | "השבת אברך" (primary אדום)
- שגיאת `DEACTIVATION_DATE_CONFLICT`: רשימת קונפליקטים בעברית

**מודל הפעלה מחדש (`AvreichReactivateModal`):**
- "להפעיל מחדש את {שם}? שיוכים לסדרים יש לעדכן ידנית בדף הסדר."
- שדה תאריך (`valid_from`, ברירת מחדל היום, מותר עתידי)
- כפתור: "הפעל מחדש"

**דף אברך (`/avreichim/:id`) — נדחה:**
- **מצב נוכחי (legacy):** כפתור "עריכה" תמיד; `PUT` נכשל ב-`AVREICH_INACTIVE` ל-ended
- **מתוכנן (לא מומש):** באנר, read-only, היסטוריית תקופות, הפעלה מחדש

### Edge cases ומצבי שגיאה

| מצב | התנהגות |
|-----|---------|
| השבתה כפולה | `AVREICH_ALREADY_INACTIVE` |
| הפעלה על פעיל | `AVREICH_NOT_INACTIVE` |
| `deactivated_at` בעבר + נוכחות אחרי | `DEACTIVATION_DATE_CONFLICT` עם פירוט |
| שיוך עתידי בהשבתה | נמחק אוטומטית (לא מוצג למנהל כשגיאה) |
| דוח חודשי — היה פעיל חלק מהחודש | דיווח בונוס חודשי **מותר** |
| דוח חודשי — לא היה פעיל באותו חודש | `AVREICH_INACTIVE_FOR_PERIOD` |
| אברך מושבת בדוח עבר | מוצג כרגיל (אחרי תיקון repository) |
| bulk import | כל אברך חדש = פעיל + תקופה מהיום |
| עריכת אברך ended | חסום בשרת — **דף פרטים legacy** עדיין מציג "עריכה" (נדחה) |
| race: שני מנהלים משביתים | השני מקבל `AVREICH_ALREADY_INACTIVE` |

---

## קריטריוני קבלה

- [x] `DELETE /api/avreichim/:id` לא מוחק שורות מ-`avreichim` ולא מפעיל CASCADE
- [x] אחרי השבתה — נוכחות/אונסים/בונוסים/שיוכים היסטוריים נשארים ב-DB
- [x] דוח יומי/שבועי/חודשי לתאריכים שבהם האברך היה פעיל — מציג אותו
- [x] אברך **ended** לא מופיע ברשימת אברכים (ברירת מחדל NOT_ENDED); **future** כן מופיע (החלטה 31.5)
- [x] דיווח נוכחות/אונס לתאריך אחרי ההשבתה — נחסם
- [x] דיווח נוכחות/אונס לתאריך בתוך תקופת פעילות (רטרואקטיבי) — מותר
- [x] בונוס חודשי/שבועי לתקופה עם חפיפה לפחות יום פעילות — מותר
- [x] `deactivated_at` בעבר עם קונפליקט — שגיאה ברורה
- [x] שיוכים פעילים נסגרים; שיוכים עתידיים נמחקים
- [x] הפעלה מחדש יוצרת תקופה חדשה; שיוכים לא חוזרים אוטומטית
- [x] UI: מודל השבתה, toggle, תג 4-מצבי, פעולות cancel-* — **ברשימה + דף סדר** ✅
- [ ] UI: דף פרטים read-only + הפעלה מחדש — **נדחה**
- [x] מיגרציה: כל `is_active=1` עם תקופה פתוחה אחת
- [x] FK RESTRICT — מחיקה פיזית של אברך ב-DB נחסמת

---

## יומן שינויים

| תאריך | שלב | תיאור |
|-------|-----|-------|
| 2026-05-28 | Intake | שיחת Ask — זיהוי בעיית hard delete, דרישות עסקיות, שאלות הכוונה |
| 2026-05-28 | Intake | החלטות: תקופות פעילות, FK RESTRICT, דיווחים רטרואקטיביים, מחיקת שיוכים עתידיים |
| 2026-05-28 | Master Plan | יצירת מסמך זה — Phase 1 |
| 2026-05-28 | Master Plan | אושר seed מיגרציה: `valid_from = 2020-01-01` |
| 2026-05-28 | DB | שלב 2 בוצע ב-phpMyAdmin — טבלה, מיגרציה, 4 FK ל-RESTRICT, smoke test; עודכנו `kolel.sql` ו-`kolel-xampp.sql` |
| 2026-05-29 | Server | מומש שלב 3: deactivate/reactivate, `is_active` נגזר, assertions ב-attendance/bonus/seder, EXISTS בקריאות נוכחות, הסרת `deleteById`/`console.log`. lint נקי |
| 2026-05-29 | Server | **שינוי תכנוני:** `is_active` הפך משדה cache לשדה **נגזר** מ-`avreich_active_periods` (אין עמודה) |
| 2026-05-29 | Server (QA) | 19/19 smoke tests עברו. תיקון תוך כדי: `is_active` נגזר → **inclusive `>= today`** (יום ההשבתה עדיין פעיל; חל גם על השבתה עתידית). `findCurrentPeriod` = `valid_to IS NULL` |
| 2026-05-29 | DB | נותר `DROP COLUMN is_active` (סעיף 2.6) — הקוד כבר לא תלוי בעמודה |
| 2026-05-29 | Client 4a | תשתית: types (`is_active`, `active_periods`, payloads), api (הסרת `deleteAvreich`, הוספת deactivate/reactivate, `include_inactive`), keys/queries/mutations. tsc נקי |
| 2026-05-29 | Client 4b | רשימה: חילוץ `ActionButton` משותף, מעבר ל-`columnDefs`+`getRowClass`, toggle "כולל לא פעילים", `AvreichDeactivateModal`, הסרת `window.confirm`/`alert` |
| 2026-05-29 | QA/UX | ביקורת ארכיטקטורה+UX: זוהה שמצב "פעיל עד" חסר (inclusive), באג רינדור bonuses, חוסר `min`. הוחלט: שדות `current_period_*` + endpoint ייעודי `cancel-deactivation` (אופציה א) |
| 2026-05-29 | תוספת 4b | שרת: `current_period_*` + `cancelDeactivation` (`reopenPeriodInTransaction`, `NO_SCHEDULED_DEACTIVATION`). לקוח: תג 3-מצבי + "בטל השבתה", תיקון bonuses, `min`, `aria-pressed`. tsc+lint נקי, שרת עולה תקין |
| 2026-05-31 | Refactor | מודל 4 מצבים; `effective_period_*`; NOT_ENDED ברירת מחדל; `cancel-activation`; `validity.js`/`validity.ts`/`ValidityBadge`; דף סדר |
| 2026-05-31 | Docs sync | סנכרון מסמך זה + PRODUCT + phone-handoff; smoke 20-22; סימון דף פרטים כנדחה |

---

## Deferred / Follow-up (פתוח)

| פריט | הערה |
|------|------|
| `AvreichDetailPage` | read-only + הפעל מחדש + באנר סטטוס |
| `AvreichActivityHistory.tsx` | הצגת `active_periods[]` |
| `DROP COLUMN is_active` | SQL מוכן §2.6; עמודה עדיין ב-`kolel.sql` |
| שיוך מראש לסדר לאברך עתידי | `assertAvreichActive` חוסם |
| reschedule deactivation | endpoint ייעודי (לא wrapper cancel+deactivate) |
| `AVREICH_ALREADY_INACTIVE` מעורפל | אותה שגיאה ל-ended ול"השבתה כבר מתוזמנת" |

---

## Handoff — קבצים מרכזיים

**Server:** ✅ — `avreich.repository.js`, `avreich.service.js`, `avreich.controller.js`, `avreich.router.js`, `utils/validity.js`, `attendance.repository.js`, `seder.repository.js`/`seder.service.js`, `bonus.service.js`. סקריפט QA: `server/scripts/smoke-avreich-deactivation.mjs` (22 tests).

**Client:** ✅ (רשימה + סדר) — `AvreichimPage.tsx`, `avreichColumns.tsx`, `AvreichDeactivateModal`, `AvreichReactivateModal`, `validity.ts`, `ValidityBadge`, `SederAvreichimGrid`, `AssignAvreichModal`. **נדחה:** `AvreichDetailPage.tsx`.

**DB:** ✅ — `avreich_active_periods` + 4 FK RESTRICT. ⚠️ `DROP COLUMN is_active` (§2.6) — **ממתין**; העמודה עדיין קיים ב-dump.

**קשור:**
- `docs/features/assignment-history.md` — דפוס `valid_from`/`valid_to`
- `docs/PRODUCT.md` — עודכן 31.5.2026
- `docs/phone-handoff-avreich-deactivation.md` — עודכן 31.5.2026
