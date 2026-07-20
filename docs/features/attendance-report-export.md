# ייצוא דוח נוכחות לאקסל

> עודכן לאחרונה: 2026-07-12

## מטרה עסקית

לאפשר למנהל לייצא דוח נוכחות יומי מפורט לקובץ Excel, לפי טווח תאריכים וסדר, מתוך דף הניהול - בלי לעבור ידנית על כל יום בטאב הנוכחות. הדוח תואם לפורמט הקיים (`דוח_נוכחות_{from}_{to}_{שם סדר}.xlsx`): שורה (או יותר) לכל אברך לכל יום רלוונטי, עם סטטוס, זמנים, משך ודיווחי בונוסים יומיים.

## שלבים רלוונטיים לפיצ׳ר זה

- [x] שלב 1 — DB
- [x] שלב 2 — Server
- [x] שלב 3 — Client
- [x] שלב 4 — UX/UI

## In Scope / Out of Scope

**בפנים:**
- Endpoint חדש `GET /api/attendance/export` שמחזיר JSON מוכן לייצוא (לא קובץ בינארי).
- לוגיקת שורות בשרת: מיפוי סטטוס לעברית, פיצול אונס חלקי לשורות, חישוב זמנים/בונוסים.
- טאב **"דוח נוכחות"** ב-`/management`: בחירת טווח תאריכים, בחירת סדר, כפתור "ייצוא לאקסל".
- בניית קובץ `.xlsx` ב-client עם SheetJS (כבר מותקן) - גיליון "נתונים".
- עמודות בונוס **דינמיות** לפי `bonuses_catalog.daily` של הסדר (`display_order`).
- כלול רק **ימים שיש בהם לפחות session אחד** בטווח (שישי/שבת ללא נוכחות נופלים טבעית).
- אברך חסר ביום שיש בו sessions של אחרים - **כן** מופיע (שורת "חסר").

**בחוץ (לא בפיצ׳ר זה):**
- שינוי סכימת DB.
- ייצוא שבועי/חודשי (מטריצת summary) - זה endpoint/פורmat אחר.
- ייצוא PDF.
- הגדרת "ימי סדר פעיל" / לוח שנה של הסדר.
- ייצוא מהטאב היומי/שבועי/חודשי במסך הנוכחות (רק מ-`/management`).
- בונוסים שבועיים/חודשיים/חד-פעמיים בעמודות הדוח.
- endpoint שמחזיר `.xlsx` ישירות מהשרת.

## שאלות פתוחות + החלטות שאושרו

| שאלה | החלטה | תאריך |
|------|--------|-------|
| מגבלת טווח? | **ללא מגבלה קשיחה** (אופציונלי: תקרת בטיחות נדיבה בשרת, למשל 366 יום, רק נגד טעות קלט) | 2026-07-01 |
| אילו תאריכים לכלול? | רק ימים עם ≥1 `attendance_session` בטווח ובסדר | 2026-07-01 |
| סטטוס אונס בדוח? | `ones_regular` + `ones_partial` → **"אונס"** (מאוחד, כמו האקסל) | 2026-07-01 |
| עמודות בונוס? | **דינמיות** מקטלוג הבונוסים היומיים של הסדר | 2026-07-01 |
| מי בונה את הקובץ? | **Client** (SheetJS); השרת מחזיר JSON | 2026-07-01 |
| שם בדוח? | `last_name` + רווח + `first_name` (כמו האקסל, הפוך מה-UI היומי) | 2026-07-01 |
| שם קובץ? | `דוח_נוכחות_{from}_{to}_{sederName}.xlsx` | 2026-07-01 |
| שם גיליון? | `נתונים` | 2026-07-01 |

---

## שלב 1 — DB

### שינויים (SQL להריץ ב-phpMyAdmin)

אין שינוי סכימה. כל הנתונים כבר קיימים ב-`attendance_sessions`, `attendance_events`, `attendance_ones`, `avreich_bonus_reports`, `bonus_types`.

### סטטוס: ✅ אין שינוי DB

---

## שלב 2 — Server

### Endpoints חדשים / משתנים

| Method | Path | Auth | תיאור |
|--------|------|------|-------|
| `GET` | `/api/attendance/export` | ✓ | Query: `seder_id`, `from`, `to` (YYYY-MM-DD). מחזיר JSON לייצוא אקסל. |

#### תגובה מוצלחת (200)

```json
{
  "seder_name": "סדר א׳",
  "from": "2026-05-01",
  "to": "2026-05-13",
  "bonus_columns": [
    { "code": "mussar", "name": "מוסר", "value_type": "select" },
    { "code": "phone_aside", "name": "טלפון בצד", "value_type": "boolean" },
    { "code": "continuous_learning", "name": "למד ברציפות", "value_type": "boolean" }
  ],
  "rows": [
    {
      "date": "2026-05-03",
      "name": "אייזן משה",
      "status": "נוכח",
      "arrived_on_time": "לא",
      "stayed_to_end": "כן",
      "entry_time": "09:34:56",
      "exit_time": "13:01:42",
      "duration": "3:26:46",
      "note": "יצא לרגע",
      "bonuses": {
        "mussar": "למדת בתחילת הסדר",
        "phone_aside": "✓",
        "continuous_learning": "✓"
      }
    }
  ]
}
```

> **הערה:** השדות `arrived_on_time` / `stayed_to_end` / `duration` / ערכי בונוס boolean כבר **מפורמטים לעברית/תצוגה** בשרת (כן/לא/—/✓/תווית select), כדי ש-client יבנה גיליון בלי לוגיקה כפולה.
> **`note`** (string, תמיד קיים): בשורת אונס = `attendance_ones.reason`; בשורת נוכחות = שרשור הערות ה-entry+exit הלא-ריקות של הזוג (`attendance_events.note`, מופרד בפסיק); ריק אם אין.
> **מודל שורות (קטעי-זמן):** יום = קטעי-זמן שלא חופפים, כל קטע שורה אחת. לכל אברך/יום מודפסים **גם** שורת נוכחות לכל זוג כניסה/יציאה **וגם** שורת אונס לכל רשומת אונס (כל סטטוס, כולל נדחה). אונס ונוכחות אינם הדדית-בלעדיים בתצוגה; חפיפה בדיווח חדש נחסמת בשרת (גם מול `rejected` - ראה [attendance-ones-logic.md](../attendance-ones-logic.md) §0). שורות היום ממוינות לפי זמן-התחלה.
> **פיצול שורות נוכחות:** כל זוג כניסה/יציאה שורה נפרדת (עצמאית פר-זוג — `arrived_on_time`/`stayed_to_end`/`status`/`duration` מחושבים לאותו זוג בלבד).
> **סטטוס אונס משובץ בתווית:** `אילוץ - ממתין לטופס` / `אילוץ - ממתין לאישור` / `אילוץ - אושר` / `אילוץ - נדחה`. **נדחה מוצג בנוסף לנוכחות** (תיעוד), לא במקומה. חפיפת נדחה+נוכחות בדיווח חדש נחסמת; שורות כאלה בייצוא = נתון-ישן / תיעוד היסטורי בלבד. **המונח בייצוא הוא "אילוץ" ולא "אונס"** — ראה §"מונח 'אילוץ'" למטה.
> **יציאה אוטומטית:** זוג שאירוע היציאה שלו `source_method='auto'` — הסטטוס מקבל סיומת " - יציאה אוטומטית" (למשל "חלקי - יציאה אוטומטית").
> **"חסר":** רק כשאין לא אונס וגם לא זוגות נוכחות.
> ראה ריכוז מלא של הכללים: [attendance-ones-logic.md](../attendance-ones-logic.md).

#### שגיאות

| code | HTTP | מתי |
|------|------|-----|
| `MISSING_PARAMS` | 400 | חסר `seder_id` / `from` / `to` |
| `INVALID_RANGE` | 400 | `from > to` |
| `RANGE_TOO_LARGE` | 400 | רק אם מופעלת תקרת בטיחות (אופציונלי) |
| `SEDER_NOT_FOUND` | 404 | סדר לא קיים |

> לעדכן גם ב-`.cursor/rules/project-overview.mdc` אחרי מימוש.

### קבצים שהשתנו (בוצע)

- `server/utils/time.js` — **נוספו** `formatHMS` (DATETIME/TIME → `"HH:MM:SS"`) ו-`formatDuration` (שניות → `"h:mm:ss"`, `"—"` ל-null). תואם לפורמט הלקוח.
- `server/repositories/attendance.repository.js` — `findSederById` קיבל `name`; **נוספה** `findOnesInRangeWithTimes(sederId, from, to)` (הקיימת `findOnesInRange` לא מחזירה `absent_from/absent_to` הדרושים לפיצול partial). **עדכון (שדרוג):** `findOnesInRangeWithTimes` מחזירה גם `form_submitted, reason`; `findEventsBySessionIds` מחזירה גם `note`.
- `server/services/attendance.service.js` — `buildExportReport(sederId, from, to)` + helpers פרטיים (`buildExportBonusCells`, `formatFlag`, `EXPORT_STATUS_LABELS`, `onesStatusLabel`, `pairNote`); `isDateAssigned` **חולץ לרמת-מודול** ומשותף כעת גם ל-`getSummaryByRange` (מקור-אמת אחד). **עדכון (שדרוג):** נוכחות מפוצלת לשורה-לכל-זוג (`computeFlags([pair])`), אונס לשורה-לכל-רשומה עם תווית-סטטוס משובצת (כולל rejected), ושדה `note` בכל שורה.
- `server/controllers/attendance.controller.js` — `exportReport`.
- `server/routes/attendance.router.js` — `router.get("/export", ...)` (מוקם ליד `/summary`; אין `/:id` בשורש שיתנגש).

### לוגיקה / כללי עסק

#### 1. תאריכים בטווח

1. שליפת כל ה-`session_date` הייחודיים בטווח `[from, to]` לסדר (מ-`attendance_sessions`).
2. מיון כרונולוגי.
3. אם אין sessions כלל → `{ rows: [], bonus_columns: [...], ... }` (200, לא שגיאה).

#### 2. לכל תאריך שנמצא

- קריאה ללוגיקת `list(date, sederId)` הקיימת (או refactor משותף פנימי) — **אותם חישובים** כמו היומי: `pairEvents`, `computeFlags`, ones, bonuses.
- לכל אברך **משויך** באותו תאריך (כמו היומי — `findAssignedWithSessions` + ACTIVE_ON_DATE):

##### שורת נוכחות — שורה לכל זוג כניסה/יציאה (עצמאית פר-זוג)

לכל זוג ב-`pairEvents(events)` שורה נפרדת. כל שורה מחושבת `computeFlags([pair])` — כלומר על **זוג-בודד** בלבד:

| שדה | חישוב |
|-----|--------|
| `status` | `present`→"נוכח", `partial`→"חלקי", `absent`→"חסר" — פר-זוג (משך הזוג מול 90% מהסדר). אם יציאת הזוג `source_method='auto'` → סיומת " - יציאה אוטומטית" |
| `arrived_on_time` | כניסת הזוג מול תחילת הסדר: `true`→"כן", `false`→"לא", `null`→"" |
| `stayed_to_end` | יציאת הזוג מול סוף הסדר: idem |
| `entry_time` | `formatHMS` של כניסת הזוג |
| `exit_time` | `formatHMS` של יציאת הזוג (ריק אם זוג פתוח) |
| `duration` | `formatDuration(total_seconds)` של הזוג — `—` אם null |
| `note` | שרשור `entry.note`+`exit.note` הלא-ריקים (פסיק); ריק אם אין |
| `bonuses` | לפי עמודות דינמיות (ראה §4) — מוצגים **רק בשורה הראשונה** (בציר-הזמן) של האברך/יום; שאר השורות ריקות |

**זוג יתום** (יציאה בלי כניסה): `status`="חסר", דגלים/משך ריקים, `exit_time` בלבד מלא.
**"חסר"** (שורה בודדת): רק כשאין לאברך באותו יום **לא** רשומת אונס **וגם לא** זוגות נוכחות.

##### שורת אונס — שורה לכל רשומת אונס (כולל נדחה)

לכל רשומה ב-`periods` (**ללא** סינון rejected) שורה נפרדת, **בנוסף** לשורות הנוכחות (לא במקומן). אונס נדחה = תיעוד על ציר-הזמן (תופס משבצת בדיווח חדש) ולא מסתיר נוכחות בתצוגה:

| שדה | חישוב |
|-----|--------|
| `status` | תווית משובצת: pending+!form→"אילוץ - ממתין לטופס"; pending+form→"אילוץ - ממתין לאישור"; approved→"אילוץ - אושר"; rejected→"אילוץ - נדחה" |
| `entry_time` / `exit_time` | חלקי: `absent_from` / `absent_to` (HMS). מלא: ריקים |
| `duration` | חלקי: הפרש from/to. מלא: "—" |
| `arrived_on_time` / `stayed_to_end` | **ריקים** (`""`) — שורת-אונס מייצגת היעדרות |
| `note` | `attendance_ones.reason` (ריק אם אין) |
| `bonuses` | מוצגים **רק בשורה הראשונה** (בציר-הזמן) של האברך/יום; שאר השורות ריקות |

#### 3. מיפוי סטטוס (מקור אמת לדוח)

```
נוכחות (פר-זוג):
  present       → נוכח
  partial       → חלקי
  absent        → חסר
אונס (פר-רשומה, בנוסף לנוכחות, סטטוס משובץ בתווית — התווית בייצוא היא "אילוץ"):
  pending  + !form_submitted → אילוץ - ממתין לטופס
  pending  +  form_submitted → אילוץ - ממתין לאישור
  approved                   → אילוץ - אושר
  rejected                   → אילוץ - נדחה   (מוצג בנוסף לנוכחות, לא במקומה)
יציאה אוטומטית (exit source_method='auto') → סיומת " - יציאה אוטומטית" לסטטוס הנוכחות
not_assigned  → לא מגיע לדוח (אברך לא משויך)
```

#### 4. עמודות בונוס

- `bonusService.getAvailableForSeder(sederId, { frequency: 'daily' })` — ממוין `display_order`.
- **boolean** שדווח: `"✓"`; לא שדווח: `""`.
- **select**: תווית האופציה (`options.label` לפי `value`); לא שדווח: `""`.
- `per_seder`: רק דיווחים עם `seder_id` תואם; `per_avreich`: cross-seder (כמו היומי).
- **הצגה פעם אחת פר-אברך/יום:** ערכי הבונוס שייכים לאברך-ליום (לא לקטע-זמן). לכן הם מודפסים **רק בשורה הראשונה** (בציר-הזמן) של כל אברך/יום; שאר השורות של אותו אברך/יום מקבלות תאים ריקים בעמודות הבונוס — למניעת כפילות ויזואלית באקסל. מיושם בשרת (`buildExportReport`, `emptyBonusCells`) אחרי מיון `dayRows`.

#### 4.1 מונח "אילוץ" (במקום "אונס") — ייצוא בלבד

בקובץ המיוצא תווית האונס היא **"אילוץ"** ולא "אונס". הסיבה: מנהל הכולל גולש עם סינון **נטפרי** שחוסם את המילה "אונס" ומציג במקומה "xxxx" בתוך תאי הסטטוס בקובץ. "אילוץ" הוא מונח נרדף (נסיבות שכופות היעדרות) ונקי מהחסימה. השינוי **מקומי לייצוא בלבד** — מקורו במחרוזות של `onesStatusLabel` (`attendance.service.js`); ערכי ה-DB/enum/API (`ones_type`, `status`, `ones_regular`/`ones_partial`) והתוויות בטאב היומי/סיכום/לקוח **לא** השתנו (עדיין "אונס"). החלה מלאה על כל המערכת נשקלת בעתיד — ראה `docs/backlog.md`.

#### 5. סדר שורות

לכל תאריך: `ORDER BY last_name, first_name` (כמו היומי). בתוך אברך/יום: כל השורות (אונס + נוכחות) ממוינות לפי זמן-התחלה (אונס: `absent_from`; נוכחות: זמן כניסת הזוג) — ציר-זמן.

#### 6. Reuse / refactor (כפי שמומש — גישת batch)

- **אסטרטגיה:** ~5 שאילתות סך-הכל ללא תלות בגודל הטווח (לא N+1): `findSessionsInRange` + `findEventsBySessionIds` + `findOnesInRangeWithTimes` + `getAvailableForSeder` + `getDailyReportsInRange`; ואז בנייה בזיכרון פר-תאריך.
- **מקור-אמת אחד:** שימוש חוזר ישיר ב-`pairEvents` / `computeFlags` (אותם primitives של הטאב היומי `getByDateAndSeder`) — אין drift בלוגיקת הסטטוס/הזמנים. אין שאילתת-ענק אחת: הדוח בנוי מ-3 קרדינליות שונות (events / ones / bonuses) + לוגיקת חישוב שחייבת לחיות ב-application layer (למשל cap של זוג-פתוח ל-`min(now-בישראל, סוף-הסדר)` שאסור ב-SQL).
- `isDateAssigned` חולץ לרמת-מודול ומשותף עם `getSummaryByRange`. **הערת עקביות:** כמו ב-summary, ההשתייכות ליום נקבעת לפי תקופת-השיוך בלבד (לא נבדקת תקופת-פעילות פר-יום). מכיוון שהשבתת אברך סוגרת גם את שיוכיו — במצב-נתונים תקין אין פער; זו בחירה מכוונת לעקביות בין שני דוחות-הטווח.
- פורמט זמן/משך: `formatHMS` / `formatDuration` **נוספו ל-`server/utils/time.js`** (לא היו קיימים בשרת — רק בלקוח). `formatDuration` = `h:mm:ss`, תואם ללקוח.

### סטטוס: ✅ בוצע ואומת (בדיקת אינטגרציה מול DB מוזרע: סדר א׳, 2026-05-01..2026-05-13 — 99 שורות, סטטוסים תקינים, ימי-ללא-session נשמטים, עמודות בונוס דינמיות)

---

## שלב 3 — Client

### קבצים שמשתנים

| קובץ | סוג שינוי |
|------|-----------|
| `client/src/types/attendance.type.ts` | טיפוסים: `AttendanceExportResponse`, `AttendanceExportRow`, `AttendanceExportBonusColumn` |
| `client/src/api/attendanceApi.ts` | `getAttendanceExport(sederId, from, to)` |
| `client/src/lib/excel/exportAttendanceReport.ts` | **חדש** — JSON → workbook, `writeFile` |
| `client/src/components/management/AttendanceReportTab.tsx` | **חדש** — טופס + כפתור ייצוא |
| `client/src/pages/ManagementPage.tsx` | טאב "דוח נוכחות" |

### הערות מימוש

#### API

```ts
export async function getAttendanceExport(
  sederId: number,
  from: string,
  to: string,
): Promise<AttendanceExportResponse>
```

- `axiosClient.get('/attendance/export', { params: { seder_id, from, to } })`

#### בניית Excel (`exportAttendanceReport.ts`)

- כותרות קבועות: `תאריך`, `שם`, `סטטוס`, `בזמן?`, `עד הסוף?`, `שעת כניסה`, `שעת יציאה`, `סך שעות`, `הערה`
- + שמות מ-`bonus_columns[].name` (סדר `display_order` מהשרת)
- שורות: `rows.map` — ערכי בונוס לפי `bonus_columns[].code`
- גיליון: `נתונים`
- `writeFile(workbook, filename)` — דפוס כמו `exportFailedRows.ts`

#### שם קובץ

```ts
`דוח_נוכחות_${from}_${to}_${sederName}.xlsx`
```

- ניקוי תווים לא חוקיים בשם הסדר (בוצע — `sanitizeForFilename` מסיר `\ / : * ? " < > |`).

#### React Query

- **לא חובה** query key קבוע — ייצוא הוא mutation חד-פעמית (`useMutation` או `async` ישיר בלחיצה).
- אין invalidation.

#### טופס

- **react-hook-form** (כלל הפרויקט): `from`, `to`, `seder_id`.
- ברירת מחדל: `from` = תחילת החודש, `to` = היום (Israel) — או ריק; UX יקבע בשלב 4.

### קבצים שהשתנו (בוצע)

- `client/src/types/attendance.type.ts` — נוספו `AttendanceExportBonusColumn`, `AttendanceExportRow`, `AttendanceExportResponse` (תואמים ל-JSON של השרת: כל שדות השורה `string` מפורמטים-לתצוגה). `BonusValueType` הועבר ל-`import` (לא רק re-export) כי הוא בשימוש מקומי. **עדכון (שדרוג):** נוסף `note: string` ל-`AttendanceExportRow`.
- `client/src/api/attendanceApi.ts` — `getAttendanceExport(sederId, from, to)` (דפוס `getAttendanceSummary`).
- `client/src/lib/excel/exportAttendanceReport.ts` — **חדש**, פונקציה טהורה: JSON → workbook (`aoa_to_sheet`, גיליון `נתונים`) → `writeFile`. 9 כותרות קבועות (נוספה "הערה" אחרי "סך שעות") + עמודות בונוס דינמיות לפי סדר השרת. שם קובץ `דוח_נוכחות_{from}_{to}_{sederName}.xlsx`. **RTL:** מוגדר דרך `workbook.Workbook = { Views: [{ RTL: true }] }` (רמת workbook) — **לא** דרך `worksheet['!views']`, שממנו SheetJS 0.20.3 לא קורא את `rightToLeft` (אומת מול `xlsx.mjs` והקובץ שנוצר).
- `client/src/react-query/attendance/attendance.mutations.ts` (+`index.ts`) — `useExportAttendanceMutation` (ללא invalidation; הקורא בונה את ה-xlsx ב-`onSuccess` של `mutate`).
- `client/src/components/management/AttendanceReportTab.tsx` — **חדש**, טופס `react-hook-form` (`seder_id` כ-`<select>` דרך `register`+`setValueAs`; `from`/`to` דרך `register`). ההתנהגות המלאה (כפתור מושבת דרך `watch`, ולידציה חסינה, מצבי-קצה, הודעות) — ראה שלב 4 + יומן QA 4.1.
- `client/src/pages/ManagementPage.tsx` — טאב רביעי "דוח נוכחות".

### סטטוס: ✅ בוצע (מקצה-לקצה; `npm run build` עובר)

---

## שלב 4 — UX/UI

### תיאור הממשק

**מיקום:** `/management` → טאב **"דוח נוכחות"** (רביעי, אחרי "סוגי בונוסים").

**Layout (RTL) — כפי שמומש:** שורה אופקית אחת (`flex flex-wrap items-end gap-4`) עם כל הפקדים והכפתור:

```
┌──────────────────────────────────────────────────────────────┐
│  דוח נוכחות                                                  │
│  ייצוא נתוני נוכחות יומיים לקובץ Excel, לפי סדר וטווח.       │
├──────────────────────────────────────────────────────────────┤
│  מתאריך:[date]  עד תאריך:[date]  סדר:[▼ בחר סדר...]  [ייצוא] │
└──────────────────────────────────────────────────────────────┘
```

- **הסדר הוא `<select>` (dropdown)** ולא pills — התאמה לצילום שאושר. מסונן ל-`is_active`; placeholder "בחר סדר...".
- הודעות ולידציה/שגיאה בשורה דקה מתחת ל-`form` (לא שוברות את השורה האופקית).

**Tokens:** `SectionHeader`, `ErrorPanel`, `inputClass` משותף לכל הפקדים (גובה `h-9` אחיד גם לכפתור).

**זרימה:**

1. משתמש בוחר סדר + טווח.
2. לוחץ "ייצוא לאקסל".
3. כפתור disabled + spinner בזמן fetch.
4. הצלחה → הורדת קובץ אוטומטית (SheetJS `writeFile`).
5. שגיאה → `ErrorPanel` / הודעה inline בעברית (מ-`ApiError`).

**ולידציה client-side (לפני שליחה):**

- כל שלושת השדות חובה (סדר נאכף גם דרך כפתור מושבת).
- `from <= to`.
- `from <= today` — טווח עתידי נחסם עם הודעה.
- טווח <= שנה (366 יום) — נחסם עם הודעה (מגובה ב-`RANGE_TOO_LARGE` בשרת).

### Edge cases ומצבי שגיאה

| מצב | התנהגות | סטטוס |
|-----|---------|-------|
| אין sessions בטווח | **הודעה** "לא נמצאו נתונים בטווח שנבחר" (בלי הורדת קובץ ריק) | ✅ |
| טווח עתידי (`from > today`) | ולידציית client חוסמת: "הטווח מתחיל בעתיד - אין נתונים לייצוא" | ✅ |
| סדר ללא אברכים / לא קיים | 404 / `ErrorPanel` | ✅ |
| `from > to` | ולידציה client + `INVALID_RANGE` מהשרת | ✅ |
| טווח > שנה | ולידציית client "הטווח המרבי לייצוא הוא שנה" + `RANGE_TOO_LARGE` (366) מהשרת | ✅ |
| טעינת sedarim נכשלה | `ErrorPanel`; ה-`<select>` disabled; כפתור מושבת | ✅ |
| אין סדרים פעילים | הודעה מפורשת "אין סדרים פעילים במערכת" במקום ה-dropdown; כפתור מושבת | ✅ |
| כפתור בלי סדר נבחר | הכפתור **מושבת** (`watch` על `seder_id`); ולידציה חסינה `!!value` | ✅ |
| תקלת תשתית (שרת נפול/רשת) | הודעת fallback כללית "הייצוא נכשל. בדוק את החיבור ונסה שוב." | ✅ |
| בונוס select ללא value | תא ריק | ✅ (בשרת) |
| אונס partial - 2 תקופות | 2 שורות באקסל (אותו שם+תאריך) | ✅ (בשרת) |
| נוכחות - 2 זוגות (עם/בלי פער) | 2 שורות, כל אחת עם זמני/דגלי/משך הזוג שלה | ✅ (בשרת) |
| אונס נדחה (rejected) + נוכחות | 2 שורות: הנוכחות + "אילוץ - נדחה" (לא מסתיר נוכחות). **דיווח חדש נחסם ב-409** - תרחיש זה בייצוא = נתון-ישן / תיעוד היסטורי בלבד | ✅ (בשרת) |
| אונס פעיל (מאושר/ממתין) + נוכחות מחוץ לחלון | שורת אונס + שורות נוכחות, לפי זמן | ✅ (בשרת) |
| אונס מלא (regular) בלי events | שורת אונס בלבד, ללא "חסר" | ✅ (בשרת) |
| יציאה אוטומטית | סטטוס "... - יציאה אוטומטית" | ✅ (בשרת) |
| הערת אונס / הערת אירוע | עמודת "הערה" בכל שורה (reason / note מזוג) | ✅ |

### סטטוס: ✅ בוצע (פריסה אופקית + dropdown; אקסל RTL תקין; ולידציה חסינה + מצבי-קצה מלאים)

---

## קריטריוני קבלה

- [x] `GET /api/attendance/export?seder_id=&from=&to=` מחזיר JSON תואם המפרט, עם auth.
- [ ] דוח לטווח 2026-05-01..2026-05-13 + סדר א׳ — **מבנה עמודות ופורמט** תואם לקובץ הדוגמה (טרם בוצע diff פורמלי מול קובץ-הדוגמה).
- [x] ימים ללא sessions (שישי/שבת) **לא** מופיעים בדוח.
- [x] אברך חסר ביום עם sessions של אחרים — מופיע כ"חסר".
- [x] אונס חלקי עם מספר תקופות — שורה לכל תקופה.
- [x] נוכחות עם מספר זוגות כניסה/יציאה — שורה נפרדת לכל זוג (זמנים/דגלים/משך פר-זוג).
- [x] אונס נדחה מוצג בדוח עם תווית "אונס - נדחה"; סטטוס האונס משובץ בתווית (ממתין לטופס/ממתין לאישור/אושר/נדחה).
- [x] אונס (כל סטטוס) מוצג **בנוסף** לנוכחות האמיתית — נוכחות לא נבלעת; "חסר" רק כשאין לא אונס וגם לא זוגות.
- [x] יציאה אוטומטית (`source_method='auto'`) מסומנת בסטטוס — "... - יציאה אוטומטית".
- [x] עמודת "הערה" בכל שורה — אונס=`reason`, נוכחות=הערות ה-entry+exit של הזוג.
- [x] עמודות בונוס דינמיות — הוספת בונוס יומי לסדר משתקף בדוח ללא שינוי קוד.
- [x] טאב "דוח נוכחות" ב-`/management` עם בחירת סדר (dropdown), טווח, וכפתור ייצוא.
- [x] הקובץ יורד בשם `דוח_נוכחות_{from}_{to}_{sederName}.xlsx`.
- [x] הקובץ נפתח RTL ב-Excel (`rightToLeft="1"` דרך `workbook.Workbook.Views`).
- [x] אין שינוי DB; `npm run build` (client) עובר; השרת עולה ללא שגיאות.

---

## יומן שינויים

| תאריך | שלב | תיאור |
|-------|-----|-------|
| 2026-07-01 | 0 — Master Plan | נוצר מסמך פיצ׳ר. החלטות: JSON מהשרת + Excel ב-client; ימים עם sessions בלבד; סטatus "אונס" מאוחד; בונוסים דינמיים; ללא מגבלת טווח קשיחה. |
| 2026-07-01 | 1 — DB | ✅ אין שינוי סכימה. אומת מול `kolel.sql` שכל הנתונים והאינדקסים קיימים. |
| 2026-07-01 | 2 — Server | ✅ בוצע בגישת batch (5 שאילתות, reuse של `pairEvents`/`computeFlags`, `isDateAssigned` חולץ למודול). נוספו `formatHMS`/`formatDuration` לשרת ו-`findOnesInRangeWithTimes`. `GET /api/attendance/export` פעיל. תוקן במפרט: הפורמטרים לא היו קיימים בשרת (הונח בטעות). `arrived/stayed` בשורות אונס = ריק (לאימות מול קובץ-דוגמה). אומת בבדיקת אינטגרציה מול DB. |
| 2026-07-01 | 3 — Client | ✅ בוצע בפיצול 3א (טיפוסים + `getAttendanceExport` + בונה-אקסל טהור + `useExportAttendanceMutation`) ו-3ב (`AttendanceReportTab` עם react-hook-form + טאב ב-`ManagementPage`). גישה: `useMutation` לפעולה חד-פעמית, `aoa_to_sheet` (גיליון `נתונים`), ולידציית client (חובה + `to >= from`). `npm run build` עובר ללא שגיאות. |
| 2026-07-01 | 4 — UX/UI | ✅ בוצע. פריסה אופקית אחת (`flex flex-wrap items-end`) לפי צילום שאושר; הסדר הוחלף מ-`SederSelector` (pills) ל-`<select>` dropdown דרך `register`+`setValueAs` (הוסר `Controller`). **תיקון RTL באקסל:** `worksheet['!views']=[{RTL:true}]` לא עבד (SheetJS 0.20.3 לא קורא ממנו את `rightToLeft` — אומת ב-`xlsx.mjs` ובקובץ שהורד) → הוחלף ב-`workbook.Workbook={Views:[{RTL:true}]}` (אומת round-trip). הודעות שגיאה/ולידציה עברו לשורה מתחת ל-`form`. `npm run build` עובר. |
| 2026-07-03 | תיקון + כללים | ✅ תוקן באג שבו רשומת אונס (במיוחד נדחה) בלעה את הנוכחות האמיתית (`continue`): כעת מודפסים **גם** שורות אונס (כל הסטטוסים) **וגם** שורות נוכחות פר-זוג; "חסר" רק כשאין כלום; שורות היום ממוינות לפי זמן. נוסף סימון "יציאה אוטומטית" בסטטוס (`source_method='auto'`). נוצר מסמך ריכוז כללים [attendance-ones-logic.md](../attendance-ones-logic.md). שרת בלבד — ללא שינוי לקוח/טיפוסים/DB. |
| 2026-07-02 | שדרוג | ✅ פיצול נוכחות לשורה-לכל-זוג (עצמאית פר-זוג עם `computeFlags([pair])`); אונס לשורה-לכל-רשומה עם תווית-סטטוס משובצת (ממתין לטופס/ממתין לאישור/אושר/נדחה — כולל הצגת rejected); עמודת "הערה" חדשה (אונס=`reason`, נוכחות=שרשור `note` של entry+exit). שרת: `findOnesInRangeWithTimes` מחזירה `form_submitted,reason`, `findEventsBySessionIds` מחזירה `note`, helpers `onesStatusLabel`/`pairNote`. לקוח: `note` ב-`AttendanceExportRow` + כותרת "הערה" ב-`exportAttendanceReport.ts`. |
| 2026-07-08 | שיפור | ✅ **בונוסים פעם אחת פר-אברך/יום:** ערכי הבונוס מוצגים רק בשורה הראשונה (בציר-הזמן) של האברך/יום; שאר השורות ריקות בעמודות הבונוס (מניעת כפילות ויזואלית). שרת בלבד — `emptyBonusCells` ב-`buildExportReport` אחרי מיון `dayRows`. **החלפת "אונס"→"אילוץ" בייצוא בלבד:** בגלל סינון נטפרי שחוסם "אונס" ומציג "xxxx" בקובץ; שונו 4 המחרוזות ב-`onesStatusLabel` + JSDoc. שאר המערכת (יומי/סיכום/לקוח) + ה-DB/API ללא שינוי. נוסף §4.1 למסמך. |
| 2026-07-01 | 4.1 — תיקוני QA | ✅ תוקנו באגים ומצבי-קצה שהתגלו בבדיקה: (1) **כפתור לחיץ בלי סדר** + ולידציה שלא חסמה (`value != null` פספס מחרוזת ריקה של select) → כפתור מושבת דרך `watch`, ולידציה חסינה `!!value`; (2) **Uncaught rejection** ב-`mutateAsync` → מעבר ל-`mutate`+`onSuccess`; (3) **הודעת שגיאה טכנית של השרת** → הודעת fallback ידידותית לתקלות תשתית; (4) **תקרת שנה** — `RANGE_TOO_LARGE` (366) בשרת + ולידציית client; (5) **טווח בלי נתונים** → הודעה "לא נמצאו נתונים", בלי הורדת קובץ ריק; (6) **טווח עתידי** (`from > today`) → ולידציה חוסמת עם הודעה; (7) **אין סדרים פעילים** → הודעה מפורשת + כפתור מושבת. `npm run build` עובר. |
| 2026-07-12 | כלל תפוסה | אונס `rejected` תופס משבצת-זמן (חפיפה נאכפת גם מול נדחה). בייצוא: שורת נדחה לצד נוכחות נשארת by-design לתצוגה; חפיפה כזו בדיווח חדש נחסמת - שורות כאלה = נתון-ישן. ראה [attendance-ones-logic.md](../attendance-ones-logic.md) §0. |
