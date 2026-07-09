# נוכחות שבועית — הרחבת בונוסים וקליק-through ליומי

> עודכן לאחרונה: 2026-05-17

## סטטוס כללי

| שלב | סטטוס |
|-----|--------|
| 0 — Intake | ✅ הושלם (17.5.2026) |
| 1 — Master Plan | ✅ הושלם (17.5.2026) |
| 2 — DB | ✅ הושלם (17.5.2026) — 9 דיווחי weekly קיימים עודכנו ל-`(2026, 5, week 2)` |
| 3 — Server | ✅ הושלם (17.5.2026) |
| 4 — Client (foundations) | ✅ הושלם (17.5.2026) |
| 5 — Client (UI read-only) | ✅ הושלם (17.5.2026) |
| 6 — Client (interactive) | ✅ הושלם (17.5.2026) |
| 7 — Polish + Docs | ✅ הושלם (17.5.2026) |

## מטרה עסקית

הטבלה השבועית הנוכחית (`/` → טאב "שבועי") מציגה רק סטטוס נוכחות פר אברך פר יום. המנהל/מזכיר זקוק ל"מרכז שליטה" שמראה גם את דיווחי הבונוסים היומיים (מה דווח לאיזה אברך באיזה יום), מאפשר דיווח מהיר של בונוסים שבועיים מבלי לעבור בין מסכים, ומציע קיצור-דרך ליומי לעריכה מעמיקה.

המטרה: לאפשר למנהל לראות כמה שיותר מידע על השבוע — בלי מאמץ, בלי מעבר בין מסכים — ועדיין להישאר עם תצוגה נקייה ומובנת בברירת מחדל.

## שלבים רלוונטיים לפיצ׳ר זה

- [x] שלב 0 — Intake
- [x] שלב 1 — Master Plan
- [ ] שלב 2 — DB
- [ ] שלב 3 — Server
- [ ] שלב 4 — Client

## In Scope / Out of Scope

**בפנים:**
- שורות ניתנות להרחבה פר אברך בטבלה השבועית, עם חץ ▶/▼ ליד שם האברך + כפתור גלובלי "פתח/סגור הכל".
- במצב פתוח: שורה לכל בונוס יומי (read-only) — V/— ל-boolean, chip צבעוני עם label ל-select.
- עמודות חדשות לבונוסים שבועיים אחרי 7 הימים — דיווח inline (boolean checkbox / select dropdown).
- קליק על תא יום (סטטוס או שורת בונוס) → מעבר אוטומטי לטאב יומי עם `selectedDate=<היום>`, scroll לשורת האברך + טבעת סגולה מתמשכת (ללא flash; עדכון יוני 2026).
- רקע מתחלף בין בלוקי אברכים (alternating) במצב פתוח, לקריאות.
- normalize-to-Thursday לדיווחי `weekly` בשרת — כדי שכל דיווח (מכל view, מכל יום בשבוע) ייפול ב-period הנכון.

**בחוץ (לא בפיצ׳ר זה):**
- עמודת "סה"כ" או סיכומי בונוסים פר אברך.
- שורת footer עם סיכומים פר עמודת יום.
- ייצוא לאקסל (TODO קיים ב-`useAttendancePage`).
- הדגשת עמודת היום הנוכחי, סימון אברכים בעייתיים, mobile-specific layouts.
- שינוי `period_week` לפי ISO week (נדחה לטובת הספציפיקציה הקיימת א'-ה' עם חמישי).
- תצוגת בונוסים חודשיים / חד-פעמיים בטבלת הנוכחות.

## שאלות פתוחות + החלטות שאושרו

| נושא | החלטה | תאריך |
|------|--------|-------|
| מודל אינטראקציה | היברידי: שבועיים inline, יומיים read-only + click-through ליומי | 2026-05-17 |
| מבנה הצגת בונוסים יומיים | שורה לכל בונוס לכל אברך (אופציה β), עם הרחבה פר אברך + toggle גלובלי | 2026-05-17 |
| ברירת מחדל של הרחבה | סגור. אופציה לפתוח פר אברך או "פתח הכל" גלובלי | 2026-05-17 |
| תצוגת select | chip צבעוני עם label של האופציה | 2026-05-17 |
| מיקום בונוסים שבועיים | אחרי 7 ימי השבוע | 2026-05-17 |
| דיווח בונוס שבועי — דרישת session | אין דרישה — תמיד פתוח לדיווח | 2026-05-17 |
| `per_avreich` בשבועיים | cross-seder — דיווח אחד נראה בכל הסדרים | 2026-05-17 |
| `per_seder` בשבועיים | המשתמש מדווח פר סדר (עובר בין סדרים) | 2026-05-17 |
| דיווח בעבר/עתיד | תמיד פתוח (כל שבוע) | 2026-05-17 |
| קליק על תא יום | עובר לטאב יומי + scroll + טבעת על שורת האברך (flash הוסר ביוני 2026) | 2026-05-17 |
| סדר הבונוסים | לפי `display_order`; יומיים תמיד לפני שבועיים | 2026-05-17 |
| רקע מתחלף בין אברכים | מאומץ — alternating לקריאות | 2026-05-17 |
| הגדרת "שבוע" לבונוסים | א'-ה' עם עיגון לחמישי של אותו שבוע לוח (א'-ש') | 2026-05-17 |
| שייכות שישי-שבת | לשבוע העבודה ה**קודם** (לחמישי שלפניהם) | 2026-05-17 |
| Server period_week | להישאר עם `Math.ceil(day/7)` הקיים; להוסיף normalize-to-Thursday לפני | 2026-05-17 |
| שינוי ל-ISO week | נדחה — מתנגד עם הספציפיקציה הקיימת | 2026-05-17 |
| צורת ה-API | להרחיב את `GET /api/attendance/summary` (לא endpoint נפרד) | 2026-05-17 |
| Footer/Totals | לא בסקופ הזה | 2026-05-17 |

---

## שלב 2 — DB

### שינויים (SQL להריץ ב-phpMyAdmin)

אין שינוי סכמה. רק בדיקה אם יש דיווחי `weekly` קיימים, כדי לוודא שה-normalize שיתווסף בשרת לא ישבור נתונים היסטוריים:

```sql
SELECT
  COUNT(*) AS weekly_reports_count
FROM avreich_bonus_reports r
JOIN bonus_types t ON t.id = r.bonus_type_id
WHERE t.frequency = 'weekly';
```

**אם התוצאה היא 0:** אין שום פעולה נוספת. ה-normalize יחול רק מהיום והלאה.

**אם התוצאה >0:** להריץ גם את ה-SELECT הבא כדי לראות אם ה-period נשמר נכון לפי החמישי של שבוע הלוח של `report_date`:

```sql
SELECT
  r.id,
  r.report_date,
  r.period_year,
  r.period_month,
  r.period_week,
  DAYOFWEEK(r.report_date) AS dow,
  -- חמישי של שבוע הלוח: report_date + (4 - DAYOFWEEK)
  DATE_ADD(r.report_date, INTERVAL (5 - DAYOFWEEK(r.report_date)) DAY) AS thursday_anchor
FROM avreich_bonus_reports r
JOIN bonus_types t ON t.id = r.bonus_type_id
WHERE t.frequency = 'weekly'
ORDER BY r.report_date;
```

> הערה: ב-MySQL, `DAYOFWEEK()` מחזיר 1=ראשון..7=שבת (מבוסס Sunday-start, בניגוד ל-`WEEKDAY()`). לכן `(5 - DAYOFWEEK)` = `+4..-2` שמתואם ל-`daysToThursday = 4 - dow` כש-`dow` הוא ‎0-indexed.

אם יש שורות שבהן `period_*` לא תואם ל-`thursday_anchor`, להכין UPDATE קצר לתיקון; אחרת לדלג.

### סטטוס: ✅ הושלם (17.5.2026)

נמצאו 9 דיווחי `weekly` קיימים, כולם ב-`report_date=2026-05-14` (חמישי), אבל כל שדות ה-`period_*` היו 0. הורץ UPDATE שתיקן אותם ל-`(period_year=2026, period_month=5, period_week=2, period_day=0)` לפי כלל החמישי. נבדק שהתיקון הצליח.

---

## שלב 3 — Server

### Endpoints חדשים / משתנים

| Method | Path | Auth | תיאור |
|--------|------|------|-------|
| `GET` | `/api/attendance/summary` | ✓ | **משתנה** — להחזיר בנוסף לקיים: `bonuses_catalog: { daily, weekly }`, ובכל אברך: `daily_bonus_reports: { [date]: BonusReported[] }` ו-`weekly_bonus_reports: BonusReported[]`. |

> לעדכן גם ב-`.cursor/rules/project-overview.mdc` ו-`docs/PRODUCT.md` בסוף Chunk 7.

### קבצים שמשתנים

- `server/utils/time.js` — `normalizeToWeekThursday(dateStr)` חדש.
- `server/services/bonus.service.js` — `computePeriodFields` משתמש ב-`normalizeToWeekThursday` ל-`frequency='weekly'`.
- `server/services/attendance.service.js` — `getSummaryByRange` נטען בונוסים ומחזיר את השדות החדשים.
- `server/repositories/attendance.repository.js` — `findBonusReportsInRange(sederId, from, to)` חדש (read-only JOIN ל-`avreich_bonus_reports` + `bonus_types` + `seder_bonus_types`).

### לוגיקה / כללי עסק

**Thursday normalization:**

```js
// server/utils/time.js
export function normalizeToWeekThursday(dateStr) {
  const d = new Date(`${dateStr}T00:00:00Z`);
  const dow = d.getUTCDay(); // 0=Sun, 4=Thu, 5=Fri, 6=Sat
  const daysToThursday = 4 - dow; // Sun=+4, Thu=0, Fri=-1, Sat=-2
  d.setUTCDate(d.getUTCDate() + daysToThursday);
  return d.toISOString().slice(0, 10);
}
```

**Summary response shape (חדש בנוסף לקיים):**

```jsonc
{
  "dates": ["2026-05-10", "2026-05-11", "..."],
  "bonuses_catalog": {
    "daily": [{ "code": "mussar", "name": "מוסר", "frequency": "daily", "scope": "per_avreich", "value_type": "boolean", "display_order": 1, "options": [] }],
    "weekly": [{ "code": "weekly_test", "name": "מבחן שבועי", "frequency": "weekly", "scope": "per_avreich", "value_type": "select", "display_order": 10, "options": [...] }]
  },
  "avreichim": [
    {
      "avreich_id": 1,
      "first_name": "...",
      "last_name": "...",
      "days": [/* קיים */],
      "totals": {/* קיים */},
      "daily_bonus_reports": {
        "2026-05-10": [{ "bonus_code": "mussar", "value": null }],
        "2026-05-11": []
      },
      "weekly_bonus_reports": [
        { "bonus_code": "weekly_test", "value": "good" }
      ]
    }
  ]
}
```

הערות:
- `bonuses_catalog.daily` ו-`weekly` מסונן ל-`is_active=1` ולסדר הנבחר (לפי `seder_bonus_types`).
- `daily_bonus_reports` מקובץ פר תאריך — קל ל-UI לחפש לפי `(date, bonus_code)`.
- `weekly_bonus_reports` כולל את כל הדיווחים שנופלים ב-period של שבוע הלוח שבטווח (כיום השבוע יחיד; כשירחיבו את ה-summary לטווח של חודש למשל — יוחזרו כל ה-periods הרלוונטיים). הלקוח יודע לסנן לפי החמישי של השבוע שהוא מציג.

**`per_avreich` cross-seder:** ה-JOIN ל-`avreich_bonus_reports` יסנן `seder_id IS NULL OR seder_id = ?` בהתאם ל-scope של ה-bonus_type.

### סטטוס: ✅ הושלם (17.5.2026)

**מה בוצע:**

- `server/utils/time.js`: הוספת `normalizeToWeekThursday(dateStr)` — מחזיר את החמישי של שבוע הלוח (א'-ש'). שישי/שבת חוזרים אחורה לחמישי של אותו שבוע לוח = שייכים לשבוע העבודה הקודם.
- `server/services/bonus.service.js`:
  - import של `normalizeToWeekThursday`.
  - `computePeriodFields` עכשיו עוטף את התאריך ב-`normalizeToWeekThursday` כאשר `frequency='weekly'` (לפני חישוב year/month/day).
  - הוספת `computeWeeklyPeriodsInRange(from, to)` (private helper) — מחזיר רשימת tuples ייחודיים של `{ year, month, week }` עבור כל שבוע לוח שמכוסה על-ידי הטווח.
  - הוספת `getDailyReportsInRange(sederId, from, to, avreichIds)` ו-`getWeeklyReportsInRange(sederId, from, to, avreichIds)`.
- `server/repositories/bonus.repository.js`:
  - הוספת `findDailyReportsInRange(sederId, from, to, avreichIds)` — דיווחים יומיים בטווח עם סינון לפי scope (per_seder/per_avreich).
  - הוספת `findWeeklyReportsForPeriods(sederId, avreichIds, periods)` — דיווחים שבועיים עבור רשימת periods מפורשת.
- `server/services/attendance.service.js`:
  - `getSummaryByRange` מחזיר עכשיו `bonuses_catalog: { daily, weekly }` ב-root, ובכל אברך `daily_bonus_reports: { [date]: BonusReported[] }` ו-`weekly_bonus_reports: BonusReported[]`.
  - גם מקרה ה-empty (`!sessionRows.length`) מחזיר `bonuses_catalog` ריק עקבי.

**מה לבדוק:** השרת עלה ללא שגיאות (ראו טרמינל 2). הלקוח הקיים ממשיך לרוץ — הוא מתעלם מהשדות החדשים.

---

## שלב 4 — Client (foundations)

### קבצים שמשתנים

| קובץ | סוג שינוי |
|------|-----------|
| `client/src/types/attendance.type.ts` | הרחבת `AttendanceAvreichSummary` ו-`AttendanceSummaryResponse` בשדות `daily_bonus_reports`, `weekly_bonus_reports`, וב-Response: `bonuses_catalog: { daily, weekly }`. |
| `client/src/utils/time.ts` | helper `getReportDateForWeekly(weekDates) → string` (Thursday יום ה' = `weekDates[4]`). |
| `client/src/hooks/useAttendanceWeekly.ts` | state חדש: `expandedIds: Set<number>`, `expandAll: boolean`. פונקציות: `toggle(avreichId)`, `toggleExpandAll()`. נשמרים ב-`useState` (לא ב-localStorage — לפי שיחת התכנון). |
| `client/src/hooks/useAttendancePage.ts` | state חדש: `pendingFocus: { avreichId, date } \| null`. פעולה: `focusInDaily(avreichId, date)` שמבצעת `setActiveView('daily')` + `setSelectedDate(date)` + `setPendingFocus`. |

### הערות מימוש

- אין שינוי ויזואלי בשלב הזה — רק תשתית. ה-`WeeklyMatrix` ממשיך להתעלם מה-fields החדשים בטיפוסים.
- TypeScript חייב לעבור מקמפול נקי.

### סטטוס: ✅ בוצע (2026-05-17)

**מה בוצע בפועל:**

- `client/src/types/attendance.type.ts` — נוסף import של `BonusAvailable` ו-`BonusReported`. הורחב `AttendanceAvreichSummary` עם `daily_bonus_reports: Record<string, BonusReported[]>` ו-`weekly_bonus_reports: BonusReported[]`. נוסף type `BonusesCatalog`. הורחב `AttendanceSummaryResponse` עם `bonuses_catalog: BonusesCatalog`.
- `client/src/utils/time.ts` — נוסף `getReportDateForWeekly(weekDates) → weekDates[4]` (חמישי של שבוע לוח). תיעוד מסביר את היחס ל-`normalizeToWeekThursday` בשרת.
- `client/src/hooks/useAttendanceWeekly.ts` — נוספו `expandedIds: Set<number>` ו-`expandAll: boolean`. פונקציות: `toggleExpand(id)` (מאפס expandAll), `toggleExpandAll()` (כיבוי מאפס expandedIds), `isExpanded(id)` (true אם expandAll או נמצא ב-expandedIds). נחשפים בערך החזרה של ה-hook.
- `client/src/hooks/useAttendancePage.ts` — נוסף `pendingFocus: { avreichId, date } | null`. פעולה `focusInDaily(avreichId, date)` שמבצעת `setSelectedDate` + `setActiveView('daily')` + `setPendingFocus`. נוסף גם `clearPendingFocus()` כדי שהקומפוננטה היומית תוכל לאפס את הטבעת. שניהם נחשפים מה-hook.

**מה לבדוק:** `npx tsc --noEmit` מסתיים עם exit code 0. אין שגיאות לינטר. HMR ב-Vite זיהה את השינויים בלי warning. ה-UI הקיים (יומי/שבועי/חודשי) רץ ללא שינוי ויזואלי — אף קומפוננטה עוד לא צורכת את ה-state/השדות החדשים.

---

## שלב 5 — Client (UI read-only)

### קבצים שמשתנים

| קובץ | סוג שינוי |
|------|-----------|
| `client/src/hooks/useCollapsibleRows.ts` (חדש) | **Reusable** — hook גנרי לניהול state של שורות מורחבות. תומך ב-`toggle(key)`, `toggleAll()`, `collapseAll()`, `isExpanded(key)`, `expandAll`, `expandedCount`. |
| `client/src/components/ui/ChevronToggle.tsx` (חדש) | **Reusable** — UI primitive לכפתור עם חץ מסתובב; שימוש בכל מקום שצריך expand/collapse. |
| `client/src/components/attendance/table/BonusValueDisplay.tsx` (חדש) | **Reusable** — תצוגה טהורה read-only של ערך בונוס (V ירוק / chip צבעוני / "—"). |
| `client/src/components/attendance/WeeklyMatrix.tsx` | שכתוב: flattening ל-`WeeklyRow = { kind: 'status'\|'bonus', ... }`; `getRowClass` עם מחלקות גנריות `row-group-*`. |
| `client/src/constants/weeklyAttendanceColumns.tsx` | cellRenderer דיסקרימינטיבי לפי `row.kind`: עמודת השם מציגה אברך+chevron או שם בונוס באינדנטציה; עמודות הימים מציגות `StatusCell` או `BonusValueDisplay`. |
| `client/src/components/attendance/AttendanceWeeklyView.tsx` | כפתור "פתח הכל/סגור הכל" מעל הטבלה (מוצג רק אם יש בונוסים יומיים בקטלוג). |
| `client/src/hooks/useAttendanceWeekly.ts` | משתמש ב-`useCollapsibleRows<number>()` במקום state פנימי. |
| `client/src/pages/AttendancePage.tsx` | מעביר `isExpanded`/`expandAll`/`onToggleExpand`/`onToggleExpandAll` ל-`AttendanceWeeklyView`. |
| `client/src/components/ag-grid-table/DataTable.css` | **Reusable** — מחלקות גנריות חדשות: `row-group-even` / `row-group-odd` (parity), `row-group-detail` (פונט קטן יותר), `row-group-end` (border-bottom). |

### הערות מימוש

- **החלטת מימוש: ללא `rowSpan`.** במקום זאת, עמודת השם רנדר-דיסקרימינטיבי: ב-status row היא מציגה את שם האברך + chevron, וב-bonus row היא מציגה את שם הבונוס באינדנטציה. יתרון: לא נדרש `suppressRowTransform` ב-DataTable הגנרי, ושם הבונוס נראה בכל שורה — חוויית סריקה טובה יותר. הקיבוץ הוויזואלי בין שורות אברך מושג ע"י parity coloring (`row-group-even/odd`) ו-`border-bottom` בסוף בלוק (`row-group-end`).
- במצב סגור (ברירת מחדל): נראה כמעט זהה למצב הקיים, עם הוספת chevron ▶ ליד שם האברך והבדל קל ברקע (parity). כפתור "פתח הכל" מופיע רק כאשר `bonuses_catalog.daily` לא ריק.
- כל הקליקים על תאי הימים עדיין נטרליים — קליק-through יחובר ב-Chunk 6.
- ה-`useCollapsibleRows` נכתב כך שיתאים גם לטבלאות אחרות (avreichim list, sedarim list, וכו') בלי לתלות בלוגיקת נוכחות.

### סטטוס: ✅ הושלם (17.5.2026)

**מה בוצע בפועל:**

1. **Reusable infrastructure** (שמיש בכל פיצ׳ר עתידי):
   - `useCollapsibleRows.ts` — Hook גנרי טיפוסי על `K` (default `number`). כללי משחק: קליק פרטני כש-expandAll פעיל מכבה אותו, וכיבוי expandAll מאפס הרחבות פרטניות.
   - `ChevronToggle.tsx` — primitive שטוח עם `isOpen` + `onToggle`. החץ מסתובב 90° באנימציה. ARIA נכון.
   - `BonusValueDisplay.tsx` — מציג בונוס boolean כ-V ירוק / "—", ו-select כ-chip עם label של האופציה. עובד על `BonusAvailable` + `BonusReported` בלבד — אגנוסטי להקשר.
   - `DataTable.css` — מחלקות `row-group-*` שמיישות parity coloring + border separator. כל טבלה AG Grid אחרת בקודבייס יכולה להשתמש בהן ע"י החזרת המחלקה הנכונה מ-`getRowClass`.

2. **Feature wiring:**
   - `useAttendanceWeekly.ts` — הוצא ה-state של ההרחבה החוצה ל-`useCollapsibleRows<number>`. הממשק החיצוני זהה (`isExpanded`/`toggleExpand`/`toggleExpandAll`/`expandAll`).
   - `WeeklyMatrix.tsx` — שטוח את ה-avreichim לרשימת `WeeklyRow` (`status` תמיד, `bonus` רק כשמורחב), עם `groupIndex` + `isLastInGroup` למחלקות הקיבוץ.
   - `weeklyAttendanceColumns.tsx` — עמודת שם דיסקרימינטיבית: status row → אברך+chevron; bonus row → שם בונוס באינדנטציה. עמודות הימים: status → `StatusCell`; bonus → `BonusValueDisplay`.
   - `AttendanceWeeklyView.tsx` — כפתור "פתח/סגור הכל" מעל הטבלה (לא מוצג אם אין בונוסים יומיים).
   - `AttendancePage.tsx` — חיווט הפרופים ל-`AttendanceWeeklyView`.

**מה לבדוק בדפדפן:**

- טאב "שבועי" — בסגור (ברירת מחדל): כל אברך = שורה אחת, נראה כמעט זהה לקודם, עם chevron ▶ ליד השם ורקע מתחלף.
- לחיצה על chevron של אברך: השורות של הבונוסים היומיים מופיעות מתחתיו עם שמותיהם באינדנטציה ו-V/—/chip בכל יום.
- לחיצה על "פתח הכל": כל האברכים מתרחבים בבת אחת; הכפתור מתחלף ל-"סגור הכל".
- מעבר שבוע ◀▶: הטבלה נטענת מחדש; ה-state של ההרחבה נשמר.
- אין שגיאות runtime או TypeScript (`tsc --noEmit` ירוק).
- מסכי "יומי" ו-"חודשי" לא נפגעו.

---

## שלב 6 — Client (interactive)

### קבצים שמשתנים

| קובץ | סוג שינוי |
|------|-----------|
| `client/src/components/attendance/table/BonusInputCell.tsx` (חדש) | **Reusable** — דיווח בונוס inline; dispatch לפי `value_type` (checkbox/select); ללא תלות ב-session; תומך ב-`disabled` + `disabledTitle` לקוראים שרוצים לגייט. |
| `client/src/hooks/useAgGridScrollToRow.ts` | **Reusable** — Hook גנרי: scroll לשורה (`ensureNodeVisible`). **החליף** `useAgGridFlashFocus.ts` (flash הוסר, יוני 2026). |
| `client/src/components/ag-grid-table/DataTable.tsx` | הוספת prop `gridRef?: Ref<AgGridReact<TRow>>` — חושפת את ה-API של AG Grid ל-parent (לפעולות imperative). |
| `client/src/constants/weeklyAttendanceColumns.tsx` | חתימה חדשה (`BuildWeeklyColumnsArgs`); נוספו עמודות בונוסים שבועיים אחרי 7 הימים — בשורת status הן מציגות `BonusInputCell`, בשורת bonus הן ריקות. נוסף `onCellClicked` לעמודות הימים → `onFocusDaily(avreichId, date)`. |
| `client/src/components/attendance/WeeklyMatrix.tsx` | הוספת props: `sederId`, `onFocusDaily`, `onReportBonus`, `onRemoveBonus`. חישוב `weeklyReportDate = getReportDateForWeekly(dates)` ל-cell. |
| `client/src/components/attendance/AttendanceWeeklyView.tsx` | קבלת + העברת `onFocusDaily`, `onReportBonus`, `onRemoveBonus`. |
| `client/src/components/attendance/AttendanceTable.tsx` | יצירת `gridRef` פנימי; קבלת `focusAvreichId` + `onFocusConsumed`; `useAgGridScrollToRow` + `redrawRows()` על `[data, focusAvreichId]`; `getRowId={(p) => ${p.data.avreich_id}}`. |
| `client/src/components/attendance/AttendanceView.tsx` | העברת `focusAvreichId` + `onFocusConsumed`. |
| `client/src/pages/AttendancePage.tsx` | חיווט: `pendingFocus` → `focusAvreichId` ל-daily (עם הגנת `pendingFocus.date === selectedDate`), `clearPendingFocus` → `onFocusConsumed`. `focusInDaily` ו-`bonus.handle*` → לטבלה השבועית. |

### הערות מימוש

- ה-mutations הקיימות (`useReportBonusMutation` / `useRemoveBonusMutation`) משמשות שוב — אין endpoint חדש.
- אחרי דיווח/ביטול: ה-invalidation של ה-cache כבר מטופל ב-mutations עצמן.
- ב-AttendanceTable, `useAgGridScrollToRow` גולל רק כש-`data.length > 0` (gridReady gate).
- AttendancePage מוודא ש-`pendingFocus.date === selectedDate` לפני העברת `focusAvreichId`.
- **עדכון יוני 2026 (Increment 2 / צעד 2.5):** flash הוסר; click-through = scroll + טבעת `row-focused-from-nav`. `useAgGridFlashFocus.ts` נמחק, הוחלף ב-`useAgGridScrollToRow.ts`.

### סטטוס: ✅ הושלם (17.5.2026)

**מה בוצע בפועל:**

1. **Reusable infrastructure** (שמיש בכל פיצ׳ר עתידי):
   - `BonusInputCell.tsx` — Cell טופס לדיווח בונוס. אגנוסטי ל-session ול-scope. ה-server מנרמל את `seder_id` לפי scope (`per_seder` → seder_id, `per_avreich` → NULL).
   - `useAgGridScrollToRow.ts` — Hook גנרי ל-scroll לשורה. **החליף** `useAgGridFlashFocus.ts` (flash הוסר, יוני 2026).
   - `DataTable.tsx` — נוסף prop `gridRef` שמפנה ל-AgGridReact. כל טבלה שתצטרך גישה ל-API של AG Grid (scroll, redrawRows, getRowNode וכו') יכולה להעביר ref ולקבל גישה.

2. **Feature wiring:**
   - עמודות הבונוסים השבועיים מופיעות אחרי 7 ימי השבוע, לפי `display_order` בקטלוג.
   - דיווח בונוס שבועי שולח `date = getReportDateForWeekly(weekDates)` (יום ה' של שבוע הלוח) — מבטיח שהשרת ייפול ב-period הנכון לפי `normalizeToWeekThursday` (Chunk 3).
   - קליק על כל תא יום (בשורת status או שורת bonus) → מעבר לטאב יומי + scroll + טבעת על שורת האברך.

**מה לבדוק בדפדפן:**

- בטבלה השבועית, אחרי 7 ימי השבוע מופיעות עמודות לבונוסים שבועיים. כל עמודה: checkbox (boolean) או dropdown (select).
- דיווח/ביטול בונוס שבועי פעיל בכל יום, בלי תלות ב-session. ה-DB מתעדכן.
- per_avreich שבועי: דיווח בסדר אחד נראה גם מסדרים אחרים (cross-seder), כי השרת מנרמל ל-seder_id=NULL.
- קליק על תא יום (גם בשורת status, גם בשורת bonus יומי) → עוברים לטאב היומי באותו תאריך, השורה של האברך הנבחר במרכז המסך, עם טבעת מתמשכת (ללא flash).
- TypeScript ירוק (`tsc --noEmit`), אין שגיאות לינטר, HMR קלט.

---

## שלב 7 — Polish + Docs

### תיאור הממשק

- **רקע מתחלף:** `getWeeklyRowClass` בסגנון `getAttendanceRowClass`, parity לפי אינדקס האברך. ב-CSS: `bg-(--color-bg-app)` לבלוקים אי-זוגיים, `bg-(--color-bg-surface)` לזוגיים.
- **מעברי הרחבה/קיפול חלקים:** AG Grid `animateRows: true` בקונפיג של ה-`DataTable` השבועי.
- **Loading skeleton:** במקום `<p>טוען נוכחות שבועית...</p>` — skeleton בצורת שורות אברך.

### Edge cases ומצבי שגיאה

- **אין אברכים משויכים לסדר:** הודעה קיימת ("אין אברכים משויכים לסדר הזה") נשארת.
- **אברך בלי session ביום מסוים:** ה-status הוא `absent`; שורות הבונוסים מציגות "—" (אין דיווחים).
- **אונס באמצע שבוע:** הסטטוס הוא `ones_*`; שורות הבונוסים מציגות "—" כי אין session.
- **דיווח שבועי שנכשל בשרת:** הודעת שגיאה inline ל-cell ה-bonus + rollback אופטימי של ה-UI.
- **`per_avreich` cross-seder:** אם דווח בסדר אחר, ה-checkbox מסומן ו-disabled עם title "דווח בסדר אחר" — זהה ל-daily.

### עדכון תיעוד

- `docs/PRODUCT.md`: לעדכן את שורת "/" עם תיאור התצוגה החדשה (collapsible, weekly bonuses inline, click-through).
- `.cursor/rules/project-overview.mdc`: לעדכן את התיאור של `GET /api/attendance/summary` עם השדות החדשים.
- יומן השינויים בקובץ זה.

### סטטוס: ✅ הושלם

---

## קריטריוני קבלה

- [x] במצב סגור (ברירת מחדל), הטבלה השבועית נראית כמו היום + עמודות חדשות לבונוסים שבועיים אחרי 7 הימים.
- [x] לחיצה על חץ ▶ ליד שם אברך פותחת שורות בונוסים יומיים פר יום עבור אותו אברך בלבד.
- [x] כפתור "פתח/סגור הכל" משנה את מצב כל האברכים בו-זמנית.
- [x] בונוס יומי boolean מוצג כ-V (ירוק) / "—" (אפור); בונוס select מוצג כ-chip צבעוני עם label של האופציה.
- [x] דיווח/ביטול של בונוס שבועי (boolean או select) inline → מתעדכן ב-DB ובמיידי ב-UI.
- [x] `per_avreich` weekly cross-seder: דיווח בסדר אחד מסמן את הבונוס בכל הסדרים האחרים (גם בטבלה השבועית).
- [x] קליק על תא יום (סטטוס או שורת בונוס) → טאב יומי נפתח עם `selectedDate=<היום שנלחץ>`, השורה של האברך הנכון מוצגת במרכז המסך עם scroll + טבעת מתמשכת עד פעולה משמעותית.
- [x] שינוי שבוע (◀ ▶) שומר את state ההרחבה הפרטני, אבל מטעין מחדש את הנתונים.
- [x] דיווחי `weekly` שנשלחים בכל יום בשבוע (כולל שישי/שבת) נופלים ב-period הנכון (החמישי של שבוע הלוח).
- [x] שאר התצוגות (יומי, חודשי) לא נפגעות.
- [x] TypeScript מתקמפל ללא שגיאות.

---

## יומן שינויים

| תאריך | שלב | תיאור |
|-------|-----|-------|
| 2026-05-17 | 0 — Intake | סבב תכנון עם המשתמש: מודל אינטראקציה (היברידי), מבנה (collapsible β), חוקי שבוע (חמישי + שישי-שבת לשבוע הקודם), סקופ סופי. |
| 2026-05-17 | 1 — Master Plan | יצירת קובץ זה. |
| 2026-05-17 | 2 — DB | נמצאו 9 דיווחי weekly קיימים עם `period_*=0`. הורץ UPDATE שתיקן אותם ל-`(2026, 5, week 2, day 0)` לפי החמישי של שבוע הלוח. אומת ב-SELECT לאחר העדכון. |
| 2026-05-17 | 3 — Server | הוסף `normalizeToWeekThursday` ב-`utils/time.js`; שולב ב-`computePeriodFields` של `bonus.service.js`. הוסף `computeWeeklyPeriodsInRange` (private) + `getDailyReportsInRange` + `getWeeklyReportsInRange` ב-`bonus.service.js`. הוספו `findDailyReportsInRange` ו-`findWeeklyReportsForPeriods` ב-`bonus.repository.js`. הורחב `GET /api/attendance/summary` להחזיר `bonuses_catalog` (`{daily, weekly}`) + `daily_bonus_reports` (`{date: BonusReported[]}`) + `weekly_bonus_reports` (`BonusReported[]`) על כל אברך. השרת אומת ש-עולה ללא שגיאות. |
| 2026-05-17 | 4 — Client foundations | הורחבו טיפוסי `AttendanceAvreichSummary` + `AttendanceSummaryResponse` עם השדות החדשים מהשרת. נוסף `BonusesCatalog`. נוסף `getReportDateForWeekly` ב-`utils/time.ts`. הורחב `useAttendanceWeekly` עם state להרחבת שורות (`expandedIds` + `expandAll` + `toggleExpand` + `toggleExpandAll` + `isExpanded`). הורחב `useAttendancePage` עם `pendingFocus` + `focusInDaily` + `clearPendingFocus`. אין שינוי ויזואלי. `tsc --noEmit` עבר ללא שגיאות. |
| 2026-05-17 | 5 — Client UI read-only | חולץ `useCollapsibleRows<K>` גנרי. נוסף `ChevronToggle` primitive. נוסף `BonusValueDisplay` reusable. הוסבו ב-`DataTable.css` ל-`row-group-even/odd/detail/end` גנריים — שימושיים לכל טבלה עתידית עם שורות מקובצות. שוכתב `WeeklyMatrix` ל-flattening של `status`+`bonus` rows (בלי `rowSpan` — דיסקרימינציה ברנדר של עמודת השם במקום, פתרון נקי יותר). עמודות הטבלה דיסקרימינטיביות לפי kind. הוסף כפתור "פתח/סגור הכל" ב-`AttendanceWeeklyView`. `useAttendanceWeekly` משתמש ב-`useCollapsibleRows`. תוקנו 2 באגים: (א) StrictMode-toggle עם setter מקונן ב-useCollapsibleRows; (ב) AG Grid scroll jumps בעקבות חוסר ב-getRowId. נוסף prop `getRowId` ל-DataTable + `rowKey` יציב לכל WeeklyRow. `tsc --noEmit` עבר. אין שגיאות לינטר. HMR קלט. |
| 2026-05-17 | 6 — Client interactive | נוסף `BonusInputCell` (Reusable — אגנוסטי ל-session/scope). נוסף `useAgGridFlashFocus` (Reusable — flash+scroll גנרי לכל AG Grid עם getRowId). נוסף prop `gridRef` ל-`DataTable` לחשיפת ה-API של AG Grid. הורחבו עמודות הטבלה השבועית בעמודות בונוסים שבועיים אחרי 7 הימים (לפי `display_order`), שמשתמשות ב-`BonusInputCell` בשורת status בלבד. נוסף `onCellClicked` בעמודות הימים → `focusInDaily(avreichId, date)`. ה-`AttendanceTable` היומי משתמש ב-`useAgGridFlashFocus` + `getRowId` כדי לבצע scroll+flash על אברך כש-`pendingFocus` מתעדכן. חיווט מלא ב-AttendancePage (עם הגנת תאריך). תוקנו 6 באגים: chevron toggle StrictMode (`useCollapsibleRows` → `useReducer`), scroll jump (getRowId), focus not working (gridReady gate), navigation feels rushed (flash 2500ms + persistent highlight `row-focused-from-nav` שנעלם רק על פעולה משמעותית), tooltip blocked על תוכן פנימי (`pointer-events-none`), lint errors. `tsc --noEmit` עבר. |
| 2026-05-17 | 7 — Polish + Docs | הופעל `animateRows` ב-DataTable להחלקת הרחבה/קיפול שורות. הוסף `TableSkeleton` (Reusable) במקום הטקסט "טוען...". עודכן `docs/PRODUCT.md` עם תיאור התצוגה השבועית החדשה, סעיף "שדות בונוסים ב-summary" וסעיף "Thursday-anchor" + הוספת bullet ביומן השינויים. עודכן `.cursor/rules/project-overview.mdc` עם החתימה החדשה של `GET /api/attendance/summary` (`bonuses_catalog`, `daily_bonus_reports`, `weekly_bonus_reports`, anchor). הפיצ׳ר הושלם בכל החזיתות. |
| 2026-06-23 | עדכון click-through | **flash הוסר** (בלתי-נראה + התנגש עם `redrawRows`). `useAgGridFlashFocus.ts` → `useAgGridScrollToRow.ts`. click-through = scroll + טבעת `row-focused-from-nav`. ראו Increment 2 / צעד 2.5 ב-`docs/features/attendance-daily-redesign.md`. |
