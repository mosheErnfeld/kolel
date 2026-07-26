# לוח שנה / ימי פעילות (M1)

> עודכן לאחרונה: 2026-07-16
> מודול M1 מתוך [מפת הדרכים של התקנון](../takanon-roadmap.md). שלב 1 של המודול: **מידע בלבד** -
> הלוח נבנה ומוצג, אך הנוכחות, הטלפון וה-auto-exit **לא** קוראים ממנו (חיבורם = פיצ'ר המשך נפרד).

## מטרה עסקית

מקור-אמת יחיד לשאלה "מה קורה בכל תאריך בכולל": האם יום לימוד או לא, אילו סדרים פעילים בו
ובאילו שעות (כולל חריגות - תענית ציבור, ר"ח, בה"ב), ולאיזו תקופה בשם (זמן / בין הזמנים) התאריך
שייך. בלי זה, "הגעה כל ימי החודש" (סעיף 3 בתקנון) אינה ניתנת לחישוב - זהו הבסיס לכל מנוע המילגה
(M3 והלאה). המשתמש: מנהל / מזכיר הכולל בלבד.

## שלבים רלוונטיים לפיצ'ר זה

- [x] שלב 1 - DB
- [x] שלב 2 - Server
- [ ] שלב 3 - Client
- [x] שלב 4 - UX/UI

**בנייה מדורגת בתוך הפיצ'ר:**
- **חלק א' - ליבה:** תקופות + תבנית שבועית פר-סדר + ימים חריגים + עמוד לוח שנה. עונה על קריטריון
  הקבלה במלואו. בסיומו - אימות על נתונים חיים: הגדרת הזמן הנוכחי האמיתי.
- **חלק ב' - תבניות חריגה:** שכבת נוחות מעל הליבה ("ר"ח" מוגדר פעם אחת ומוחל על תאריכים).

## In Scope / Out of Scope

**בפנים:**
- 4 טבלאות חדשות (חלק א'): תקופות, תבנית שבועית פר-סדר, override יום, override סדר-ביום.
- חלק ב': 2 טבלאות תבניות + החלת תבנית על תאריכים.
- Endpoint קריאה מרכזי ("מה קורה בטווח תאריכים") + CRUD לתקופות/תבניות/חריגות.
- עמוד חדש "לוח שנה" בניווט הראשי - תצוגת חודש, ניהול תקופות, עריכת יום.
- **אפס נגיעה בטבלאות קיימות** - גם לא עמודה חדשה ב-`sedarim`. לכן אין צורך בבדיקות תאימות
  טלפון בשלב זה (`phone.mdc`) - הטלפון לא קורא ולא כותב לאף טבלה חדשה.

**בחוץ (לא בפיצ'ר זה):**
- קריאת הלוח ע"י הנוכחות / חלון הטלפון / auto-exit / התצוגות הקיימות - פיצ'ר המשך (ראה "מפת
  אינטגרציה" למטה).
- תאריך עברי (תצוגה או הגדרה) - יידרש בעתיד; מעצבים כך שלא ייחסם.
- כללים חוזרים אוטומטיים (עברי או לועזי "כל X בחודש") - הוכרע: הכל ידני, עם תבניות כנוחות.
- נעילת חודש מפני עריכות - יוכרע ב-M3.
- סדר חצות / חוצה-יום - M10. בלוח הוא מקבל ימי פעילות כמו כל סדר; פרשנות הלילה נדחית.
- הרשאות מדורגות - כל משתמשי הניהול שווים, כמו בשאר המערכת.

## שאלות פתוחות + החלטות שאושרו

| שאלה | החלטה | תאריך |
|------|--------|-------|
| ברירת מחדל לימי פעילות | **תבנית שבועית פר-סדר**; הבסיס המצוי א'-ה'; fallback א'-ה' לסדר שטרם הוגדרה לו תבנית | 2026-07-12 |
| הגדרת יום חריג | **ידני פר-תאריך** בלבד (בלי לוח עברי); **דריסה מלאה פר-סדר**: ביטול סדר, שינוי שעת התחלה וגם שעת סיום | 2026-07-12 |
| תבניות חריגה | **"חותמת"**: תבנית שומרת כללים לשימוש חוזר; מוחלת ידנית על תאריכים; עריכת תבנית משפיעה רק על החלות חדשות; אפשר חריגה חד-פעמית בלי תבנית | 2026-07-12 |
| חופשה / תקופות | השנה מחולקת ל**תקופות בשם ברצף מלא** מסוג זמן / בין הזמנים; "חופשה" = תקופת בין הזמנים (ישות אחת); חפיפה נחסמת, פער = אזהרה | 2026-07-12 |
| יום בודד ללא לימודים בתוך זמן | קיים - **מצב-יום** (override), לא תקופה | 2026-07-12 |
| היררכיה | ברירת המחדל של יום נגזרת מסוג התקופה + התבנית השבועית; **הגדרה ידנית על תאריך גוברת לשני הכיוונים** (יום לימוד בתוך בין הזמנים - נדרש לסעיף 28; אין-לימודים בתוך זמן; שעות שונות) | 2026-07-13 |
| שינוי שעות - יחסי או מוחלט | **קלט**: יחסי ("+10 דק'") או מוחלט ("9:40") בכל מקום, לבחירת המגדיר; **רישום על תאריך**: תמיד השעה המוחלטת שחושבה ברגע השמירה/ההחלה; תבנית שומרת את הכלל כפי שהוגדר (מתכון) | 2026-07-13 |
| "יום בחודש" חוזר | הכוונה הייתה לר"ח (עברי) - נשאר ידני עם תבנית; אין כלל חוזר אוטומטי | 2026-07-13 |
| תאריך עברי | לא עכשיו; לא לחסום את הדלת | 2026-07-12 |
| מיקום ב-UI | **עמוד חדש "לוח שנה"** בניווט הראשי | 2026-07-12 |
| זרימת עבודה | הגדרת זמן שלם מראש בתחילתו (תקופה + חריגות) + תיקונים נקודתיים שוטפים | 2026-07-12 |
| אופן בנייה | **מדורג**: חלק א' ליבה, אימות על הזמן הנוכחי, ואז חלק ב' תבניות | 2026-07-13 |
| עריכת עבר | מותרת בשלב המידע-בלבד; שאלת הנעילה תוכרע ב-M3 | 2026-07-12 |
| נגיעה בקיים | אין. `sedarim` נשאר הבעלים של שעות הבסיס; הלוח שומר רק סטיות | 2026-07-12 |
| שדות אודיט | `created_at`/`updated_at`/`updated_by` + FK ל-`users` (`SET NULL`) בכל הטבלאות; בלי `created_by` (הקונבנציה הרווחת במערכת) | 2026-07-13 |
| מחיקת סדר | `ON DELETE CASCADE` על `seder_id` בטבלאות הלוח - עקבי עם המערכת; שער-הגנה על מחיקת סדר עם נתונים = חוב רואדמאפ (לפני M3) | 2026-07-13 |
| תבנית ביצירת סדר | נדחה - נשאר fallback א'-ה' מסומן `source:"fallback"`; שדה ימי-פעילות בטופס יצירת-סדר = חוב רואדמאפ (לפני M3) | 2026-07-13 |
| אילו סדרים בלוח | הסדרים הפעילים כרגע (`is_active=1`) לכל הטווח; סדר שכובה נעלם גם מתאריכי עבר (מודע - קשור לחוב ה-versioning) | 2026-07-13 |
| חוזה עריכת יום | `PUT /days/:date` = replace-מלא של היום (הלקוח שולח מצב שלם; מה שלא נשלח - נמחק); הסרת override בודד = שליחת היום בלעדיו | 2026-07-13 |
| סדר חוצה-יום בלוח | גידור: ביטול נתמך; override-שעות חסום בוולידציה עד M10 | 2026-07-13 |
| סדר שלבים 3-4 | מפרט ה-UX (סעיף שלב 4) מאושר לפני מימוש ה-Client (שלב 3), לפי feature-workflow | 2026-07-13 |
| מעמד `day_type` | **נגזרת-נוחות, לא נשא-אמת.** מקור-האמת התפעולי ל"התקיים לימוד / האברך היה אמור להגיע" הוא **פר-סדר** ("סדר פעל בתאריך בתוך התקופה"), לא `day_type`. `day_type` נשאר רק לכיבוי/הדלקה של כל הסדרים יחד (en-masse) ולנשיאת `reason` ברמת-יום. **אסור** ל-M3 ולמנועי-המילגה לגזור "יום לימוד" מ-`day_type==='learning'`. פישוט פיזי של השכבה (העברת שער ה-resolver מ-`day_type` ל-`period_type` ו/או קיפול `day_type` לפר-סדר) - נשקל בשער-הכניסה ל-M3, לא ב-M1 | 2026-07-21 |

## עקרונות המודל (חוזה לכל השלבים)

1. **מקור-אמת אחד:** שעות הבסיס וימי הפעילות הבסיסיים - בתחום הסדר; הלוח מחזיק תקופות + סטיות
   בלבד. שעה על override היא נתון שהוחלט (חותמת), לא שכפול.
2. **חישוב מצב יום** (סדר ההכרעה): override-יום אם קיים ← אחרת סוג התקופה (זמן=לימוד,
   בין הזמנים=אין לימוד) ← יום ללא תקופה = "לא מוגדר" (אזהרה).
3. **חישוב מצב סדר-ביום:** ביום לימוד - הסדר פעיל אם היום בתבנית השבועית שלו **או** שיש לו
   override עם שעות (כך נתמך "סדר מיוחד ליום שישי" חד-פעמי); override ביטול מכבה אותו. שעות:
   override אם יש, אחרת שעות הבסיס מ-`sedarim`.
4. **תבנית שבועית עם תאריך-תחולה** (`effective_from`, בדפוס `reminder_schedule` הקיים) - כדי
   שחישובים היסטוריים עתידיים (M3) יידעו אילו ימים נחשבו בכל חודש.
5. **הכל נתוני תצורה** הניתנים לעריכה ב-UI - אפס מספרים קשיחים בקוד (עיקרון 1 של מפת הדרכים).
6. **`day_type` הוא נגזרת-נוחות, לא נשא-אמת** (הוכרע 2026-07-21): מקור-האמת התפעולי לשאלה "התקיים
   לימוד / האברך היה אמור להגיע" הוא פר-סדר - "סדר פעל בתאריך בתוך התקופה". `day_type` משמש רק
   לכיבוי/הדלקה של כל הסדרים יחד ולנשיאת `reason` ברמת-יום. מנועי המילגה (M3 והלאה) גוזרים
   "יום לימוד" מהסדרים הפעילים בפועל, לא מ-`day_type`. פישוט פיזי של השכבה = חוב מתועד בשער-הכניסה
   ל-M3 (ראה מפת הדרכים).

---

## שלב 1 - DB

### שינויים (SQL להריץ ב-phpMyAdmin) - חלק א'

```sql
-- תקופות בשם (זמן / בין הזמנים)
CREATE TABLE `calendar_periods` (
  `id` INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  `name` VARCHAR(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `period_type` ENUM('zman','bein_hazmanim') COLLATE utf8mb4_unicode_ci NOT NULL,
  `start_date` DATE NOT NULL,
  `end_date` DATE NOT NULL,
  `note` VARCHAR(250) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `updated_by` INT DEFAULT NULL,
  KEY `idx_calendar_periods_range` (`start_date`, `end_date`),
  KEY `fk_calendar_periods_updated_by` (`updated_by`),
  CONSTRAINT `fk_calendar_periods_updated_by` FOREIGN KEY (`updated_by`) REFERENCES `users`(`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- תבנית שבועית פר-סדר, עם תאריך-תחולה (דפוס reminder_schedule)
CREATE TABLE `seder_activity_patterns` (
  `id` INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  `seder_id` INT NOT NULL,
  `effective_from` DATE NOT NULL,
  `sun` TINYINT(1) NOT NULL DEFAULT 0,
  `mon` TINYINT(1) NOT NULL DEFAULT 0,
  `tue` TINYINT(1) NOT NULL DEFAULT 0,
  `wed` TINYINT(1) NOT NULL DEFAULT 0,
  `thu` TINYINT(1) NOT NULL DEFAULT 0,
  `fri` TINYINT(1) NOT NULL DEFAULT 0,
  `sat` TINYINT(1) NOT NULL DEFAULT 0,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `updated_by` INT DEFAULT NULL,
  UNIQUE KEY `uq_seder_pattern_from` (`seder_id`, `effective_from`),
  KEY `fk_pattern_updated_by` (`updated_by`),
  CONSTRAINT `fk_pattern_seder` FOREIGN KEY (`seder_id`) REFERENCES `sedarim`(`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_pattern_updated_by` FOREIGN KEY (`updated_by`) REFERENCES `users`(`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- override ברמת יום שלם (אין-לימודים בתוך זמן / יום לימוד בתוך בין הזמנים)
CREATE TABLE `calendar_day_overrides` (
  `id` INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  `date` DATE NOT NULL,
  `day_type` ENUM('no_learning','learning') COLLATE utf8mb4_unicode_ci NOT NULL,
  `reason` VARCHAR(250) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `updated_by` INT DEFAULT NULL,
  UNIQUE KEY `uq_day_override_date` (`date`),
  KEY `fk_day_override_updated_by` (`updated_by`),
  CONSTRAINT `fk_day_override_updated_by` FOREIGN KEY (`updated_by`) REFERENCES `users`(`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- override ברמת סדר-ביום (ביטול / שעות שונות); שעות נשמרות תמיד מוחלטות
CREATE TABLE `calendar_seder_overrides` (
  `id` INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  `date` DATE NOT NULL,
  `seder_id` INT NOT NULL,
  `is_canceled` TINYINT(1) NOT NULL DEFAULT 0,
  `start_time` TIME DEFAULT NULL,
  `end_time` TIME DEFAULT NULL,
  `note` VARCHAR(250) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `updated_by` INT DEFAULT NULL,
  UNIQUE KEY `uq_seder_override_date` (`date`, `seder_id`),
  KEY `fk_seder_override_updated_by` (`updated_by`),
  CONSTRAINT `fk_override_seder` FOREIGN KEY (`seder_id`) REFERENCES `sedarim`(`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_seder_override_updated_by` FOREIGN KEY (`updated_by`) REFERENCES `users`(`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
```

הערות:
- `start_time`/`end_time` ב-override: `NULL` = ללא שינוי מהבסיס. `is_canceled=1` גובר על שעות.
- אין seed: סדר בלי שורת תבנית = fallback א'-ה' בשירות; שמירה ראשונה מה-UI יוצרת שורה.
  ה-fallback מסומן גלוי בתגובת ה-API (`source: "fallback"`). הוספת שדה ימי-פעילות לטופס
  יצירת-סדר (ברירת מחדל א'-ה') - נדחתה במודע; מתועדת ברואדמאפ כחוב לסגירה לפני M3.
- אכיפת אי-חפיפת תקופות - בשירות (טרנזקציה + בדיקה), לא ב-DB.
- FK של `seder_id` = `ON DELETE CASCADE` - עקבי עם המערכת (מחיקת סדר היא פיזית ומוחקת את
  כל נתוניו). שער-הגנה על מחיקת סדר עם נתונים = חוב ברואדמאפ (מומלץ מיד אחרי M1, חובה לפני M3).
- סדר חוצה-יום (חצות): ביטול ביום מסוים נתמך; override-שעות נחסם בוולידציה
  (`start_time<end_time`) עם שגיאה ברורה עד M10. ב-M1 אין חישובי-משך, ולכן תצוגת שעות
  הבסיס (23:00→09:00) אינה נשברת.

### חלק ב' - תבניות חריגה (SQL סופי יוגש בתחילת חלק ב')

- `calendar_templates` - שם, תיאור.
- `calendar_template_rules` - שורה פר-סדר: פעולה (ביטול / התאמת שעות), התחלה/סיום כ-(מצב:
  יחסי/מוחלט, ערך). התבנית שומרת את הכלל **כפי שהוגדר**.
- `ALTER TABLE calendar_seder_overrides ADD applied_template_id INT NULL` - תיעוד מקור בלבד
  (חותמת), לא קישור חי.

### סטטוס: ✅ בוצע (2026-07-14)

ארבע הטבלאות (חלק א') נוצרו ב-phpMyAdmin. אומת מול `kolel.sql` המעודכן: PK + AUTO_INCREMENT,
האינדקסים (`idx_calendar_periods_range`, `uq_seder_pattern_from`, `uq_day_override_date`,
`uq_seder_override_date`), וכל 6 ה-FK (4 ל-`users` = `SET NULL`, 2 ל-`sedarim` = `CASCADE`) -
קיימים ותואמים לתכנית במלואם. חלק ב' (תבניות חריגה) יוגש בהמשך כ-DB נפרד.

---

## שלב 2 - Server

### Endpoints חדשים / משתנים (חלק א')

| Method | Path | Auth | תיאור |
|--------|------|------|-------|
| `GET` | `/api/calendar/days?from=&to=` | ✓ | מודל הקריאה המרכזי: לכל תאריך בטווח - תקופה, מצב-יום, ולכל סדר מצב+שעות אפקטיביות |
| `GET` | `/api/calendar/periods` | ✓ | רשימת תקופות (ממוינת לפי תאריך) |
| `POST` | `/api/calendar/periods` | ✓ | יצירת תקופה; `PERIOD_OVERLAP` 409 בחפיפה |
| `PUT` | `/api/calendar/periods/:id` | ✓ | עריכה (שם/סוג/טווח); אותה ולידציה |
| `DELETE` | `/api/calendar/periods/:id` | ✓ | מחיקה (ה-overrides בתאריכים נשארים - עצמאיים) |
| `GET` | `/api/calendar/patterns` | ✓ | תבנית שבועית אפקטיבית + היסטוריה לכל הסדרים הפעילים |
| `POST` | `/api/calendar/patterns` | ✓ | שורת תבנית חדשה `{ seder_id, effective_from, days }`; `PATTERN_EXISTS` 409 |
| `DELETE` | `/api/calendar/patterns/:id` | ✓ | מחיקת שורה (תיקון טעות) |
| `PUT` | `/api/calendar/days/:date` | ✓ | **replace-מלא** טרנזקציוני של יום שלם: `{ day_type?, reason?, sedarim?: [{ seder_id, is_canceled?, start_time?, end_time?, start_offset_minutes?, end_offset_minutes?, note? }] }`; override שלא נשלח - נמחק |
| `DELETE` | `/api/calendar/days/:date` | ✓ | ניקוי כל ה-overrides של היום (חזרה לברירת המחדל) |

חלק ב' מוסיף: CRUD תבניות + `POST /api/calendar/templates/:id/apply { dates: [] }` -
פותר את הכללים לשעות מוחלטות וכותב seder-overrides בטרנזקציה.

#### דוגמת תגובה - `GET /api/calendar/days`

```json
{
  "from": "2026-09-01", "to": "2026-09-30",
  "days": [
    {
      "date": "2026-09-13",
      "period": { "id": 3, "name": "זמן אלול", "period_type": "zman" },
      "day_type": "learning",
      "day_type_source": "default",
      "reason": null,
      "sedarim": [
        { "seder_id": 1, "operates": true, "start_time": "09:40:00",
          "end_time": "13:00:00", "source": "override", "note": "ר\"ח" },
        { "seder_id": 2, "operates": false, "source": "canceled", "note": "תענית" }
      ]
    }
  ]
}
```

`source`: `pattern` (ברירת מחדל) / `fallback` (סדר ללא שורת תבנית - א'-ה' מהשירות, גלוי
במכוון) / `override` (שעות שונות) / `canceled` / `off_pattern` (פעיל ביום שמחוץ לתבנית דרך
override). יום ללא תקופה: `period: null` + `day_type: "undefined"`.

### קבצים שמשתנים

- `server/routes/calendar.router.js`, `server/controllers/calendar.controller.js`,
  `server/services/calendar.service.js`, `server/services/calendar.validate.js` (+ בדיקות),
  `server/services/calendar.resolver.js` (+ בדיקות), `server/repositories/calendar.repository.js` - חדשים.
- `server/app.js` - רישום `app.use("/api/calendar", calendarRouter)`.
- `server/utils/time.js` - הוספת `secondsToTime` (הופכי ל-`timeToSeconds` הקיים).
- `server/utils/dbError.mapper.js` - רישום `uq_day_override_date`/`uq_seder_override_date` → `DATE_OVERRIDE_CONFLICT`.
- **שום קובץ קיים אחר לא נגעים בו** - אפס שינוי בקוד נוכחות/טלפון/auto-exit.

### לוגיקה / כללי עסק

- סדר הכרעת מצב-יום ומצב-סדר: כמפורט ב"עקרונות המודל" למעלה. המימוש: `calendar.resolver.js`
  (`resolveDays`) - מודול טהור לחלוטין, אפס I/O, מקבל נתונים גולמיים לטווח ומחזיר `days[]`.
- קלט שעות יחסי - `start_offset_minutes`/`end_offset_minutes` (דקות, יכול שלילי) מול שעות-הבסיס
  של הסדר; מומר לשעה מוחלטת **בעת השמירה** ב-`resolveOverrideHours` (`calendar.validate.js`) -
  נשמר מוחלט. אסור לשלוח גם מוחלט וגם יחסי לאותו סדר.
- ולידציות: `from<=to` + פורמט (`INVALID_RANGE`), טווח קריאה מוגבל ל-366 יום (כמו export -
  `RANGE_TOO_LARGE`), `start_time<end_time` אחרי פתרון השעות ב-override, תקופה:
  `start_date<=end_date` + אי-חפיפה. `reason` דורש `day_type` (מונע no-op שקט).
- שגיאות: `MISSING_PARAMS` / `INVALID_RANGE` / `RANGE_TOO_LARGE` / `PERIOD_OVERLAP` /
  `PATTERN_EXISTS` / `SEDER_NOT_FOUND` / `DATE_HAS_NO_CHANGES` / `SEDER_OVERRIDE_TIME_INVALID` /
  `VALIDATION_ERROR` / `DATE_OVERRIDE_CONFLICT` (409, backstop ל-race על כתיבה מקבילית).
- רשימת הסדרים בכל יום = הסדרים הפעילים כרגע (`is_active=1`) - כלל מפורש; סדר שכובה אינו
  מוצג גם בתאריכי עבר (ראה חוב versioning ברואדמאפ). סדר שאינו בתבנית/fallback וללא override
  מפורש - לא מופיע ב-`sedarim[]` של אותו יום (לא "מבוטל", פשוט לא רלוונטי).
- `PUT /days/:date` = replace-מלא: הלקוח שולח את המצב הרצוי השלם של היום; override שלא
  נשלח - נמחק. הסרת חריגה בודדת = שליחת היום בלעדיה. payload ריק לגמרי (בלי `day_type` וגם
  בלי אף `sedarim`) → `DATE_HAS_NO_CHANGES` 400; לניקוי מלא יש להשתמש ב-`DELETE`.
- ולידציית `start_time<end_time` חלה על כל override - ובפועל חוסמת override-שעות לסדר
  חוצה-יום (חצות) עם שגיאה ברורה (`SEDER_OVERRIDE_TIME_INVALID`); ביטול (`is_canceled`) נתמך
  גם לחצות. תמיכה מלאה - M10.

### סטטוס: ✅ בוצע (2026-07-15)

מומש לפי מבנה 2-pre (תשתית סטנדרט - `server-principles.mdc`, גבול שגיאות מרכזי,
`withTransaction`, `node:test`) → 2a (CRUD תקופות+תבניות) → 2b (resolver + עריכת יום).
64 בדיקות `node:test` (resolver + validate) ירוקות; אומת חי מול נתונים אמיתיים (CRUD מלא,
replace-מלא, יחסי/מוחלט, כל קודי השגיאה) - `docs/dev-setup.md`. אפס שינוי בנוכחות/טלפון/auto-exit.

---

## שלב 3 - Client

### קבצים שמשתנים

| קובץ | סוג שינוי |
|------|-----------|
| `src/types/calendar.type.ts` | חדש |
| `src/api/calendarApi.ts` | חדש |
| `src/react-query/calendar/` (queries + mutations) | חדש |
| `src/pages/CalendarPage.tsx` | חדש - route `/calendar` |
| `src/components/calendar/` | חדש: `MonthGrid`, `DayCell`, `DayPanel` (מצב יום-בודד/קבוצה), `PeriodPopover`, `SederPatternPopover` |
| ראוטר + רכיב הניווט הקיימים | הוספת הקישור "לוח שנה" |

### הערות מימוש

- טפסים ב-react-hook-form (תקופה, עריכת יום/קבוצה, תבנית שבועית); `Controller` לרכיבים בלי ref.
- החלפת חודש = החלפת query key עם `keepPreviousData` - חובה `LoadingOverlay` +
  `isPlaceholderData` סביב כל ענף הרינדור (כולל מצבי-ריק), לפי ה-rule הקיים.
- קלט שעות בעריכת יום: מתג "שעה מדויקת / הזזה בדקות" - שניהם נשלחים לשרת כקלט, נשמר מוחלט.
- שימוש ב-tokens קיימים (`TONE_STYLES`, `ValidityBadge` כהשראה לצבעי מצב) - ה-`Drawer` הקיים
  **לא** משמש בפיצ'ר הזה; `DayPanel`/`PeriodPopover`/`SederPatternPopover` הם רכיבים חדשים
  לפי מפרט ה-UX (פאנל בתוך העמוד ופופ-אפים מעוגנים, לא מודאל צף - ראה שלב 4).
- בחירת-קבוצה (גרירה על תאי `MonthGrid`) ושמירה מרובה: קריאות `PUT /days/:date` נפרדות
  פר-יום דרך `Promise.allSettled` - תוצאה חלקית מוצגת, אין rollback (ראה "שמירה מרובה" בשלב 4).
- מימוש ה-Client מתחיל רק אחרי אישור מפרט ה-UX (סעיף "שלב 4" במסמך משמש כמפרט ומאושר
  בפתיחת שלב זה) - לפי feature-workflow.

### סטטוס: ⬜ ממתין

---

## שלב 4 - UX/UI

### מודל אינטראקציה

- **עמוד "לוח שנה"** בניווט הראשי: ניווט חודשים (RTL) + כפתור "היום". רשת שבועית מלאה א'-ש'
  (שישי/שבת מוצגים - ייתכן סדר מיוחד). פס תקופות דק מעל הרשת (לחיץ - ראה "ניהול תקופות" למטה)
  + מקרא-סדרים קטן בכותרת (לחיץ - ראה "תבנית שבועית" למטה).
- **תא-יום מינימלי**: מספר היום, גוון רקע לפי סוג התקופה, ועד כמה נקודות-סדר קטנות (פעיל /
  שעות שונות / מבוטל) + תג "אין לימודים". כל הפירוט הטקסטואלי עובר לפאנל - לא נדחס לתא, כדי
  לשמור על קריאוּת הרשת ("מבט-על" על צורת החודש/התקופה).
- **פאנל עריכה בתוך העמוד** (לא Drawer/מודאל צף) - נפתח מתחת לרשת ודוחף אותה, לא מכסה אותה.
  שני מצבים לפי הבחירה על הרשת:
  - **יום בודד** (קליק): פירוט לכל סדר - פעיל/מבוטל, שעות אפקטיביות, ומקור ("בסיס" / "חריגה"
    / "מבוטל" / "מחוץ לתבנית"); עריכה: מצב-יום, ביטול פר-סדר, שעות (מדויק/הזזה), סיבה. חיצי
    "יום קודם / יום הבא" בכותרת הפאנל - דפדוף בין ימים בלי לחזור וללחוץ על הרשת.
  - **קבוצת ימים** (גרירה על הרשת - בחירת טווח): אותו פאנל במצב "החל על X ימים נבחרים" -
    מצב-יום + ביטול פר-סדר לכל הימים בבחירה יחד; כפתור "החל על X ימים" יחיד. זה הפתרון
    ל"הגדרת זמן שלם מראש" (שורת "זרימת עבודה" בטבלת ההחלטות) - בלי לפתוח/לסגור פאנל פר-יום.
- **ניהול תקופות**: לחיצה על פס-תקופה פותחת פופ-אפ מעוגן בדיוק מתחת לפס שנלחץ (לא Drawer
  נפרד/מרוחק) - טופס שם/סוג/טווח + מחיקה; באנר אזהרה על פערי כיסוי.
- **תבנית שבועית פר-סדר**: לחיצה על סדר במקרא פותחת פופ-אפ מעוגן - שבעה מתגי ימים + תאריך-
  תחולה + קישור להיסטוריה.

### שמירה מרובה (בחירת-קבוצה) - התנהגות כשלים

כל יום נשמר בקריאת `PUT /days/:date` נפרדת (אין endpoint בולק בשרת) - כלומר שמירת קבוצה היא
כמה קריאות בלתי-תלויות. **שקיפות חלקית, לא all-or-nothing**: כל קריאה מצליחה/נכשלת בפני עצמה;
בסיום מוצגת תוצאה פשוטה ("4 מתוך 5 ימים נשמרו") והבחירה נשארת פתוחה לתיקון הימים שנכשלו - לא
מבטלים ימים שכבר נשמרו בהצלחה כדי "לשמור על עקביות" (rollback יקר מדי מול תועלת נמוכה כאן).

### Edge cases ומצבי שגיאה

- אין אף תקופה מוגדרת - מצב ריק עם הכוונה ("הגדר את הזמן הנוכחי").
- יום ללא תקופה - מסומן ויזואלית כ"לא מוגדר", לא נעלם.
- חפיפת תקופות - שגיאת שרת מוצגת בפופ-אפ עריכת התקופה; פער - אזהרה בלבד.
- override על יום חופשה - נחסם בהתאם להיררכיה, אלא אם היום סומן ידנית כיום לימוד.
- מחיקת override מחזירה לברירת המחדל בלי להשאיר שאריות.
- שמירת קבוצה עם כשלים חלקיים - ראה "שמירה מרובה" למעלה.

### סטטוס: ✅ בוצע (2026-07-16)

מפרט מחייב לשלב 3: רשת + פאנל-בתוך-העמוד (לא Drawer) עם שני מצבים (יום בודד / קבוצה בגרירה)
+ פופ-אפים מעוגנים לתקופות ולתבנית השבועית + שמירה-מרובה בשקיפות חלקית. הבא בתור: שלב 3 - Client.

### שינוי-החלטה מתועד (מימוש שלב 3 - יחידות 1-3, 2026-07-22)

בעת מימוש ה-Client התגלה **אילוץ גובה-מסך** שחייב עידון של מפרט-ה-UX למעלה. השינויים תקפים ומאושרים; הם מעדנים את המפרט, לא סותרים את מטרתו:

- **פאנל-צדי במקום פאנל-תחתון.** המפרט קבע "פאנל שנפתח מתחת לרשת ודוחף אותה". בפועל, על מסך-לפטופ הרשת כבר גוללת בתוך עצמה, ופאנל-תחתון ייצר גלילה-כפולה. ההכרעה: **פאנל-צדי** (מנצל את הרוחב, לא נלחם על הגובה) - נפתח רק בבחירת-יום ונסגר, ואז הרשת חוזרת לרוחב-מלא (הבחנה מ-split-view תמידי שנדחה). כמשלים לפינוי-גובה: הידוק-הרשת + העברת מקרא-הסדרים לכותרת (שגם משמש עוגן-עליון לפופ-אפ-התבנית של יחידה 4). מודל שני-המצבים (יום-בודד / קבוצה) נשמר - מצב-הקבוצה ייבנה ביחידה 5 על מיכל-פאנל גנרי (`SidePanel`).
- **`day_type` = נגזרת-נוחות, לא נשא-אמת** (הוכרע 2026-07-21; ראה טבלת-ההחלטות ועקרון-מודל 6): בעריכת-יום `day_type` נשלח ב-`PUT` רק כ-override אמיתי; רצף `learning`->`no_learning`->`learning` נפתר בצד-לקוח (`no_learning` => `sedarim:[]`), בלי תשתית-שרת שמעמיקה את `day_type`.
- **התנהגות עריכת-סדר בפאנל (בפועל):** לכל סדר-פעיל מוצגת שורה עם מצב תלת-אפשרי - "ברירת-מחדל" / "מבוטל" / "שעות מותאמות" (מדויק או הזזה-בדקות). שורת-סדר עם override קיים **נפתחת כ"שעות מותאמות"** (הבורר והתג מסכימים); בחירת **"ברירת-מחדל" על סדר-override = הסרת ה-override** (מתאפשר גם בגלל שהשרת הוא replace-מלא). מקור-`off_pattern` (override על יום מחוץ-לתבנית) חוזר ל"לא פועל" בהסרה.
- **חשיפת שגיאות-שמירה:** כל שגיאת-שרת בשמירת-יום (כולל שגיאות פר-סדר עם `fields`, למשל `SEDER_OVERRIDE_TIME_INVALID`) מוצגת בפאנל.

פירוט-הביצוע המלא של יחידה 3 (6 שלבים) בתכנית-האב `.cursor/plans/takanon_m1_unit3_daypanel_18d68652.plan.md`. **סטטוס "שלב 3 - Client" הכולל וקריטריוני-הקבלה יסונכרנו בסיום שלב-ה-Client (אחרי יחידות 4-5).**

---

## מפת אינטגרציה לשלב ההמשך (מתועד כאן, מחוץ לפיצ'ר)

כשיוחלט שהמערכת "עוקבת אחרי הלוח", אלו הצרכנים שיחוברו - כולם קוראים היום את
`sedarim.start_time/end_time` ישירות:

| צרכן | מה ישתנה |
|---|---|
| `phone/phone_modules/presence.js` | חלון הדיווח הטלפוני לפי שעות היום בפועל + חסימה ביום ללא לימוד |
| `server/services/attendance.service.js` | `arrived_on_time`/`stayed_to_end` מול שעות היום בפועל |
| `auto-exit.job.js` | סגירה אוטומטית לפי שעת הסיום של היום בפועל |
| תצוגות יומי/שבועי/חודשי | סימון ימי אי-לימוד במקום "חסר" מטעה |
| מנועי M3+ | "כל ימי החודש" = ימי הלימוד מהלוח |

**עיקרון לשלב האינטגרציה:** resolver יחיד בצד השרת (שירות הלוח) הוא מקור-האמת לחישוב "מה
קורה בתאריך"; הטלפון יצרוך projection ממנו או עותק מתועד לפי כללי-התאימות של
`docs/phone-system.md` - לא מימוש עצמאי שלישי.

## קריטריוני קבלה

- [x] לכל תאריך בטווח, `GET /api/calendar/days` משיב: יום לימוד / אין לימודים / לא מוגדר,
      התקופה בשם, ולכל סדר - פעיל/מבוטל + שעות אפקטיביות ומקורן.
- [x] אפס שינוי התנהגות בנוכחות, בטלפון וב-auto-exit - אף קובץ קיים שלהם לא השתנה.
- [ ] הוגדר הזמן הנוכחי האמיתי מקצה לקצה (תקופה, תבניות שבועיות, החריגות הקרובות) - אימות חי
      (הוכן ואומת מקצה-לקצה עם נתוני-בדיקה בשלב Server; קונפיגורציית הזמן ה**אמיתי** של הכולל
      תיעשה מול ה-UI בשלבים 3-4).
- [x] שעות חריגה נשמרות מוחלטות; קלט נתמך גם יחסי וגם מדויק.
- [ ] עמוד לוח שנה בניווט עם מצבי ריק/טעינה/שגיאה + LoadingOverlay בהחלפת חודש.
- [ ] (חלק ב') תבנית "ר"ח" מוגדרת פעם אחת ומוחלת על כמה תאריכים בפעולה אחת; עריכת התבנית
      אינה משנה תאריכים שכבר הוחלו.

---

## יומן שינויים

| תאריך | שלב | תיאור |
|-------|-----|-------|
| 2026-07-13 | אפיון | נוצר המסמך לאחר אינטייק מלא (12-13.7); כל ההחלטות בטבלה למעלה; ממתין לאישור התכנית |
| 2026-07-13 | אפיון | סבב ביקורת ארכיטקטונית: נוספו FK אודיט (`updated_by`→`users`), CASCADE על `seder_id`, `source:"fallback"`, replace-מלא ב-PUT יום, גידור חצות, כלל תצוגת סדרים (`is_active`), UX לפני Client; שדה ימי-פעילות ביצירת סדר נדחה כחוב; חובות מחזור-חיי סדרים נרשמו ברואדמאפ כשער-כניסה ל-M3 |
| 2026-07-14 | שלב 1 (DB) | חלק א' בוצע: 4 הטבלאות (`calendar_periods`, `seder_activity_patterns`, `calendar_day_overrides`, `calendar_seder_overrides`) נוצרו ב-phpMyAdmin ואומתו מול `kolel.sql` (PK + AUTO_INCREMENT + אינדקסים + 6 FK תואמים). הבא בתור: שלב 2 - Server |
| 2026-07-15 | שלב 2 (Server) | בוצע במבנה 2-pre/2a/2b: 2-pre הקים את סטנדרט `server-principles.mdc` (גבול שגיאות מרכזי, `withTransaction`, `node:test`); 2a מימש CRUD תקופות+תבניות; 2b מימש `calendar.resolver.js` (מודול טהור `resolveDays`) ואת `GET`/`PUT`/`DELETE /days`. שדות הקלט היחסי נקבעו כ-`start_offset_minutes`/`end_offset_minutes` (לא `offset_minutes` גנרי כפי שנוסח קודם). 64 בדיקות `node:test` ירוקות; אומת חי (CRUD מלא + כל קודי השגיאה) ונוקה. אין השפעה על שלבים 3-4 - חוזה ה-API כפי שתוכנן, מלבד שני תיקוני-דיוק (שמות שדות ה-offset; קודי שגיאה נוספים: `RANGE_TOO_LARGE`/`SEDER_OVERRIDE_TIME_INVALID`/`DATE_OVERRIDE_CONFLICT`). הבא בתור: שלב 3 - Client (אחרי אישור מפרט UX בשלב 4) |
| 2026-07-16 | שלב 4 (UX/UI) | אושר מפרט UX בדיון ייעודי (3 חלופות נבחנו: לוח-קלאסי+Drawer, split-view עם פאנל תמידי, אג'נדה+מיני-לוח). הוכרע מודל חדש שלא הועלה באף חלופה מקורית: רשת-חודש + **פאנל בתוך העמוד** (לא Drawer צף) עם שני מצבים - יום-בודד (עם ניווט יום-קודם/הבא בפאנל) וקבוצת-ימים (גרירה על הרשת + עריכה מרוכזת - פותר את "הגדרת זמן שלם מראש"); תקופות ותבנית שבועית נערכים בפופ-אפים מעוגנים למקום הלחיצה, לא בדראוור מרוחק. שמירת-קבוצה = כמה קריאות `PUT` נפרדות (`Promise.allSettled`) עם שקיפות חלקית בכשל, לא rollback. עודכן בהתאם גם סעיף שלב 3 (שינוי שמות הרכיבים המתוכננים: `DayPanel`/`PeriodPopover`/`SederPatternPopover` במקום ה-Drawer-ים המקוריים; `Drawer.tsx` הקיים לא ישמש בפיצ'ר זה). הבא בתור: שלב 3 - Client |
| 2026-07-22 | שלב 3 (Client - יחידה 3) | **יחידה 3 (DayPanel - עריכת יום בודד) בוצעה.** שינוי-החלטה מתועד (ראה "שינוי-החלטה מתועד" בסעיף שלב 4): פאנל-**צדי** במקום פאנל-תחתון (אילוץ גובה-מסך) + הידוק-רשת + מקרא-לכותרת. התנהגות עריכת-סדר בפועל: מצב תלת-אפשרי פר-סדר (ברירת-מחדל/מבוטל/שעות-מותאמות), שורת-override נפתחת כ"שעות מותאמות", "ברירת-מחדל" על override = הסרתו (עקבי עם replace-מלא), כל שגיאת-שמירה מוצגת. `day_type` מטופל כנגזרת-נוחות (נשלח רק כ-override אמיתי; ש2 בצד-לקוח). יחידות 4-5 (תבנית שבועית, בחירת-קבוצה) עדיין פתוחות - לכן סטטוס "שלב 3" הכולל וקריטריוני-הקבלה טרם נסגרו. פירוט: `.cursor/plans/takanon_m1_unit3_daypanel_18d68652.plan.md`. |
