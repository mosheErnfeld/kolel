# היסטוריית שיוך אברכים לסדרים

> עודכן לאחרונה: 2026-05-19

## מטרה עסקית

כשמסירים אברך מסדר באמצע החודש, הנוכחות ההיסטורית שלו נעלמת מכל הדוחות — יומי, שבועי וחודשי. הסיבה: הדוחות בונים את רשימת האברכים לפי שיוך **נוכחי** בלבד (טבלת `avreich_sedarim`), ומחיקת השיוך היא hard delete ללא היסטוריה.

**הפיצ׳ר הזה** מוסיף טווחי תאריכים (`valid_from`, `valid_to`) לשיוכים, כך שהמערכת תדע באילו ימים כל אברך היה שייך לכל סדר. זה מאפשר לראות נוכחות היסטורית בדוחות גם אחרי הסרה, ומונע הצגת "חסר" בימים שבהם האברך כלל לא היה משויך.

**משתמש יעד:** מנהל הכולל.

## שלבים רלוונטיים לפיצ׳ר זה

- [x] שלב 1 — DB
- [x] שלב 2 — Server
- [x] שלב 3 — Client (חלקים א׳, ב׳, ג׳ — תשתית + שיוך/הסרה/עריכה/החזרה)
- [x] שלב 4 — UX/UI (תצוגות שבועי/חודשי — חלק ד׳)

## In Scope / Out of Scope

**בפנים:**
- הוספת `valid_from` ו-`valid_to` לטבלת `avreich_sedarim`
- מיגרציית נתונים קיימים (שיוכים פעילים + שחזור שיוכים שנמחקו מרשומות נוכחות)
- עדכון כל 7 נקודות השרת שנוגעות ב-`avreich_sedarim`
- עדכון דף הסדר: הצגת תאריכים, עריכה, toggle היסטוריה, כפתור "החזר לסדר"
- עדכון דפי נוכחות: הצגת אברכים שהוסרו בסימון אפור, ימים לא-רלוונטיים ריקים
- בחירת תאריך בשיוך ובהסרה (ברירת מחדל היום, ניתן לשנות)

**בחוץ (לא בפיצ׳ר זה):**
- דף פרטי אברך — הצגת סדרים שהאברך שייך אליהם (אין כרגע, לא בסקופ)
- audit log מלא (מי שייך/הסיר + תאריך פעולה)
- שינויים ב-auto-exit job, bonus reports, עדכון/מחיקת נוכחות קיימת (לא מושפעים)

## שאלות פתוחות + החלטות שאושרו

| שאלה | החלטה | תאריך |
|------|--------|-------|
| איך להציג אברך שהוסר בדוח סיכום? | שורה אפורה עם סימון (הערה "הוסר ב-DD/MM") — ימים אחרי ההסרה ריקים, לא "חסר" | 2026-05-19 |
| מה קורה בדף יומי כשצופים בתאריך שבו אברך שהוסר עדיין היה משויך? | מוצג רגיל — ניתן לראות ולערוך נוכחות | 2026-05-19 |
| מיגרציה — מה ה-`valid_from` לשיוכים קיימים? | תאריך רחוק בעבר (01/01/2020) — כאילו תמיד היו משויכים | 2026-05-19 |
| מיגרציה — שיוכים שנמחקו? | לשחזר מ-`attendance_sessions` ו-`attendance_ones`: ליצור שורה עם `valid_from = '2020-01-01'` (כמו כולם), `valid_to` = תאריך הדיווח האחרון | 2026-05-19 |
| מה ה-`valid_to` ברגע הסרה? | ברירת מחדל היום, ניתן לשנות | 2026-05-19 |
| מה ה-`valid_from` בשיוך חדש? | ברירת מחדל היום, ניתן לשנות | 2026-05-19 |
| האם המנהל יוכל לערוך תאריכי שיוך? | כן — עריכה ישירה בדף הסדר | 2026-05-19 |
| איך לראות אברכים שהוסרו בדף הסדר? | toggle "הצג היסטוריה" — כבוי מראה פעילים, דלוק מראה גם היסטוריה | 2026-05-19 |
| שיוך מחדש של אברך שהוסר? | כפתור "החזר לסדר" ליד אברך שהוסר — פותח שורה חדשה עם `valid_from` = היום | 2026-05-19 |
| האם לחסום דיווח בונוס לאברך שהוסר? | לא — להשאיר כמו שזה (בונוס תלוי ב-session, לא בשיוך) | 2026-05-19 |
| תאריכי גבול — `valid_to` inclusive או exclusive? | **inclusive** — `valid_to` הוא היום האחרון שבו האברך משויך. תנאי: `valid_from <= date <= valid_to` | 2026-05-19 |
| האם לאפשר שיוך עם `valid_from` עתידי? | כן — מותר. האברך לא יופיע בנוכחות עד ה-`valid_from` | 2026-05-19 |
| אברך עם מספר תקופות באותו חודש — איך בדוח? | שורה אחת — ימים מכל התקופות מוצגים, ימים בין התקופות ריקים (לא חסר), totals סופרים רק ימי שיוך | 2026-05-19 |
| האם להוסיף UNIQUE constraint ברמת DB למניעת 2 שיוכים פעילים? | לא — בדיקה ברמת שרת בלבד. ללא generated column | 2026-05-19 |
| שיוך והסרה באותו יום — מה ההתנהגות? | מותר. `valid_from = valid_to = היום` → תקופה של יום אחד. האברך נחשב משויך לאותו יום בלבד (inclusive). מופיע בדוח של אותו יום, לא ביום הבא. UNIQUE על `(avreich_id, seder_id, valid_from)` מונע כפילות באותו יום | 2026-05-19 |

---

## שלב 1 — DB

### שינויים (SQL להריץ ב-phpMyAdmin)

#### 1.1 הוספת עמודות לטבלה

```sql
ALTER TABLE avreich_sedarim
  ADD COLUMN valid_from DATE NOT NULL DEFAULT '2020-01-01' AFTER seder_id,
  ADD COLUMN valid_to DATE DEFAULT NULL AFTER valid_from;
```

הסבר: `valid_from` = מתי השיוך בתוקף. `valid_to = NULL` = שיוך פעיל. `valid_to = תאריך` = שיוך שהסתיים.

#### 1.2 עדכון UNIQUE constraint

```sql
-- קודם להוסיף את החדש (FK על avreich_id תלוי באינדקס — צריך חלופי לפני מחיקה)
ALTER TABLE avreich_sedarim
  ADD UNIQUE KEY uq_avreich_seder_period (avreich_id, seder_id, valid_from);

-- עכשיו אפשר למחוק את הישן
ALTER TABLE avreich_sedarim DROP INDEX uq_avreich_seder;
```

הערה: חפיפת טווחים תיבדק בשרת (application-level), לא ב-DB constraint, כי MySQL לא תומך ב-exclusion constraints כמו PostgreSQL. גם מניעת 2 שיוכים פעילים (2×`valid_to IS NULL`) לאותו זוג — ברמת שרת בלבד (נשקל generated column + UNIQUE ב-DB אבל הוחלט שלא).

#### 1.3 בדיקה לפני מיגרציה — שיוכים יתומים

להריץ **לפני** שלבים 1.4-1.5, כדי לראות את המצב:

```sql
-- שיוכים יתומים מ-attendance_sessions
SELECT s.avreich_id, s.seder_id, COUNT(*) AS session_count,
       MIN(s.session_date) AS first_date, MAX(s.session_date) AS last_date
FROM attendance_sessions s
LEFT JOIN avreich_sedarim asdr
  ON asdr.avreich_id = s.avreich_id AND asdr.seder_id = s.seder_id
WHERE asdr.id IS NULL
GROUP BY s.avreich_id, s.seder_id;

-- שיוכים יתומים מ-attendance_ones
SELECT o.avreich_id, o.seder_id, COUNT(*) AS ones_count,
       MIN(o.ones_date) AS first_date, MAX(o.ones_date) AS last_date
FROM attendance_ones o
LEFT JOIN avreich_sedarim asdr
  ON asdr.avreich_id = o.avreich_id AND asdr.seder_id = o.seder_id
WHERE asdr.id IS NULL
GROUP BY o.avreich_id, o.seder_id;
```

לשמור את התוצאות — אחרי המיגרציה להריץ שוב ולוודא ש-0 שורות חוזרות.

#### 1.4 מיגרציה — שחזור שיוכים שנמחקו מ-attendance_sessions

```sql
INSERT INTO avreich_sedarim (avreich_id, seder_id, valid_from, valid_to)
SELECT
  s.avreich_id,
  s.seder_id,
  '2020-01-01' AS valid_from,
  MAX(s.session_date) AS valid_to
FROM attendance_sessions s
LEFT JOIN avreich_sedarim asdr
  ON asdr.avreich_id = s.avreich_id
  AND asdr.seder_id = s.seder_id
WHERE asdr.id IS NULL
GROUP BY s.avreich_id, s.seder_id;
```

הסבר: מחפש זוגות (אברך, סדר) שיש להם רשומות נוכחות אבל אין שיוך. יוצר שורה עם `valid_from = '2020-01-01'` (כמו כל השיוכים הקיימים), `valid_to` = תאריך הדיווח האחרון (שיוך סגור).

#### 1.5 מיגרציה — שחזור שיוכים שנמחקו מ-attendance_ones

```sql
INSERT IGNORE INTO avreich_sedarim (avreich_id, seder_id, valid_from, valid_to)
SELECT
  o.avreich_id,
  o.seder_id,
  '2020-01-01' AS valid_from,
  MAX(o.ones_date) AS valid_to
FROM attendance_ones o
LEFT JOIN avreich_sedarim asdr
  ON asdr.avreich_id = o.avreich_id
  AND asdr.seder_id = o.seder_id
WHERE asdr.id IS NULL
GROUP BY o.avreich_id, o.seder_id;
```

הערה: `INSERT IGNORE` כי שלב 1.4 כבר יצר חלק מהשורות (עם אותו `valid_from = '2020-01-01'`). אם לזוג יש גם sessions וגם ones, ה-`valid_to` יהיה מה-sessions (שנכנס קודם). אם יש רק ones בלי sessions — ייווצר שיוך חדש עם `valid_to` מתאריך האונס האחרון.

#### 1.6 בדיקה אחרי מיגרציה

להריץ שוב את שאילתות 1.3. שתיהן צריכות להחזיר **0 שורות**. אם לא — משהו לא טופל.

### סטטוס: ✅ בוצע ב-phpMyAdmin (2026-05-19)

---

## שלב 2 — Server

### Endpoints חדשים / משתנים

| Method | Path | Auth | תיאור |
|--------|------|------|-------|
| `GET` | `/api/sedarim/:id/avreichim` | ✓ | **משתנה** — מחזיר `valid_from`, `valid_to` לכל אברך. query param `include_history=true` מחזיר גם שיוכים סגורים |
| `POST` | `/api/sedarim/:id/avreichim` | ✓ | **משתנה** — Body מקבל `valid_from?` (ברירת מחדל היום). בדיקת חפיפה עם תקופות קיימות |
| `DELETE` | `/api/sedarim/:id/avreichim/:avreichId` | ✓ | **משתנה** — הופך ל-soft: `valid_to = date`. Body/query מקבל `valid_to?` (ברירת מחדל היום) |
| `PUT` | `/api/sedarim/:id/avreichim/:assignmentId` | ✓ | **חדש** — עריכת תאריכי שיוך. Body: `{ valid_from?, valid_to? }`. בדיקת חפיפה + ולידציה |
| `POST` | `/api/sedarim/:id/avreichim/:avreichId/reactivate` | ✓ | **חדש** — החזרת אברך שהוסר. יוצר שורה חדשה עם `valid_from` מהבקשה |

> לעדכן גם ב-`.cursor/rules/project-overview.mdc` אחרי מימוש.

### קבצים שמשתנים

**Repository — `server/repositories/seder.repository.js`:**
- `findAll()` — ספירה רק של שורות פעילות (`valid_to IS NULL`)
- `findAvreichimBySederId()` — סינון לפי `valid_to IS NULL` (ברירת מחדל), או כולל היסטוריה אם `includeHistory=true`. מחזיר `valid_from`, `valid_to`
- `assignAvreich()` — מקבל `validFrom`, שומר אותו
- `unassignAvreich()` — הופך מ-DELETE ל-UPDATE (`valid_to = date`)
- חדש: `updateAssignment()` — עדכון `valid_from`/`valid_to` לפי assignment ID
- חדש: `findActiveAssignment()` — מחזיר שורה פעילה לזוג (אברך, סדר) אם קיימת
- חדש: `findOverlappingAssignments()` — בודק חפיפות טווחים לפני שיוך/עריכה

**Repository — `server/repositories/attendance.repository.js`:**
- `findAssignedWithSessions()` — מקבל `date` וסינון לפי `valid_from <= date AND (valid_to IS NULL OR valid_to >= date)`
- `findSessionsInRange()` — סינון לפי חפיפה עם הטווח: `valid_from <= to AND (valid_to IS NULL OR valid_to >= from)`. מחזיר `valid_from`, `valid_to` לכל אברך
- `isAvreichAssigned()` — מקבל פרמטר `date` ובודק שורה פעילה בתאריך הנתון

**Service — `server/services/seder.service.js`:**
- `assignAvreich()` — מקבל `validFrom`, בדיקת חפיפה לפני INSERT
- `unassignAvreich()` — מקבל `validTo`, ולידציה (לא לפני `valid_from`), UPDATE במקום DELETE
- חדש: `updateAssignment()` — ולידציה + בדיקת חפיפה + UPDATE
- חדש: `reactivateAvreich()` — בדיקה שאין שיוך פעיל, יצירת שורה חדשה

**Service — `server/services/attendance.service.js`:**
- `getByDateAndSeder()` — אין שינוי (ה-repository כבר ידאג)
- `getSummaryByRange()` — הלוגיקה שבונה `avreichMap` צריכה לדעת לכל אברך את `valid_from`/`valid_to` ולשלב ב-response. ימים מחוץ לטווח השיוך לא נספרים ב-totals ומסומנים ב-API
- `addPair()` — `isAvreichAssigned` נקרא עם תאריך ה-session (לא "היום")
- `reportOnes()` — `isAvreichAssigned` נקרא עם תאריך האונס

**Controller — `server/controllers/seder.controller.js`:**
- `assignAvreich` — חילוץ `valid_from` מה-body
- `unassignAvreich` — חילוץ `valid_to` מה-body, שינוי תגובה מ-204 ל-200 עם הנתונים
- חדש: `updateAssignment` — חילוץ + ולידציה
- חדש: `reactivateAvreich`

**Routes — `server/routes/seder.router.js`:**
- הוספת `PUT /:id/avreichim/:assignmentId`
- הוספת `POST /:id/avreichim/:avreichId/reactivate`

### לוגיקה / כללי עסק

**ולידציות בשיוך:**
- `valid_from` חייב להיות תאריך תקין
- אין שיוך פעיל קיים לאותו זוג (אברך+סדר) — אם יש, שגיאה `ASSIGNMENT_ALREADY_ACTIVE`
- אין חפיפה עם שורות היסטוריות (טווח חדש לא נוגע בטווחים קיימים)

**ולידציות בהסרה:**
- `valid_to` לא לפני `valid_from` של השורה
- `valid_to` חייב להיות תאריך תקין
- השורה חייבת להיות פעילה (`valid_to IS NULL`)

**ולידציות בעריכת תאריכים:**
- `valid_from` לא אחרי `valid_to` (אם שניהם קיימים)
- אין חפיפה עם שורות אחרות לאותו זוג
- **שימו לב**: אם משנים `valid_from` לתאריך מאוחר מרשומות נוכחות קיימות — **לא חוסם** (רשומות ישנות נשארות; פשוט לא יוצגו בדוחות אם הן מחוץ לטווח)

**שינוי ב-attendance summary — כללי חישוב:**
- כל אברך שהיה משויך לפחות יום אחד בטווח — נכלל
- שדה `assignment_periods: { valid_from, valid_to }[]` מוחזר ב-API לכל אברך (יכול להיות יותר מתקופה אחת)
- אברך עם מספר תקופות באותו טווח → **שורה אחת** בדוח, עם כל הימים הרלוונטיים מכל התקופות
- `days[]` — ימים שמחוץ לכל טווחי השיוך מקבלים סטטוס חדש `not_assigned` (במקום `absent`)
- `totals.total` — סופר רק ימים שבהם היה משויך (מכל התקופות)
- `totals` האחרים (present/partial/absent/ones) — רק בימי שיוך
- תאריכי גבול **inclusive**: `valid_from <= date <= valid_to`

**קודי שגיאה חדשים:**

| code | status | מצב |
|------|--------|-----|
| `ASSIGNMENT_ALREADY_ACTIVE` | 409 | ניסיון שיוך כשכבר יש שיוך פעיל |
| `ASSIGNMENT_OVERLAP` | 409 | הטווח החדש חופף שורה קיימת |
| `ASSIGNMENT_INVALID_DATES` | 400 | `valid_to` לפני `valid_from` |
| `ASSIGNMENT_NOT_ACTIVE` | 400 | ניסיון הסרה על שורה שכבר סגורה |

### סטטוס: ✅ בוצע (2026-05-19)

---

## שלב 3 — Client

### קבצים שמשתנים

| קובץ | סוג שינוי |
|------|-----------|
| `src/types/seder.type.ts` | הוספת `valid_from`, `valid_to`, `assignment_id` ל-`SederLinkedAvreich` |
| `src/types/attendance.type.ts` | הוספת `assignment_valid_from`, `assignment_valid_to` לטיפוסי summary; הוספת סטטוס `not_assigned` |
| `src/api/sedarimApi.ts` | עדכון `getSederAvreichim` (query param `include_history`), `assignAvreich` (body עם `valid_from`), `unassignAvreich` (body עם `valid_to`), חדש: `updateAssignment`, `reactivateAvreich` |
| `src/react-query/sedarim/sedarim.queries.ts` | עדכון query `avreichim` עם פרמטר `includeHistory` |
| `src/react-query/sedarim/sedarim.mutations.ts` | עדכון `useUnassignAvreichMutation`, חדש: `useUpdateAssignmentMutation`, `useReactivateAvreichMutation` |
| `src/react-query/sedarim/sedarim.keys.ts` | הרחבת מפתח `avreichim` לכלול `includeHistory` |
| `src/pages/SederDetailPage.tsx` | state ל-toggle היסטוריה, props חדשים |
| `src/components/sedarim/SederAvreichimGrid.tsx` | **שינוי משמעותי** — עמודות תאריך, סגנון אפור לשורות סגורות, toggle היסטוריה, כפתור "החזר לסדר", עריכת תאריכים |
| `src/components/sedarim/AssignAvreichModal.tsx` | שדה `valid_from` (date picker, ברירת מחדל היום). סינון "כבר משויך" לפי שיוך פעיל |
| חדש: `src/components/sedarim/UnassignAvreichModal.tsx` | מודל עם date picker ל-`valid_to` (ברירת מחדל היום) + טקסט אישור |
| חדש: `src/components/sedarim/EditAssignmentModal.tsx` | מודל לעריכת `valid_from`/`valid_to` של שיוך קיים |
| `src/components/sedarim/SedarimCards.tsx` | אין שינוי (ספירה מגיעה מ-API שכבר מעודכן) |
| `src/components/attendance/AttendanceView.tsx` | אין שינוי (מקבל נתונים מ-API) |
| `src/components/attendance/AttendanceWeeklyView.tsx` | סימון אפור לשורות אברכים שהוסרו; תאים ריקים לימים מחוץ לשיוך |
| `src/components/attendance/AttendanceMonthlyView.tsx` | אותו דבר — שורות אפורות + תאים ריקים + totals מעודכנים |
| `src/constants/attendanceStatus.ts` | הוספת `not_assigned` |
| `src/utils/attendanceHelpers.ts` | helper לבדיקה אם תאריך בטווח שיוך |

### הערות מימוש

- כל הטפסים החדשים (שיוך/הסרה/עריכה) בנויים עם react-hook-form
- `DELETE /sedarim/:id/avreichim/:avreichId` נשאר DELETE — השרת עושה soft delete (UPDATE `valid_to`) במקום hard delete. Body אופציונלי: `{ valid_to? }` (ברירת מחדל היום). מחזיר `200` עם `{ valid_to }` במקום `204`
- invalidation: שיוך/הסרה/עריכה צריכים לבטל גם `sedarimKeys.avreichim` וגם `attendanceKeys.all` (כי דוחות מושפעים)

### סטטוס: ✅ בוצע — חלקים א׳ + ב׳ + ג׳ (2026-05-19); נשאר חלק ד׳ (תצוגות שבועי/חודשי)

---

## שלב 4 — UX/UI

### תיאור הממשק

**דף סדר — טבלת אברכים:**
- עמודות: שם | קוד אישי | משויך מ- | משויך עד | פעולות
- שורות פעילות (ללא `valid_to`): רגילות. עמודת "עד" מציגה "—" או ריק
- שורות סגורות (`valid_to` מלא): רקע אפור בהיר, טקסט חיוור. עמודת "עד" מציגה תאריך
- toggle למעלה: "הצג היסטוריה" — כבוי (ברירת מחדל) מסתיר שורות סגורות
- כפתור "שייך אברך" — פותח `AssignAvreichModal` עם date picker ל-valid_from
- פעולות בשורה פעילה: עריכת תאריכים | הסרה (פותח `UnassignAvreichModal`)
- פעולות בשורה סגורה: עריכת תאריכים | "החזר לסדר"

**מודל שיוך:**
- שדה חדש: "משויך החל מ-" עם date picker (ברירת מחדל היום)
- שאר הלוגיקה כמו היום

**מודל הסרה:**
- טקסט: "הסרת [שם] מסדר [שם]. הנוכחות ההיסטורית תישמר."
- שדה: "הסרה בתוקף מ-" עם date picker (ברירת מחדל היום)
- כפתור: "הסר מהסדר"

**מודל עריכת תאריכים:**
- שדה "משויך מ-" (date picker)
- שדה "משויך עד" (date picker, ריק = פעיל)
- כפתור: "שמור"

**דפי נוכחות — יומי:**
- אם צופים בתאריך שבו אברך היה משויך (גם אם כבר הוסר) — מופיע רגיל, פעולות עריכה פעילות
- אם צופים בתאריך שבו אברך לא היה משויך — לא מופיע

**דפי נוכחות — שבועי/חודשי:**
- אברך שהוסר ויש לו נוכחות בטווח — שורה אפורה
- תאים בימים שמחוץ לטווח השיוך — רקע אפור בהיר, ריקים (לא "חסר")
- totals — רק ימי שיוך

### Edge cases ומצבי שגיאה

| מצב | התנהגות |
|-----|---------|
| שיוך כשכבר פעיל | שגיאה `ASSIGNMENT_ALREADY_ACTIVE` — הודעה: "האברך כבר משויך לסדר הזה" |
| הסרה כשכבר הוסר | שגיאה `ASSIGNMENT_NOT_ACTIVE` — הודעה: "השיוך כבר לא פעיל" |
| חפיפת טווחים | שגיאה `ASSIGNMENT_OVERLAP` — הודעה: "הטווח חופף שיוך קיים" |
| `valid_to` לפני `valid_from` | שגיאה `ASSIGNMENT_INVALID_DATES` — הודעה: "תאריך סיום לא יכול להיות לפני תאריך התחלה" |
| עריכת `valid_from` אחרי רשומות נוכחות | מותר — רשומות נוכחות נשארות, פשוט לא מוצגות בדוחות מחוץ לטווח |
| אברך ב-2 סדרים, מוסר מאחד | רואים את הנוכחות בסדר שהוסר ממנו, בלי השפעה על הסדר השני |
| דוח שבועי: אברך שויך ביום ג׳ | ימים א׳-ב׳ ריקים (לא חסר), ג׳-ש׳ לפי נוכחות בפועל |
| אברך עם 2 תקופות באותו חודש (1-10, 20-31) | שורה אחת. ימים 1-10 ו-20-31 לפי נוכחות, ימים 11-19 ריקים. totals = 21 ימי שיוך |
| שיוך עם `valid_from` עתידי | מותר. האברך לא מופיע בנוכחות/דוחות עד ה-`valid_from`. בדף סדר מוצג עם סימון "ישויך מ-..." |
| הסרה עם `valid_to` בעבר (יש נוכחות אחרי) | מותר. רשומות נוכחות נשארות ב-DB, לא מוצגות בדוחות מחוץ לטווח |
| race condition — שני שיוכים מקבילים | השרת בודק לפני INSERT, אם שניהם עוברים → ה-UNIQUE על `valid_from` עלול לתפוס. טיפול בשגיאת duplicate gracefully |
| שיוך והסרה באותו יום | תקין. נשמר כתקופה של יום אחד (`valid_from = valid_to`). מופיע בדוח של אותו יום; ב-toggle "הצג היסטוריה" מוצג באפור. ניסיון שיוך נוסף באותו יום ייחסם ע"י UNIQUE עם הודעה ברורה |

### סטטוס: ✅ בוצע (2026-05-19) — שורות אפורות לאברכים שהוסרו + תאים ריקים בימים מחוץ לטווח שיוך

---

## קריטריוני קבלה

- [x] אברך שמסירים מסדר — הנוכחות ההיסטורית שלו ממשיכה להופיע בדוחות
- [x] בדוח סיכום — ימים שאחרי ההסרה ריקים, לא "חסר"
- [x] בדוח סיכום — totals נספרים רק לימי שיוך
- [x] בדף יומי — צפייה בתאריך עבר מציגה את מי שהיה משויך באותו יום
- [x] אי אפשר לדווח נוכחות חדשה על אברך שהוסר
- [x] בדף הסדר — toggle "הצג היסטוריה" מראה/מסתיר שיוכים ישנים
- [x] בדף הסדר — ניתן לערוך תאריכי שיוך
- [x] בדף הסדר — כפתור "החזר לסדר" עובד ויוצר תקופה חדשה
- [x] שיוך חדש עם בחירת תאריך עובד
- [x] הסרה עם בחירת תאריך עובד
- [x] מיגרציה — שיוכים קיימים מקבלים `valid_from` = 01/01/2020
- [x] מיגרציה — שיוכים שנמחקו משוחזרים מרשומות נוכחות (`valid_from = 2020-01-01`, `valid_to` = דיווח אחרון)
- [x] מיגרציה — שאילתות בדיקה מחזירות 0 שורות אחרי ההרצה

---

## יומן שינויים

| תאריך | שלב | תיאור |
|-------|-----|-------|
| 2026-05-19 | תכנון | יצירת מסמך ראשי — כל ההחלטות אושרו בשיחה |
| 2026-05-19 | תכנון | החלטות נוספות: תאריכי גבול inclusive, שיוך עתידי מותר, מספר תקופות = שורה אחת בדוח, ללא DB constraint למניעת כפילויות פעילות |
| 2026-05-19 | DB | שלב 1 בוצע — עמודות valid_from/valid_to נוספו, UNIQUE עודכן (סדר הפוך בגלל FK), מיגרציה הורצה, בדיקות עברו |
| 2026-05-19 | Server | שלב 2 בוצע — repositories (סינון valid_from/valid_to בכל 5 שאילתות), services (ולידציות חפיפה, soft delete, not_assigned בסיכום), controllers (endpoints חדשים PUT/POST reactivate), routes, dbError mapper |
| 2026-05-19 | Client | חלק א׳ — תשתית: טיפוסים, פורמטר formatDateHe, API + React Query, דף הסדר עם עמודות תאריך, toggle "הצג היסטוריה", שורות אפורות, getRowId לפי assignment_id |
| 2026-05-19 | Client | חלק ב׳ — שיוך והסרה עם תאריכים: AssignAvreichModal עבר ל-RHF + שדה valid_from, UnassignAvreichModal חדש (RHF + date picker + טקסט אישור), הסרת window.confirm/alert |
| 2026-05-19 | Client | חלק ג׳ — עריכה והחזרה: EditAssignmentModal, ReactivateAvreichModal, עמודת פעולות מותאמת לכל שורה (active/closed), הצגת valid_from + min ב-UnassignAvreichModal |
| 2026-05-19 | Client | תיקון invalidation: פיצול sedarimKeys.avreichim ל-avreichimBase + avreichim כדי שמוטציות שיוך/הסרה יחדשו את הטבלה גם כאשר toggle ההיסטוריה דלוק |
| 2026-05-19 | Client | חלק ד׳ — תצוגות נוכחות: StatusCell מציג תא ריק ל-not_assigned (במקום תווית), שורות אפורות לאברכים שהוסרו ב-WeeklyMatrix וב-MonthlyTable (re-use של row-assignment-closed) |
