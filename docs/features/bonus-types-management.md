# ניהול סוגי בונוסים — תדירויות מגוונות + CRUD

> עודכן לאחרונה: 2026-05-13

## סטטוס כללי

| שלב | סטטוס |
|-----|--------|
| 0 — Intake | ✅ הושלם |
| 1 — DB migration | ✅ הושלם (12.5.2026) |
| 2 — Server (CRUD + reporting) | ✅ הושלם (13.5.2026) |
| 3 — Client CRUD (Chunks 1-4.3) | ✅ הושלם (13.5.2026) — טאב "סוגי בונוסים" ב-`/management` עם Add/Edit/Delete מודאלים |
| 3 (Chunk 5) — Client `BonusTestPanel` | ⬜ ממתין — תכנית: ראו `/.cursor/plans/bonus_types_remaining.plan.md` |
| 3 (Chunk 6) — הצגת weekly/monthly בטבלת הנוכחות | ⬜ ממתין — נוסף ל-scope לאחר feedback ב-Chunk 4.2 |
| 4 — UX/UI פוליש סופי | ⬜ ממתין — תלוי בסיום Chunks 5+6 |

## מטרה עסקית

כיום קיים בונוס יחיד (מוסר, יומי) ואין UI לניהול סוגי הבונוסים. המנהל צריך לגשת ל-SQL ידנית כדי להוסיף בונוס חדש. הפיצ'ר מאפשר:
- הגדרת סוגי בונוסים עם תדירות גמישה: יומי / שבועי / חודשי / חד-פעמי.
- קביעת scope: per_avreich (פעם בתקופה לאברך, cross-seder) או per_seder (פעם בתקופה לאברך בסדר ספציפי).
- ממשק CRUD מלא: שם, קוד, תדירות, scope, סוג ערך, שיוך לסדרים, אופציות (לבונוסי select).
- בדיקת מעגל מלא: יצירת סוג ← שיוך לסדר ← דיווח ← צפייה.

## שלבים רלוונטיים לפיצ'ר זה

- [x] שלב 0 — Intake
- [x] שלב 1 — DB
- [x] שלב 2 — Server
- [~] שלב 3 — Client (CRUD ✅; BonusTestPanel ⬜; attendance integration ⬜)
- [ ] שלב 4 — UX/UI

## In Scope / Out of Scope

**בפנים:**
- הוספת `frequency` ו-`scope` ל-`bonus_types`.
- הסרת `once_per_day` (מיותר; נגזר מ-`frequency='daily' AND scope='per_avreich'`).
- הרחבת `avreich_bonus_reports` לתמוך ב-period-based reports (session_id nullable + שדות תקופה).
- API CRUD ל-`/api/bonus-types` (רשימה, פרטים, יצירה, עדכון, מחיקה/ביטול שיוך לסדרים).
- Client: טאב "סוגי בונוסים" ב-`/management` + AddModal + DetailModal.
- UI דיווח מינימלי לבדיקת מעגל (panel/טאב ב-`/management`).

**בחוץ (לא בפיצ'ר זה):**
- ציון מספרי למבחן (value_type=numeric — לשלב עתידי).
- ממשק דיווח מובנה/עשיר בעמוד הנוכחות לבונוסים שבועיים/חודשיים.
- חישובי מילגות / סיכומים חודשיים.

## שאלות פתוחות + החלטות שאושרו

| שאלה | החלטה | תאריך |
|------|--------|-------|
| הגדרת שבוע | ראשון-חמישי | 2026-05-12 |
| שיוך שבוע לחודש | לפי תאריך סוף השבוע (חמישי) | 2026-05-12 |
| ספירת שבוע בחודש | מיקום יום חמישי בחודש: שבוע 1 = חמישי בימים 1-7, שבוע 2 = 8-14, וכו׳ | 2026-05-12 |
| שיוך מבחן חודשי לחודש | ידני — המנהל בוחר year+month בדיווח | 2026-05-12 |
| value_type | נשאר boolean+select בלבד בשלב זה | 2026-05-12 |
| DELETE bonus-type | מחיקה קשה רק אם אין דיווחים; אחרת is_active=0 | 2026-05-12 |
| שינוי frequency של סוג קיים עם דיווחים | חסום — שגיאה | 2026-05-12 |
| once_per_day | מוסר אחרי backfill — להסיר מהסכמה | 2026-05-12 |
| מיקום UI דיווח מינימלי | טאב נוסף "בדיקת בונוסים" ב-`/management` | 2026-05-12 |
| מבנה שמירת תקופה בדיווח | 4 עמודות int (`period_year`, `period_month`, `period_day`, `period_week`) + sentinel 0 ל"לא רלוונטי" | 2026-05-12 |
| התנהגות FK של `session_id` במחיקת session | `ON DELETE SET NULL` (שמירת היסטוריית בונוסים) — היה CASCADE | 2026-05-12 |
| `report_date` של דיווחים | משמש כ-"reported_at" — התאריך שדיווחו בפועל. בקרת תקופה דרך עמודות period_*. | 2026-05-12 |

---

## שלב 1 — DB

### גישת הסכמה — 4 עמודות int לתקופה

| תדירות | period_year | period_month | period_day | period_week | seder_id (אם per_seder) |
|---|---|---|---|---|---|
| `daily` 12.5.2026 | 2026 | 5 | 12 | 0 | NULL או seder_id |
| `weekly` שבוע 2 במאי 2026 | 2026 | 5 | 0 | 2 | NULL או seder_id |
| `monthly` מאי 2026 | 2026 | 5 | 0 | 0 | NULL או seder_id |
| `one_time` | 0 | 0 | 0 | 0 | NULL או seder_id |

- `0` = "לא רלוונטי לתדירות זו".
- `seder_id` = NULL ל-`per_avreich`, מלא ל-`per_seder`.
- `report_date` נשמר כ-"מתי דיווחו בפועל" (audit). לדיווחים יומיים — זהה לתאריך התקופה. לחודשי/שבועי — יכול להיות שונה.
- UNIQUE טבעי אחד: `(avreich_id, bonus_type_id, seder_key, period_year, period_month, period_day, period_week)` כאשר `seder_key` הוא generated column שמטפל ב-NULL.

### תרשים זרימה של ה-Migration

```mermaid
flowchart TD
    A[Start] --> B[A: גיבוי DB ב-phpMyAdmin]
    B --> C[B: הרצת 3 בדיקות בטיחות]
    C --> D{כולן מחזירות 0?}
    D -->|לא| E[עצור — לפתור כפילויות]
    D -->|כן| F[C: bonus_types - הוספת frequency, scope]
    F --> G[Backfill scope לפי once_per_day]
    G --> H[DROP once_per_day]
    H --> I[D: avreich_bonus_reports - הוספת עמודות]
    I --> J[E: Backfill period_year/month/day]
    J --> K[Backfill seder_id מ-session.seder_id]
    K --> L[F: session_id nullable + FK SET NULL]
    L --> M[FK חדש לסדר]
    M --> N[DROP UNIQUE ישן]
    N --> O[הוספת seder_key generated + UNIQUE חדש]
    O --> P[הרצת 7 בדיקות אימות]
    P --> Q{כולן עוברות?}
    Q -->|לא| R[Rollback מהגיבוי]
    Q -->|כן| S[Done. ממשיכים לשלב Server]
```

### שלב A — גיבוי DB

לפני כל שינוי: ב-phpMyAdmin: `Export → SQL`. בחר את הטבלאות `bonus_types`, `bonus_type_options`, `seder_bonus_types`, `avreich_bonus_reports`. שמור כ-`backup-before-bonus-migration-2026-05-12.sql`. במקרה הצורך — ניתן לשחזר ב-`Import`.

### שלב B — בדיקות בטיחות (לפני הרצת ALTER)

```sql
-- בדיקה 1: כפילויות פוטנציאליות ל-mussar (per_avreich) — אותו אברך, אותו יום, פעמיים?
SELECT r.avreich_id, r.bonus_type_id, r.report_date, COUNT(*) cnt
FROM avreich_bonus_reports r
WHERE r.bonus_type_id = 1  -- mussar
GROUP BY r.avreich_id, r.bonus_type_id, r.report_date
HAVING cnt > 1;
-- צפי: 0 שורות

-- בדיקה 2: כפילויות פוטנציאליות ל-per_seder (phone_aside, continuous_learning) — אותו אברך, אותו סדר, אותו יום, פעמיים?
SELECT r.avreich_id, r.bonus_type_id, s.seder_id, r.report_date, COUNT(*) cnt
FROM avreich_bonus_reports r
JOIN attendance_sessions s ON r.session_id = s.id
WHERE r.bonus_type_id IN (2, 3)
GROUP BY r.avreich_id, r.bonus_type_id, s.seder_id, r.report_date
HAVING cnt > 1;
-- צפי: 0 שורות

-- בדיקה 3: שורות עם session_id לא תקין (orphan)
SELECT r.id, r.session_id
FROM avreich_bonus_reports r
LEFT JOIN attendance_sessions s ON r.session_id = s.id
WHERE s.id IS NULL;
-- צפי: 0 שורות
```

**רק אם כל 3 הבדיקות מחזירות 0 — להמשיך.**

### שלב C — `bonus_types`: הוספת frequency + scope, הסרת once_per_day

```sql
ALTER TABLE `bonus_types`
  ADD COLUMN `frequency` ENUM('daily','weekly','monthly','one_time') NOT NULL DEFAULT 'daily' AFTER `once_per_day`,
  ADD COLUMN `scope`     ENUM('per_avreich','per_seder')             NOT NULL DEFAULT 'per_avreich' AFTER `frequency`;

UPDATE `bonus_types` SET `scope` = 'per_avreich' WHERE `once_per_day` = 1;
UPDATE `bonus_types` SET `scope` = 'per_seder'   WHERE `once_per_day` = 0;

-- בדיקה ידנית: SELECT id, code, frequency, scope FROM bonus_types;
-- צפי:
--  1 | mussar               | daily | per_avreich
--  2 | phone_aside          | daily | per_seder
--  3 | continuous_learning  | daily | per_seder

ALTER TABLE `bonus_types` DROP COLUMN `once_per_day`;
```

### שלב D — `avreich_bonus_reports`: הוספת עמודות חדשות

```sql
ALTER TABLE `avreich_bonus_reports`
  ADD COLUMN `seder_id`     INT NULL                       AFTER `bonus_type_id`,
  ADD COLUMN `period_year`  SMALLINT NOT NULL DEFAULT 0    AFTER `report_date`,
  ADD COLUMN `period_month` TINYINT  NOT NULL DEFAULT 0    AFTER `period_year`,
  ADD COLUMN `period_day`   TINYINT  NOT NULL DEFAULT 0    AFTER `period_month`,
  ADD COLUMN `period_week`  TINYINT  NOT NULL DEFAULT 0    AFTER `period_day`;
```

### שלב E — Backfill הנתונים החדשים

```sql
-- ה.1: כל הדיווחים הקיימים הם daily → period_day/month/year מ-report_date
UPDATE `avreich_bonus_reports`
  SET `period_year`  = YEAR(`report_date`),
      `period_month` = MONTH(`report_date`),
      `period_day`   = DAY(`report_date`);

-- ה.2: seder_id מ-attendance_sessions.seder_id, אבל רק לבונוסים per_seder
UPDATE `avreich_bonus_reports` r
  JOIN `attendance_sessions` s ON r.`session_id` = s.`id`
  JOIN `bonus_types`         bt ON r.`bonus_type_id` = bt.`id`
  SET r.`seder_id` = s.`seder_id`
  WHERE bt.`scope` = 'per_seder';

-- בדיקה ביניים:
-- SELECT COUNT(*) FROM avreich_bonus_reports WHERE period_year = 0;  -- צפי: 0
-- SELECT COUNT(*) FROM avreich_bonus_reports r 
--   JOIN bonus_types bt ON r.bonus_type_id = bt.id 
--   WHERE bt.scope = 'per_seder' AND r.seder_id IS NULL;             -- צפי: 0
```

### שלב F — שינוי FK + הוספת UNIQUE חדש

```sql
-- session_id הופך nullable + FK ל-SET NULL (היה CASCADE)
ALTER TABLE `avreich_bonus_reports`
  DROP FOREIGN KEY `fk_bonus_reports_session`;

ALTER TABLE `avreich_bonus_reports`
  MODIFY COLUMN `session_id` INT NULL,
  ADD CONSTRAINT `fk_bonus_reports_session` FOREIGN KEY (`session_id`)
    REFERENCES `attendance_sessions` (`id`) ON DELETE SET NULL;

-- FK חדש לסדר
ALTER TABLE `avreich_bonus_reports`
  ADD CONSTRAINT `fk_bonus_reports_seder` FOREIGN KEY (`seder_id`)
    REFERENCES `sedarim` (`id`) ON DELETE SET NULL;

-- UNIQUE החלפה
ALTER TABLE `avreich_bonus_reports`
  DROP KEY `uq_bonus_per_session`;

ALTER TABLE `avreich_bonus_reports`
  ADD COLUMN `seder_key` INT GENERATED ALWAYS AS (COALESCE(`seder_id`, 0)) STORED;

ALTER TABLE `avreich_bonus_reports`
  ADD UNIQUE KEY `uq_bonus_report`
    (`avreich_id`, `bonus_type_id`, `seder_key`, `period_year`, `period_month`, `period_day`, `period_week`);
```

### בדיקות אימות (לאחר ההרצה)

```sql
-- 1. ספירת bonus_types — צפי: 3
SELECT COUNT(*) FROM bonus_types;

-- 2. ספירת avreich_bonus_reports — צפי: זהה לפני ואחרי
SELECT COUNT(*) FROM avreich_bonus_reports;

-- 3. כל הדיווחים מקבלים period_year > 0 (כל הקיים זה daily)
SELECT COUNT(*) FROM avreich_bonus_reports WHERE period_year = 0;
-- צפי: 0

-- 4. כל הדיווחים של per_seder מקבלים seder_id
SELECT COUNT(*) FROM avreich_bonus_reports r
JOIN bonus_types bt ON r.bonus_type_id = bt.id
WHERE bt.scope = 'per_seder' AND r.seder_id IS NULL;
-- צפי: 0

-- 5. כל הדיווחים של per_avreich לא מקבלים seder_id
SELECT COUNT(*) FROM avreich_bonus_reports r
JOIN bonus_types bt ON r.bonus_type_id = bt.id
WHERE bt.scope = 'per_avreich' AND r.seder_id IS NOT NULL;
-- צפי: 0

-- 6. seder_id תואם ל-session.seder_id בכל הדיווחים per_seder
SELECT COUNT(*) FROM avreich_bonus_reports r
JOIN bonus_types bt ON r.bonus_type_id = bt.id
JOIN attendance_sessions s ON r.session_id = s.id
WHERE bt.scope = 'per_seder' AND r.seder_id != s.seder_id;
-- צפי: 0

-- 7. סיכום דיווחים לפי סוג בונוס — לוודא שהמספרים זהים לפני/אחרי
SELECT bt.code, COUNT(*) AS reports
FROM avreich_bonus_reports r
JOIN bonus_types bt ON r.bonus_type_id = bt.id
GROUP BY bt.code;
```

### מה נשמר ומה משתנה — אחריות "שום דבר לא הולך לאיבוד"

| נתון קיים | מה קורה לו |
|---|---|
| שורות `bonus_types` (3) | נשמרות; נוספות עמודות `frequency` + `scope` עם backfill |
| `bonus_type_options` (2 של mussar) | לא נוגעים — נשארות כפי שהן |
| `seder_bonus_types` (שיוכים) | לא נוגעים |
| שורות `avreich_bonus_reports` | נשמרות; מקבלות `period_year/month/day=0/week=0` + `seder_id` (לפי scope) |
| `session_id` של דיווחים קיימים | נשמר במלואו; FK רק הופך SET NULL במקום CASCADE |
| `value` (start/end של mussar) | נשמר ללא שינוי |
| `report_date` | נשמר; משמעות = "התאריך שדיווחו בפועל" |
| `created_at`, `updated_at`, `updated_by` | נשמרים |

**יש להריץ את ה-SQL ב-phpMyAdmin שלב-שלב (A→F) ולאשר 'בוצע' לפני שממשיכים.**

### סטטוס: ✅ בוצע (12.5.2026)

---

## שלב 2 — Server

### Endpoints חדשים / משתנים

| Method | Path | Auth | תיאור |
|--------|------|------|-------|
| `GET` | `/api/bonus-types` | ✓ | רשימת כל סוגי הבונוסים (active + inactive, כולל options ו-sedarim_ids) |
| `POST` | `/api/bonus-types` | ✓ | יצירת סוג בונוס חדש. Body: `{ name, code, frequency, scope, value_type, display_order?, description?, is_active?, sedarim_ids?, options? }` — יצירה אטומית בtransaction |
| `GET` | `/api/bonus-types/:id` | ✓ | סוג בודד + options + sedarim_ids |
| `PUT` | `/api/bonus-types/:id` | ✓ | עדכון שדות בסיסיים. חסום אם frequency/scope/value_type משתנים ויש דיווחים. |
| `DELETE` | `/api/bonus-types/:id` | ✓ | מחיקה קשה אם אין דיווחים; אחרת `is_active=0`. מחזיר `{ id, deleted: 'hard'\|'soft', reports_count? }` |
| `PUT` | `/api/bonus-types/:id/options` | ✓ | Set-replace אופציות (boolean → חייב לשלוח `[]`). Body: `{ options: [{value,label,display_order?,is_active?}] }` |
| `PUT` | `/api/bonus-types/:id/sedarim` | ✓ | Set-replace שיוך לסדרים. Body: `{ seder_ids: number[] }` |
| `POST` | `/api/bonus-reports` | ✓ | קיים — מורחב: Body `{avreich_id, seder_id?, date, bonus_code, value?}`. seder_id חובה ל-per_seder ול-frequency=daily. |
| `DELETE` | `/api/bonus-reports` | ✓ | קיים — מורחב: Body `{avreich_id, bonus_code, date, seder_id?}`. השרת מחשב period_* מהתאריך לפי frequency. |

> מעודכן גם ב-`.cursor/rules/project-overview.mdc`.

### קבצים שהשתנו

- [`server/repositories/bonus.repository.js`](server/repositories/bonus.repository.js) — נכתב מחדש: SELECT עם `frequency`+`scope` (במקום `once_per_day`), `upsertReport` עם period_*+seder_id, `deleteReportByKey` מורחב, הוסר `findDailyReport`. הוספו: `findAllBonusTypes`, `findBonusTypeById`, `createBonusTypeWithRelations` (transaction), `updateBonusType`, `hardDeleteBonusType`, `softDeleteBonusType`, `countReportsForBonusType`, `replaceBonusOptions`, `replaceBonusSedarim`.
- [`server/services/bonus.service.js`](server/services/bonus.service.js) — נכתב מחדש: helper `computePeriodFields`, ולידציות חדשות לפי `scope`/`value_type`, `getAvailableForSeder` מקבל `{frequency}`, `reportBonus`/`removeBonus` עם period auto-compute, CRUD מלא לסוגי בונוסים עם validations + חסימת שינוי frequency/scope/value_type אם יש דיווחים.
- [`server/controllers/bonus.controller.js`](server/controllers/bonus.controller.js) — נוספו 7 handlers ל-CRUD (`listBonusTypes`, `getBonusType`, `createBonusType`, `updateBonusType`, `deleteBonusType`, `replaceOptions`, `replaceSedarim`). `postReport`/`deleteReport` מקבלים `seder_id` כשנדרש.
- [`server/routes/bonus.router.js`](server/routes/bonus.router.js) — שונה ל-**named exports**: `bonusReportsRouter` + `bonusTypesRouter` (דומיין אחד, שני prefixes).
- [`server/app.js`](server/app.js) — mount של שני ה-routers תחת `/api/bonus-reports` ו-`/api/bonus-types`.
- [`server/utils/dbError.mapper.js`](server/utils/dbError.mapper.js) — מיפוי שמות UNIQUE החדשים: `uq_bonus_report`→BONUS_ALREADY_REPORTED, `uq_bonus_types_code`→BONUS_CODE_TAKEN, `uq_option_per_type`→BONUS_OPTION_DUPLICATE, `uq_seder_bonus`→BONUS_SEDER_DUPLICATE.
- [`server/services/attendance.service.js`](server/services/attendance.service.js) — `getAvailableForSeder(sederId, { frequency: 'daily' })` בשורה 238; שורה 306 משתמש ב-`meta.scope === 'per_seder' && r.seder_id !== sederId` במקום `!meta.once_per_day`.

### החלטות עיצוב חשובות

- **דומיין יחיד `bonus`**: לא נוצר דומיין נפרד `bonusType`. הקובץ `bonus.router.js` מייצא 2 routers (לא default export אחד) כדי לשרת שני prefixes שונים מאותו דומיין.
- **תאימות לאחור**: `once_per_day` הוסר מ-response של `/api/attendance` (DB ממילא לא מחזיר אותו). הקליינט ייתקן בשלב 3 — שדות חדשים: `frequency`, `scope` ב-`bonuses.available[*]`.

### לוגיקה / כללי עסק שמומשו

- **בניית עמודות תקופה** (השרת אוטומטית מהתאריך, הקליינט שולח רק `date`):
  - `daily`: `period_year = YEAR(date)`, `period_month = MONTH(date)`, `period_day = DAY(date)`, `period_week = 0`.
  - `weekly`: `period_year = YEAR(date)`, `period_month = MONTH(date)`, `period_week = Math.ceil(DAY(date)/7)` (1-5), `period_day = 0`.
  - `monthly`: `period_year/month` מ-date, `period_day = 0`, `period_week = 0`.
  - `one_time`: כל ארבעת ה-period_* = 0.
- **scope → seder_id**:
  - `per_avreich`: `seder_id = NULL` נשמר ב-DB; ה-`seder_id` שהקליינט שולח (אם בכלל) משמש רק לאיתור session ל-daily.
  - `per_seder`: `seder_id` חובה, נשמר ב-DB, מתבצעת בדיקת `seder_bonus_types`.
- **session check רק ל-daily**: `weekly`/`monthly`/`one_time` נשמרים ללא `session_id`.
- **uniqueness**: ה-DB אוכף דרך UNIQUE `uq_bonus_report`. ה-`upsert` (ON DUPLICATE KEY UPDATE) מאפשר עדכון value לאותה תקופה (לא נופל). שגיאות אחרות (FK וכו׳) ממופות ב-`dbError.mapper.js`.
- **DELETE bonus_type**: query count → אם 0 → DELETE קשה (FK CASCADE מוחק options+sedarim_links אוטומטית); אחרת `UPDATE is_active=0`.
- **שינוי frequency / scope / value_type**: אם משתנה ויש דיווחים — `AppError 409` (`FREQUENCY_CHANGE_BLOCKED` / `SCOPE_CHANGE_BLOCKED` / `VALUE_TYPE_CHANGE_BLOCKED`).

### Error codes חדשים

| Code | Status | מתי |
|---|---|---|
| `BONUS_ALREADY_REPORTED` | 409 | UNIQUE violation על דיווח כפול לאותה תקופה |
| `BONUS_CODE_TAKEN` | 409 | יצירת bonus_type עם code קיים |
| `BONUS_OPTION_DUPLICATE` | 409 | אופציה עם value כפול באותו bonus_type |
| `BONUS_SEDER_DUPLICATE` | 409 | שיוך כפול בין bonus ל-seder |
| `BONUS_TYPE_NOT_FOUND` | 404 | get/update/delete לסוג שלא קיים |
| `FREQUENCY_CHANGE_BLOCKED` | 409 | שינוי frequency עם דיווחים קיימים |
| `SCOPE_CHANGE_BLOCKED` | 409 | שינוי scope עם דיווחים קיימים |
| `VALUE_TYPE_CHANGE_BLOCKED` | 409 | שינוי value_type עם דיווחים קיימים |

### סטטוס: ✅ בוצע (13.5.2026)

---

## שלב 3 — Client

### קבצים שהשתנו / נוצרו (CRUD — חלק ✅ הושלם)

| קובץ | סוג שינוי | סטטוס |
|------|-----------|--------|
| `src/types/bonus.type.ts` | עדכון — `frequency`/`scope` ב-`BonusAvailable`, `seder_id?` ב-`RemoveBonusPayload`, הסרת `once_per_day` | ✅ |
| `src/types/bonusType.type.ts` | חדש — entity + payloads + `BonusTypeFormValues` + `BonusTypePosition` + `DeleteResult` | ✅ |
| `src/api/bonusTypeApi.ts` | חדש — 7 פונקציות (list/get/create/update/delete/replaceOptions/replaceSedarim) | ✅ |
| `src/react-query/bonusTypes/{keys,queries,mutations,index}.ts` | חדש | ✅ |
| `src/react-query/index.ts` | הוספת re-export | ✅ |
| `src/components/attendance/table/BooleanBonusCell.tsx` + `SelectBonusCell.tsx` | תיקון — passes `seder_id` ב-DELETE | ✅ |
| `src/components/bonus-types/BonusTypesList.tsx` | חדש — self-contained tab עם state מקומי, mutations, ConfirmDialog | ✅ |
| `src/components/bonus-types/BonusTypeAddModal.tsx` | חדש — single POST, RHF, options-inline | ✅ |
| `src/components/bonus-types/BonusTypeEditModal.tsx` | חדש — Accordion עם basics-merged-options ו-sedarim, 3 mutations | ✅ |
| `src/components/bonus-types/BonusTypeBasicFields.tsx` | חדש — שדות בסיסיים + position picker + `slotBeforeDescription` prop | ✅ |
| `src/components/bonus-types/BonusTypeOptionsEditor.tsx` | חדש — `useFieldArray` + root-level error display | ✅ |
| `src/components/bonus-types/BonusTypeSedarimSelector.tsx` | חדש — search+checkboxes + "יש דיווחים" tag | ✅ |
| `src/components/bonus-types/BonusTypeSedarimField.tsx` | חדש — wrapper (Controller+Selector+LoadingPage) משותף ל-Add+Edit | ✅ |
| `src/components/ui/Accordion.tsx` + `AccordionItem.tsx` | חדש — collapsible | ✅ |
| `src/components/ui/ConfirmDialog.tsx` | חדש — variant danger/primary | ✅ |
| `src/components/ui/SectionHeader.tsx` + `FilterPills.tsx` + `ErrorPanel.tsx` | חדש — reusables | ✅ |
| `src/constants/bonusTypesColumns.ts` | חדש — 7 columns | ✅ |
| `src/utils/bonusLabels.ts` | חדש — תוויות עברית | ✅ |
| `src/pages/ManagementPage.tsx` | עדכון — טאב חדש "סוגי בונוסים" | ✅ |

### קבצים שעוד לא נוצרו (Chunks 5+6 — ⬜ ממתין)

| קובץ | סוג שינוי | רלוונטי ל-Chunk |
|------|-----------|------------------|
| `src/components/bonus-types/BonusTestPanel.tsx` | חדש — UI דיווח מינימלי לבדיקת המעגל | 5 |
| `src/components/bonus-types/BonusTestForm.tsx` | חדש (אופציונלי) — form פנימי של הפאנל | 5 |
| `src/pages/ManagementPage.tsx` | עדכון — הוספת טאב "בדיקת בונוסים" | 5 |
| `server/services/bonus.service.js` | עדכון — `getAvailableForSeder` ללא סינון `frequency`, `getReportsForAvreichim` חדש שמחזיר לכל התדירויות | 6 |
| `server/repositories/bonus.repository.js` | עדכון — `findReportsForAvreichim` (period-aware, לכל frequency) | 6 |
| `server/services/attendance.service.js` | עדכון — קריאה ל-API חדשה + סינון per-frequency של reported | 6 |
| `src/components/attendance/table/BooleanBonusCell.tsx` + `SelectBonusCell.tsx` | עדכון — תמיכה ב-disabled state ל-weekly/monthly/one_time + tooltips | 6 |
| `src/types/bonus.type.ts` | עדכון — ייתכן `period_*` fields ב-`BonusReported` | 6 |

### הערות מימוש

- כל הטפסים על RHF (`useForm` + `Controller` ל-custom controls).
- מודאלים על `Modal` reusable.
- ניהול הקטלוג: ראו `BonusTypesList`, `BonusTypeAddModal`, `BonusTypeEditModal`.
- ב-Chunk 5: `BonusTestPanel` עם form פשוט שמתאים את עצמו ל-`bonusType.frequency`:
  - `daily` → תאריך מלא
  - `weekly` → date picker שמייצג שבוע בחודש (השרת מחשב period_week אוטומטית מהתאריך)
  - `monthly` → year+month (השרת מחשב period_*)
  - `one_time` → ללא שדה תקופה
  - אם `scope='per_seder'` → גם seder selector
  - submit → POST `/api/bonus-reports`.
- ב-Chunk 6: הצגת weekly/monthly/one_time בטבלת הנוכחות דורשת **שאלות UX פתוחות** (איזה תאריך מייצג שבוע/חודש בקונטקסט "תאריך נבחר", מתי disabled וכו') — ראו תכנית `/.cursor/plans/bonus_types_remaining.plan.md`.

### סטטוס: 🟡 חלקי — CRUD ✅; BonusTestPanel + attendance integration ⬜

---

## שלב 4 — UX/UI

### מה הושלם

- **טאב "סוגי בונוסים"** (`/management`): טבלה עם עמודות שם/קוד/תדירות/scope/סוג ערך/סדרים/פעיל + כפתור "הוסף סוג בונוס" + filter pills (פעילים/מושבתים/הכל).
- **`BonusTypeAddModal`**: form יחיד (single submit) — שדות בסיסיים + position picker (start/end/after X) + sedarim selector + options inline כש-`value_type='select'`. סוגר אחרי הצלחה.
- **`BonusTypeEditModal`**: Accordion עם 2 sections —
  - "פרטים בסיסיים" עם options inline (אם select) — שמירה מאוחדת של basics+options (`updateMutation` + `replaceOptionsMutation`).
  - "שיוך לסדרים" — soft-deactivate `ConfirmDialog` לסדרים עם דיווחים.
  - `ConfirmDialog` של "שינויים לא שמורים" בסגירה כש-`isDirty`.
- **תוויות עברית** ל-enum values: `daily`→"יומי", `weekly`→"שבועי", `monthly`→"חודשי", `one_time`→"חד-פעמי", `per_avreich`→"לאברך", `per_seder`→"לאברך+סדר", `boolean`→"בוליאני", `select`→"בחירה" (ב-`utils/bonusLabels.ts`).
- **Edge cases מוטמעים**: חסימות לפי `reports_count`, "יש דיווחים" tags, hard vs soft delete messaging, root-level error display ל-options array.

### מה נשאר

- **`BonusTestPanel`** (Chunk 5): טאב/קומפוננטה במסך `/management` עם dynamic form לפי `bonusType.frequency`+`scope`, submit ל-POST `/api/bonus-reports`. כולל הצגת תוצאה (success/error toast).
- **תצוגת weekly/monthly/one_time בטבלת הנוכחות** (Chunk 6): שינוי `getAvailableForSeder` להחזיר את כל התדירויות, הרחבת cells להציג checkbox/dropdown לכל אחד בהתאם להקשר.

### סטטוס: 🟡 חלקי — CRUD UI ✅; reporting test panel ⬜; attendance integration ⬜

---

## קריטריוני קבלה

- [x] ניתן ליצור סוג בונוס חדש עם כל תדירות ו-scope דרך ה-UI.
- [x] ניתן לשייך בונוס לסדרים ולנהל אופציות דרך ה-UI.
- [x] בונוס קיים (mussar) ממשיך לעבוד ללא שינוי.
- [ ] ניתן לדווח בונוס weekly/monthly/one_time דרך BonusTestPanel וה-DB מתעדכן. **(Chunk 5)**
- [x] דיווח כפול לאותה תקופה נחסם עם שגיאה ברורה (server enforced; client UI יוצג עם BonusTestPanel).
- [x] שינוי frequency לסוג עם דיווחים נחסם.
- [x] מחיקת סוג עם דיווחים מבצעת is_active=0 בלבד.
- [ ] בונוסים שבועי/חודשי/חד-פעמי מוצגים בטבלת הנוכחות וניתן לסמן/לבטל מתוכה. **(Chunk 6 — נוסף ל-scope)**

---

## Future Refactor Opportunities

מתועד לעתיד — **לא לבצע עכשיו** (רשימה לזמן ניקוי טכני אחרי שהפיצ׳ר נסגר):

### A. BonusType Form Utils — קובץ עזרים משותף
- `bonusTypeToFormValues(bt, sortedList)` — כיום ב-`BonusTypeEditModal.tsx`.
- `formValuesToCreatePayload(values)` — כיום ב-`BonusTypeAddModal.tsx`.
- `applyApiErrorsToForm(err, setError)` — לוגיקת המיפוי `ApiError.fields → setError` שחוזרת בכל handler (Add submit, Edit submitBasics, Edit submitOptions).

קובץ מוצע: `client/src/components/bonus-types/bonusTypeForm.utils.ts`.

### B. `BonusTypeFormFields` — קומפוננטה מאוחדת לשני המודאלים
תוכל לקבל את כל ה-form props ולעטוף את ה-`<section><h4>...<BonusTypeBasicFields/></section>` + ה-Sedarim section. שני המודאלים יבדלו רק במנגנון השמירה (כפתור submit יחיד ב-Add, AccordionItem-ים עם שמירה per-section ב-Edit). היום שני המודאלים מחזיקים structure דומה.

### C. `useUnsavedChangesGuard` hook
hook גנרי שמקבל `isDirty` + `onClose` ומחזיר `{ handleRequestClose, dialog }`. ישמש גם את `BonusTypeEditModal` וגם מודאלים עתידיים (Ones, AuthorizedPhones וכו'). היום הקוד חוזר בערך אחד-לאחד בכל מודאל עם dirty state.

### D. Generic ApiError display strategy
החלטה אם להציג `submissionError` ב-3 מיקומים שונים (general/per-field/within-section) בצורה עקבית — כיום קצת ad-hoc (כל מודאל מחליט אחרת איפה להציג).

### E. Edit Modal: Unify sections layout with Add Modal
שני המודאלים משתמשים ב-2 sections עם אותו תוכן. ה-Edit עוטף ב-Accordion, ה-Add לא. שיקול: סטנדרטיזציה (גם Add כ-Accordion? או גם Edit כ-sections פתוחים?). תלוי בפידבק UX לטווח רחב.

### F. `mutations.ts` — generic `useInvalidateBonusTypesAndAttendance`
לוגיקת ה-`onSuccess` להחזיר invalidation על `bonusTypesKeys.all` + `attendanceKeys.all` חוזרת ב-5 mutations. אפשר להוציא ל-hook אחד או לעטוף ב-mutation factory.

---

## יומן שינויים

| תאריך | שלב | תיאור |
|-------|-----|-------|
| 2026-05-12 | 0 | Intake + master plan |
| 2026-05-12 | 1 | חידוד תכנון DB: מעבר מ-`period_week_end DATE` ל-4 עמודות int (`period_year/month/day/week`); UNIQUE טבעי אחד ב-DB; FK של `session_id` הופך `SET NULL`; הוספת תוכנית migration מלאה עם גיבוי + בדיקות בטיחות לפני/אחרי |
| 2026-05-12 | 1 | ✅ מיגרציה בוצעה ב-phpMyAdmin. נתונים נשמרו במלואם (24 דיווחים, 3 סוגי בונוסים, 7 שיוכי סדר). |
| 2026-05-13 | 2 | ✅ מימוש server: כתיבה מחדש של bonus.repository (CRUD מלא, period-aware), bonus.service (validations, period auto-compute, scope-based logic), הרחבת controller, named exports ב-router (דומיין יחיד). תיקון dbError.mapper לשם UNIQUE החדש + 3 מיפויים נוספים. עדכון attendance.service להחליף את הסינון הישן `once_per_day` בלוגיקה מבוססת `scope`+`seder_id`. |
| 2026-05-13 | 3 (Chunk 1/5) | ✅ תיקון שבירה בקליינט הקיים: בוטל `once_per_day` ב-`bonus.type.ts`, נוספו `frequency`+`scope` ל-`BonusAvailable`, נוסף `seder_id?` ל-`RemoveBonusPayload`. `BooleanBonusCell` ו-`SelectBonusCell` מעבירים `seder_id: sederId` ב-DELETE — מסיים את שגיאות `דורשת seder_id` מהשרת. typecheck נקי. |
| 2026-05-13 | 3 (Chunk 2/5) | ✅ שכבת נתונים ל-bonus types: `types/bonusType.type.ts` (entity + payloads + DeleteResult), `api/bonusTypeApi.ts` (7 פונקציות), `react-query/bonusTypes/` (keys + queries + 5 mutations עם invalidation של `bonusTypesKeys.all` + `attendanceKeys.all`). Re-export ב-`react-query/index.ts`. אין UI עדיין — תשתית ל-Chunks 3-5. typecheck נקי. |
| 2026-05-13 | 3 (Chunk 3/5) | ✅ טאב "סוגי בונוסים" ב-`/management` (read-only): `BonusTypesList.tsx` orchestrator, `bonusTypesColumns.ts` (7 עמודות), `bonusLabels.ts` (תוויות עברית). חולצו 3 reusables ל-`components/ui/`: `SectionHeader`, `FilterPills` (generic), `ErrorPanel`. ארכיטקטורה: קובץ אחד = קומפוננטה אחת, types/constants/utils/ui-reusables/domain-components בתיקיות נפרדות. typecheck נקי. |
| 2026-05-13 | 3 (Chunk 4/5) | ✅ CRUD מודאלים: הרחבת `GET /api/bonus-types/:id` להחזיר `reports_count` (server `findBonusTypeById`). 2 reusables חדשים ב-`components/ui/`: `Accordion`+`AccordionItem` (collapsible עם action button בכותרת), `ConfirmDialog` (generic על Modal עם variant danger/primary). 5 קומפוננטות domain ב-`components/bonus-types/`: `BonusTypeBasicFields` (RHF + disabledLockedFields tooltip), `BonusTypeOptionsEditor` (useFieldArray), `BonusTypeSedarimSelector` (search+checkboxes), `BonusTypeAddModal` (monolithic single POST), `BonusTypeEditModal` (3 AccordionItem + 3 mutations נפרדים + placeholderData מ-list cache + delete trigger). `BonusTypesList` הפך ל-self-contained (כמו OnesReminderSchedule): state למודאלים + useDeleteBonusTypeMutation + ConfirmDialog עם message ממוקד (hard vs soft delete לפי `reports_count`). `BonusTypeFormValues` נוסף לתוך `bonusType.type.ts` (בהתאם לקונבנציה של `PairFormValues`). `ManagementPage` לא השתנה. typecheck נקי. |
| 2026-05-13 | 3 (Chunk 4.1) | ✅ תיקוני UX ו-bug אחרי בדיקה ידנית של Chunk 4 (6 תיקונים): **#1** auto-open אופציות ב-Edit כש-`value_type='select'` (via `key="options-select"` + `defaultOpen` על ה-AccordionItem). **#2** position picker מחליף את שדה `display_order` החופשי — type חדש `BonusTypePosition` (`start`/`end`/`after:<id>`), select ב-`BonusTypeBasicFields` (משתמש ב-`Controller`), שרת מבצע רינדור מלא של כל `bonus_types.display_order` ל-0..n-1 דרך `renumberBonusTypeDisplayOrders` חדש ב-repository + `applyPosition` ב-service (transaction-safe). **#3** disable כפתורי שמירה לפי `dirtyFields` per-section (`basicsDirty`, `optionsDirty`, `sedarimDirty`). **#4** `SaveSectionButton` פנימי, כפתור שמירה כפול (כותרת + תחתית) בכל AccordionItem. **#5** `ConfirmDialog` ל-close עם שינויים לא שמורים (X / overlay / Escape / "סגור"). **#6** soft-deactivate לסדרים עם דיווחים: שכתוב `replaceBonusSedarim` ב-repository (DELETE רק אם אין דיווחים, אחרת `is_active=0`), פונקציה חדשה `findSederIdsWithReports`, `findBonusTypeById` מחזיר `sedarim_with_reports: number[]`, תג "יש דיווחים" ב-`BonusTypeSedarimSelector`, `ConfirmDialog` לפני שמירת sedarim שמסיר סדר עם דיווחים (משתמש מקבל רשימת שמות + הסבר ש-soft). אין שינויי DB. typecheck נקי. |
| 2026-05-13 | 3 (Chunk 4.3) | ✅ Edit Modal merge options inline + minimal dedup: **שינוי A** — מיזוג ה-AccordionItem הנפרד של "אופציות" אל תוך "פרטים בסיסיים" ב-`BonusTypeEditModal` (אותה החלטה ארכיטקטונית כמו ב-Add Modal מ-Chunk 4.2): `value_type` ו-options יושבים תחת אותה כותרת/category, עם **כפתור שמירה מאוחד** אחד (`handleSaveBasicsSection`) שמטפל בשני ה-mutations independent (`updateMutation` ו-`replaceOptionsMutation`) לפי `basicsDirty`/`optionsDirty`. ה-OptionsEditor נמצא ב-`slotBeforeDescription` של `BonusTypeBasicFields` (אותו prop שנוצר ב-4.2). `optionsError` מוצג בתוך ה-slot של options, `basicsError` בראש ה-AccordionItem. **שינוי B** — extract של `BonusTypeSedarimField.tsx` (component חדש): wrapper שמכיל `Controller` + `useQuery(sedarimQueries.list())` + `LoadingPage` + `BonusTypeSedarimSelector`. שני המודאלים (Add+Edit) משתמשים בו במקום ה-blob החזרתי; ב-Edit ה-`useQuery` המקורי לרשימת סדרים נשאר כי הוא צריך את ה-data לפיענוח שמות סדרים ב-`ConfirmDialog` של soft-deactivate (אותו cache, אין double fetch). **שינוי C** — `SaveSectionButton` עכשיו כולל בתוכו את ה-wrapper div (`mt-2 flex justify-end border-t border-(--color-border) pt-3`); הוסר משני ה-call sites — סך הכל ~6 שורות + עקביות. **שינוי D** — סקציית `Future Refactor Opportunities` חדשה בתיעוד (לפני ה-changelog) עם 6 הזדמנויות לניקוי טכני עתידי שזוהו תוך כדי הפיצ׳ר (BonusType form utils משותפים, BonusTypeFormFields מאוחד, useUnsavedChangesGuard hook גנרי, generic ApiError display, unify sections layout בין המודאלים, mutations dedup). **לא בוצע**: ה-refactor עצמו — רק תיעוד. typecheck נקי. |
| 2026-05-13 | 3 (Chunk 4.2) | ✅ תיקוני UX ו-bug אחרי בדיקה ידנית של Chunk 4.1 (5 תיקונים בקוד + 2 החלטות תיעוד): **#1** הסרת כפתור שמירה כפול ב-Edit Modal — נשאר רק הכפתור התחתון בכל AccordionItem (זרימה טבעית: קוראים תוכן → לוחצים שמור; פחות מתנגש עם toggle הכותרת). **#3** ב-Add Modal: שילוב `BonusTypeOptionsEditor` inline בתוך section פרטים בסיסיים בין הגריד ל-textarea של תיאור (כדי שהקשר בין `value_type=select` לבין האופציות יהיה ברור) — דרך `slotBeforeDescription?: ReactNode` חדש ב-`BonusTypeBasicFields`. בוטל ה-section הנפרד של "אופציות" ב-Add Modal. ב-Edit Modal הארכיטקטורה (3 AccordionItem עם mutations נפרדים) נשמרה. **#4** תיקון submit שנחסם: ב-`BonusTypeAddModal` עטיפת `handleSubmit` ב-`onSubmit` שקורא `clearErrors()` תחילה (לוודא ש-errors stale מ-`setError` קודם לא חוסמים את ה-handleSubmit); guard client-side לפני network: `value_type=select && options.length===0` → `setError('options', ...)` מיידי בלי roundtrip. ב-`BonusTypeOptionsEditor` הוספת תצוגת `errors.options.message`/`errors.options.root.message` (root-level error של array) ב-banner אדום מעל הרשימה. ב-`BonusTypeEditModal` הוספת `clearErrors()` בתחילת כל `handleSaveX` (basics, options, sedarim). **#5** תיקון bug של "checkmarks נעלמים" אחרי שמירת sedarim: ה-reset useEffect ב-`BonusTypeEditModal` קיבל dep array של `[bonusTypeQ.data?.id, bonusTypeQ.data?.updated_at, sortedBonusTypes]` — הבעיה ש-`sortedBonusTypes` מתרענן מה-list לפני שה-detail מסיים, וגם `bonus_types.updated_at` לא תמיד עולה אחרי sedarim-only save. תוקן ל-`[bonusTypeQ.dataUpdatedAt]` בלבד (timestamp של React Query שעולה בכל fetch מוצלח). **החלטות מתועדות**: **#2** option memory — בעת שינוי `value_type=select→boolean`, options נשמרות ב-DB כ-draft (`updateBonusType` משנה רק את העמודה ב-`bonus_types`, לא נוגע ב-`bonus_type_options`). חזרה ל-select מחזירה אותן אוטומטית. אין באג. **#6** close-on-success: Add Modal נסגר אחרי הצלחת submit (יצירה חד-פעמית); Edit Modal לא נסגר אחרי הצלחת כל save (3 mutations נפרדים → משתמש בוחר מתי לסיים, סגירה דרך "סגור" עם `ConfirmDialog` ל-dirty). זאת ההתנהגות הנכונה. **#7 (out of scope)**: הצגת בונוסים שבועיים/חודשיים בטבלת הנוכחות — יצא כ-Chunk עתידי (5/X) — דורש הרחבת `getAvailableForSeder` + `findDailyReportsForAvreichim` ב-server, החלטות UX (איזה תאריך מייצג שבוע/חודש, האם להציג בכל ימי השבוע), ועדכון cells. typecheck נקי. |
