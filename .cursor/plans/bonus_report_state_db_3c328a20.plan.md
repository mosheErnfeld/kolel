---
name: bonus report_state DB
overview: "שלב 1 (DB) של פיצ'ר הדיווח השלילי: הוספת עמודת מצב ייעודית report_state לטבלת avreich_bonus_reports, אדיטיבית ותואמת-לאחור, כולל בדיקות לפני ואחרי להרצה ב-phpMyAdmin."
todos:
  - id: pre-checks
    content: הרצת בדיקות לפני (מבנה, סך שורות, התפלגות value) ב-phpMyAdmin
    status: pending
  - id: alter
    content: הרצת ALTER TABLE להוספת report_state ENUM('reported','declined') NOT NULL DEFAULT 'reported' AFTER value
    status: pending
  - id: post-checks
    content: הרצת בדיקות אחרי (מבנה+מיקום, כל השורות reported, value וסך שורות ללא שינוי)
    status: pending
  - id: update-doc
    content: "אחרי 'בוצע': עדכון סטטוס שלב 1 + סגירת החלטת שם/ערכי העמודה במסמך הפיצ'ר"
    status: pending
isProject: true
---

## שלב 1 - DB: הוספת עמודת `report_state`

הפניה: [docs/features/bonus-negative-report.md](docs/features/bonus-negative-report.md) · טבלה: [kolel.sql](kolel.sql) (שורות 3798-3814).

מטרה: להוסיף עמודה שמבדילה בין דיווח חיובי (`reported`) לדיווח שלילי מפורש (`declined`). היעדר שורה נשאר `unknown`. שינוי אדיטיבי בלבד - אין backfill, אין שינוי `value`, אין שינוי ל-UNIQUE `uq_bonus_report`.

חשוב: זהו שלב DB בלבד. אחרי ההרצה, ההתנהגות זהה לחלוטין למצב הנוכחי (כל השורות = `reported`). השינוי ההתנהגותי מגיע רק בשלב 2 (שרת) ואילך.

### כל השאילתות מריצים ב-phpMyAdmin על DB `kolel`, לפי הסדר

הכל read-only פרט לשאילתה 3 (ה-ALTER).

### 1. בדיקה לפני - מבנה נוכחי + סך שורות

```sql
SHOW COLUMNS FROM `avreich_bonus_reports`;
SELECT COUNT(*) AS total_rows FROM `avreich_bonus_reports`;
```

לוודא: אין עדיין עמודה `report_state`, ולרשום את מספר השורות (צפוי ~2087) להשוואה אחרי.

### 2. בדיקה לפני - התפלגות `value` (בסיס להשוואה)

```sql
SELECT
  SUM(`value` IS NULL) AS value_null,
  SUM(`value` IS NOT NULL) AS value_not_null,
  COUNT(*) AS total
FROM `avreich_bonus_reports`;
```

מריצים כדי לוודא בהמשך ש-`value` לא נגע.

### 3. השינוי - הוספת העמודה (השאילתה היחידה שכותבת)

```sql
ALTER TABLE `avreich_bonus_reports`
  ADD COLUMN `report_state` ENUM('reported','declined')
  NOT NULL DEFAULT 'reported'
  AFTER `value`;
```

כל השורות הקיימות מקבלות אוטומטית `'reported'`.

### 4. בדיקה אחרי - מבנה + מיקום העמודה

```sql
SHOW COLUMNS FROM `avreich_bonus_reports`;
```

לוודא: `report_state` קיימת, `enum('reported','declined')`, `NOT NULL`, `Default = reported`, ממוקמת מיד אחרי `value` ולפני `report_date`.

### 5. בדיקה אחרי - התפלגות הערכים (הבדיקה הקריטית)

```sql
SELECT `report_state`, COUNT(*) AS cnt
FROM `avreich_bonus_reports`
GROUP BY `report_state`;
```

תוצאה תקינה: שורה אחת בלבד - `reported` עם count == `total_rows` משאילתה 1. אסור שתופיע `declined`, ואסור NULL.

### 6. בדיקה אחרי - `value` לא השתנה + סך שורות זהה

```sql
SELECT
  SUM(`value` IS NULL) AS value_null,
  SUM(`value` IS NOT NULL) AS value_not_null,
  COUNT(*) AS total
FROM `avreich_bonus_reports`;
```

חייב להיות זהה בדיוק לתוצאת שאילתה 2. אם המספרים תואמים - השינוי בטוח ולא-שובר.

### קריטריון סיום השלב

- כל השורות הקיימות = `reported` (שאילתה 5), `total` ו-`value` ללא שינוי (שאילתה 6 == שאילתה 2), העמודה במיקום ובטיפוס הנכונים (שאילתה 4).
- לא מריצים את שרת/קליינט מול השינוי בשלב זה - אין קוד שקורא/כותב `report_state` עדיין, וזה תקין.

### אחרי אישור "בוצע"

- עדכון סטטוס שלב 1 ל-DONE ב-[docs/features/bonus-negative-report.md](docs/features/bonus-negative-report.md) (סעיף "סטטוס" + יומן שינויים), וסגירת ההחלטה הפתוחה על שם/ערכי העמודה (`report_state` / `reported` / `declined`).
- לא ממשיכים לשלב 2 (שרת) עד אישור נפרד.
