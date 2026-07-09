# טבלת נוכחות חודשית — סיכום מורחב

> עודכן לאחרונה: 2026-05-19

## מטרה עסקית

להפוך את טאב "חודשי" במסך הנוכחות מסיכום בסיסי לכלי ניהולי חודשי: המנהל רואה לכל אברך ספירות נוכחות, יציאות אוטומטיות, אונסים לטיפול, סיכומי בונוסים יומיים/שבועיים, ויכול לדווח בונוסים חודשיים inline.

## שלבים רלוונטיים לפיצ׳ר זה

- [x] שלב 1 — DB
- [x] שלב 2 — Server
- [x] שלב 3 — Client
- [x] שלב 4 — UX/UI

## In Scope / Out of Scope

**בפנים:**
- הרחבת `GET /api/attendance/summary` עם `bonuses_catalog.monthly`, `monthly_bonus_reports`, ו-totals חדשים.
- עמודות חודשיות: נוכחות, יציאה אוטומטית, אונסים לטיפול, סיכומי בונוסים daily/weekly, ודיווח inline לבונוסים monthly.
- תא `יציאה אוטומטית` קליקבילי: מעבר לטאב יומי לתאריך הראשון הרלוונטי + פוקוס על האברך.
- חישוב סיכומי בונוסים ב-client מתוך הדיווחים שכבר חוזרים מה-summary.
- שימוש חוזר ב-`BonusInputCell`, mutations קיימים, ו-`focusInDaily`.

**בחוץ (לא בפיצ׳ר זה):**
- שינוי סכימת DB.
- `rollup_only` או `bonus_rollups` בשרת.
- דיווח daily/weekly מהטבלה החודשית.
- בונוסים `one_time`.
- modal פירוט חריגים מלא.
- ייצוא Excel/PDF.
- הגדרת "ימי סדר פעיל".

## שאלות פתוחות + החלטות שאושרו

| שאלה | החלטה | תאריך |
|------|--------|-------|
| איפה מחשבים rollups? | ב-client, לא בשרת | 2026-05-19 |
| האם להוסיף `rollup_only`? | לא | 2026-05-19 |
| איזה `date` לשלוח לבונוס חודשי? | `from` — יום 1 של החודש המוצג | 2026-05-19 |
| איך להציג אונסים לטיפול? | עמודת `אונסים לטיפול`; בלי כוכבית בכותרות אונס | 2026-05-19 |
| יציאה אוטומטית | תא קליקבילי לניווט ליומי | 2026-05-19 |
| `per_avreich` חודשי | גלובלי לאברך לפי המודל הקיים (`seder_id=null`), ניתן לעריכה מכל סדר | 2026-05-19 |
| `one_time` | מחוץ ל-MVP | 2026-05-19 |

---

## שלב 1 — DB

### שינויים (SQL להריץ ב-phpMyAdmin)

אין שינוי סכימה. `avreich_bonus_reports` כבר תומך ב-`frequency='monthly'` דרך `period_year` + `period_month`, עם `period_day=0` ו-`period_week=0`.

### סטטוס: ✅ אין שינוי DB

---

## שלב 2 — Server

### Endpoints חדשים / משתנים

| Method | Path | Auth | תיאור |
|--------|------|------|-------|
| `GET` | `/api/attendance/summary` | ✓ | משתנה: מחזיר גם `bonuses_catalog.monthly`, `monthly_bonus_reports`, ו-`totals.auto_exit_days`/`totals.exceptions_to_handle`. |

> לעדכן גם ב-`.cursor/rules/project-overview.mdc` אחרי מימוש.

### קבצים שמשתנים

- `server/services/attendance.service.js`
- `server/services/bonus.service.js`
- `server/repositories/bonus.repository.js`

### לוגיקה / כללי עסק

- `auto_exit_days`: מספר ימים שבהם יש יציאת `auto`.
- `exceptions_to_handle`: מספר פריטי אונס פעילים שדורשים טיפול (`status='pending'` או `form_submitted=false`), ללא ספירה כפולה לאותו פריט.
- `ones_regular`/`ones_partial`: ממשיכים לספור ימים שמשפיעים על הנוכחות, לא מספר תקופות.
- `monthly_bonus_reports`: דיווחים חודשיים בטווח, לפי `period_year`/`period_month`.
- `bonuses_catalog`: `{ daily, weekly, monthly }` בכל התגובות, כולל empty.

### סטטוס: ✅ הושלם

---

## שלב 3 — Client

### קבצים שמשתנים

| קובץ | סוג שינוי |
|------|-----------|
| `client/src/types/attendance.type.ts` | הרחבת טיפוסי summary |
| `client/src/components/attendance/table/formatBonusRollup.ts` | helper חדש קטן לסיכומי בונוסים |
| `client/src/constants/monthlyAttendanceColumns.tsx` | עמודות חודשיות דינמיות |
| `client/src/components/attendance/MonthlyTable.tsx` | שימוש בעמודות החדשות |
| `client/src/components/attendance/AttendanceMonthlyView.tsx` | חיווט reportDate, bonus callbacks, focus |
| `client/src/pages/AttendancePage.tsx` | העברת callbacks קיימים ל-monthly |

### הערות מימוש

- לא ליצור mutations חדשים לבונוסים. להשתמש ב-`useReportBonusMutation` ו-`useRemoveBonusMutation`.
- לא ליצור ניווט חדש ליומי. להשתמש ב-`focusInDaily`.
- `reportDate` לבונוס חודשי הוא `monthly.from`.
- `daily`/`weekly` בטבלה החודשית הם read-only.

### סטטוס: ✅ הושלם

---

## שלב 4 — UX/UI

### תיאור הממשק

- טבלת חודש עם עמודות קבועות לנוכחות וחריגים.
- עמודות בונוסים דינמיות לפי `bonuses_catalog`.
- `יציאה אוטומטית > 0` נראה כפעולה קליקבילית ומנווט ליומי.
- `אונסים לטיפול` מציג מספר ברור במקום כוכבית גלובלית.

### Edge cases ומצבי שגיאה

- אם אין אברכים משויכים לסדר — הודעה קיימת נשארת.
- אם אין בונוסים מסוג מסוים — לא מוצגות עמודות עבורו.
- `per_avreich` חודשי הוא גלובלי לאברך לפי המודל הקיים.
- חודש עבר: דיווח חודשי נשמר לחודש המוצג כי נשלח `date=from`.

### סטטוס: ✅ הושלם

---

## קריטריוני קבלה

- [x] בטאב חודשי מוצגות ספירות נוכחות + `auto_exit_days` + `exceptions_to_handle`.
- [x] סיכומי daily/weekly נכונים כולל פירוט select לפי labels.
- [x] בונוס monthly ניתן לדיווח/ביטול inline עם `date=from`.
- [x] תא `יציאה אוטומטית > 0` מנווט ליומי ומפקס את האברך.
- [x] אין כוכבית בכותרות אונס; מוצגת עמודת `אונסים לטיפול`.
- [x] `one_time` לא מוצג.
- [x] TypeScript עובר.

---

## יומן שינויים

| תאריך | שלב | תיאור |
|-------|-----|-------|
| 2026-05-19 | 1 — Master Plan | תועדו החלטות התכנון הסופיות לטבלת נוכחות חודשית מורחבת. |
| 2026-05-19 | 2-4 — Implementation | הורחב summary בשרת עם monthly reports ו-totals חדשים; נוספו עמודות חודשיות דינמיות ב-client; עודכן תיעוד PRODUCT וחוזה API. |
| 2026-05-19 | Verification | `npm run build` ב-client עבר; `node --check` עבר על קבצי השרת ששונו. |
| 2026-05-19 | Fixes | תוקנו: (1) הוסר autoHeight/wrapText שגרם לבעיות layout; (2) יציאה אוטומטית הפכה ל-badge ללא קליק; (3) סיכום select מוצג ב-chips עם key=value; (4) עמודות monthly pinned left; (5) אונסים לטיפול — תוקנה לוגיקת שרת (בלי חפיפה pending/form), UI מציג badges inline נפרדים. |
