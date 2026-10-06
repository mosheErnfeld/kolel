# מוצר וחוויית משתמש — Kolel

> **מסמך חי:** עדכן כאן כל החלטה מוצרית, מסך, או עיצוב שדיברת עליה. הסוכן ב-Cursor נשען על הקובץ הזה כדי "לדעת" מה האתר אמור להיות.

## מה המערכת עושה

ניהול כולל: אברכים, סדרים, ניהול, דשבורד/בית, והתחברות.

## קהל משתמשים (חוזה מוצר)

> **מקור-אמת יחיד.** אותו ניסוח גם ב-`.cursor/rules/project-overview.mdc`. אל תשכפל את הכלל במסמכי פיצ׳ר — רק הפנה לכאן.

- **ממשק האתר (`client/`) — רק למנהל / מזכיר הכולל.** אין מסכי אברך, אין פורטל אברכים, אין תצוגות "לקהל".
- **אברכים מתממשקים רק דרך המערכת הטלפונית (`phone/`).**
- **הטלפון כרגע הוא שיחה נכנסת בלבד:** אברך מתקשר מטלפון מורשה (`authorized_phones` + grant פעיל) ומזדהה. אין שיחות יוצאות / מנוע חיוג יזום.
- השלכה לעיצוב ופיצ׳רים: כל UI חדש הוא לצוות הניהול; כל flow לאברך עובר ב-IVR (או נדחה במפורש).
- **קונקרטיות נמוכה בפועל:** מפעיל יחיד (מנהל/מזכיר) עובד על הממשק בכל רגע נתון; אין תרחיש רב-משתמשים במקביל. השלכה: מרוצים (races) הם סיכון-קצה נמוך ולא תרחיש-ליבה - שיקול לגיטימי בבחירת רמת-ההגנה, אך אינו פוטר מאכיפת אינווריאנט כשהיא זולה.

## דפים וזרימות (מצב נוכחי בקוד)

| נתיב / אזור | תפקיד |
|-------------|--------|
| `/login` | התחברות |
| `/` (נוכחות) | מסך נוכחות עם 3 טאבים — **יומי** (טבלת אברכים משויכים לסדר עם סטטוס/בזמן?/עד הסוף?/משך, ניהול זוגות + אונס ב-panel אחד — `AttendanceRowDetailDrawer`; summary status-aware; pill "אונס" פותח את אותו panel), **שבועי** (מטריצת אברך×יום א׳–ש׳: שורת סטטוס עם chevron הרחבה לכל אברך + שורות-בנות לבונוסים יומיים, עמודות לבונוסים שבועיים בקצה הטבלה לדיווח inline, קליק על תא יום מנווט לטאב היומי עם פוקוס מתמשך על האברך), **חודשי** (סיכום נוכחות מורחב: נוכח/חלקי/חסר/אונס/סה״כ, יציאה אוטומטית קליקבילית ליומי, אונסים לטיפול, סיכומי בונוסים יומיים/שבועיים, ודיווח inline לבונוסים חודשיים). בחירת סדר + בקרי תקופה דינמיים בקצה השמאלי של ה-tab bar (date picker ל-יומי, `PeriodNavigator` ל-שבועי/חודשי). |
| `/avreichim` | רשימת אברכים — טבלה עם עמודת **סטטוס** (4 מצבים: פעיל / פעיל עד / פעיל מ- / לא פעיל), toggle **"כולל לא פעילים"** (מציג גם ended), פעולות לפי מצב: השבת / בטל השבתה / בטל הפעלה / הפעל מחדש / עריכה. ברירת מחדל = NOT_ENDED (כולל עתידיים). מודלים: `AvreichDeactivateModal`, `AvreichReactivateModal` |
| `/avreichim/:id` | **Legacy** — פרטי אברך + כפתור "עריכה" (תמיד זמין). **לא עודכן** לפיצ'ר השבתה: עריכה ל-ended נכשלת בשרת (`AVREICH_INACTIVE`). **Deferred:** read-only + באנר סטטוס + הפעל מחדש + היסטוריית תקופות |
| `/sederim` | סדרים - רשימת כרטיסים: שם, שעות, **ימי-פעילות כטקסט** (`א׳, ב׳, ג׳, ד׳, ה׳`/`אין ימים פעילים`; קריאה בלבד, מתחת לשורת השעות), ספירת אברכים משויכים, סטטוס פעיל. לחיצה על כרטיס עוברת ל-`/sederim/:id`. **טופס "הוספת סדר"** כולל רצועת ימי-פעילות (ברירת-מחדל א׳-ה׳) שנשמרת מהיום מיד אחרי יצירת הסדר (שתי קריאות; כשל בשנייה - הסדר קיים ומוצגת הודעה שמנתבת לדף הסדר). טופס **עריכת** סדר - בלי ימים; העריכה רק בדף הסדר |
| `/sederim/:id` | פרטי סדר: כותרת + כפתור עריכה (`SederDetailHeader`), **שורת ימי-פעילות** (הימים כטקסט + "עריכה" צמוד) שפותחת מודאל הדלקה/כיבוי של שבעה ימים עם משפט-תוצאה חי, הסטה ללוח לשינוי חד-פעמי, ו**דיאלוג-אישור** לפני שמירה (`ConfirmDialog` במקום המודאל, "חזרה" מחזיר למודאל עם הבחירה). כלל התחולה: **מהיום**; יום-השבוע של היום כשהסדר כבר התחיל - **משבוע הבא** (הערה קטנה בשורה עד חצות). העבר לא משוכתב. עובד גם על סדר מושבת. כרטיס מדיניות טלפון (`SederPolicyCard` — `phone_window_before/after_minutes`) + כפתור עריכה, טבלת אברכים משויכים (`SederAvreichimGrid`) עם עמודות **סטטוס שיוך** + **סטטוס בכולל** (4 מצבים), שיוך/ביטול שיוך/החזרה לסדר. שיוך חדש (`AssignAvreichModal`) — רק אברכים עם `is_active===1`. "החזרה לסדר" מנוטרלת לאברך לא-פעיל בכולל |
| `/management` | טאבים (קומפוננטת `Tabs` גנרית ב-`components/ui/Tabs.tsx`): **טלפונים מורשים** — טבלת AG Grid עם עמודות: מספר, תיאור, סטטוס, נוסף ע״י; טאבי סינון פנימיים: פעילים / פגי תוקף / הכל; כפתורי "הוסף מספר" (`AuthorizedPhoneAddModal`) ו-detail per-row. **סוגי בונוסים** — קטלוג הבונוסים (ראו "תוספות"). **תזכורות** (`RemindersTab`) — 3 סקציות (אונס / בונוסים שבועיים / בונוסים חודשיים), כל זרם כ-`ReminderCard` עם תווית `streamEnabledLabel` (פעילה/כבויה) + summary "מתחיל להזכיר..." frequency-aware. לחיצה על "ערוך לוח" פותחת `ScheduleDrawer` (משמאל) עם CRUD מלא להיסטוריית הלוח (`ScheduleEntryForm`); prefix "כלל זה בתוקף מ-". **דוח נוכחות** (`AttendanceReportTab`) — ייצוא דוח נוכחות יומי מפורט ל-Excel: שורה אופקית אחת עם `מתאריך`/`עד תאריך` (date inputs) + `סדר` (dropdown) + כפתור "ייצוא לאקסל". השרת מחזיר JSON מפורמט-לתצוגה (`GET /api/attendance/export`), והלקוח בונה `.xlsx` עם SheetJS (גיליון `נתונים`, RTL). |
| `/` (נוכחות — אונס) | ניהול אונס מתוך `AttendanceRowDetailDrawer`: תקופות-האונס מוצגות ב-`UnifiedEventList` (רשימה אחת ממוינת-לפי-זמן עם זוגות-הנוכחות, ראו למטה) כ-`OnesPeriodCard`; form יצירה inline (`OnesPeriodForm`) בפוטר המשותף. הטופס מציג תמיד שדות "משעה"/"עד שעה"; **`ones_type` נגזר מהטווח** (`regular` = כל הסדר, אחרת `partial` — `deriveOnesType`), עם תווית-חיווי חיה "ייסומן כ:" (אין בחירת-סוג ידנית). שיקוף-חפיפה `client_mirror` inline + שמירה מושבתת עד תיקון. אישור/דחייה/checkbox-טופס per-period. בטבלה: pill "אונס" (מסגרת / sky-100 עם Check כשיש תקופות) + `OnesStatusBadge` בעמודת סטטוס. לחיצה על pill או על שורה — אותו panel. |

(הוסף/ערוך שורות כשמוסיפים מסכים.)

### עקרון IA: בית אחד לכל ישות (הוכרע 2026-07-30, בעקבות M1 - לוח שנה)

**כלל:** ישות נערכת במקום **אחד** - "הבית" שלה. דשבורדים ותצוגות-רוחב **מציגים ומקשרים**, הם
לא בעלי-הבית. חל כעיקרון-רוחב, לא רק על לוח השנה:

- **`/sederim/:id`** הוא הבית של **תצורת הסדר**: שם, שעות בסיס, ימי-פעילות, מדיניות טלפון,
  אברכים משויכים. כל אלה נערכים שם ורק שם.
- **`/calendar`** הוא הבית של **תאריכים**: תקופות בשם, ימים חריגים, וחריגות פר-סדר-ביום
  (ביטול/שעות-שונות בתאריך ספציפי). לא עורך תצורת-סדר - מציג ומקשר אליה.
- **לשון:** "ימי פעילות" הוא המונח למה שנקרא ב-DB `seder_activity_patterns` (באיזה ימים בשבוע
  הסדר פעיל, כברירת מחדל). המילה "תבנית"/"תבניות" שמורה אך ורק ל"תבניות חריגה" - ישויות
  רב-פעמיות עתידיות (למשל ר"ח) שמוחלות ידנית על תאריכים בלוח. שתי המשמעויות לא מתערבבות בממשק.
- **עקרון ההסטה:** מסך-תצורה שהוא "דלת שגויה" נפוצה לכוונה שכיחה יותר (למשל: מנהל שמגיע ללוח
  כדי לבטל סדר ליום שישי הקרוב, לא כדי לשנות תצורה קבועה) - מסיט אליה במפורש בטקסט, לא רק מסתמך
  על כך שהמסך הנכון "יימצא".

פירוט מלא + הנימוק המלא של ההכרעה: `docs/features/takanon-m1-calendar.md` (סעיף "שינוי-החלטה
מתועד (יחידה 4 - ימי-פעילות, 2026-07-30)") ו-`docs/features/seder-activity-days.md`.

## API — סדרים

| Method | Path | Auth | תיאור |
|--------|------|------|-------|
| `GET` | `/api/sedarim` | ✓ | רשימת כל הסדרים עם `avreichim_count`. אין policy ואין רשימת אברכים ברשימה זו |
| `GET` | `/api/sedarim/:id` | ✓ | סדר בודד עם אובייקט `policy` (או `null`) |
| `POST` | `/api/sedarim` | ✓ | יצירת סדר. Body: `{ name, start_time, end_time, description?, is_active? }`. מחזיר `201` + אובייקט הסדר |
| `PUT` | `/api/sedarim/:id` | ✓ | עדכון סדר. Body: `{ name, start_time, end_time, description?, is_active }` |
| `DELETE` | `/api/sedarim/:id` | ✓ | מחיקת סדר. מחזיר `204` |
| `PUT` | `/api/sedarim/:id/policy` | ✓ | Upsert מדיניות. Body: `{ phone_window_before_minutes, phone_window_after_minutes, is_active }` |
| `GET` | `/api/sedarim/:id/avreichim` | ✓ | רשימת אברכים משויכים לסדר |
| `POST` | `/api/sedarim/:id/avreichim` | ✓ | שיוך אברך לסדר. Body: `{ avreich_id }`. מחזיר `201` |
| `DELETE` | `/api/sedarim/:id/avreichim/:avreichId` | ✓ | ביטול שיוך. מחזיר `204` |

## נוכחות יומית — כללי חישוב

המסך הראשי (`/`) מציג את כל האברכים המשויכים לסדר שנבחר, עם דגלים מחושבים ב-service (`server/services/attendance.service.js`).

- **זיווג events**: האירועים של ה-session ממוינים לפי `event_time`. כל `entry` פותח זוג, ה-`exit` הבא סוגר אותו. `entry` בלי `exit` עוקב = זוג פתוח (עדיין בפנים).
- **`arrived_on_time`**: `true` אם הכניסה הראשונה ≤ `seder.start_time`, אחרת `false`. `null` אם אין session.
- **`stayed_to_end`**: `true` אם היציאה האחרונה ≥ `seder.end_time`, אחרת `false`. `null` אם אין session או אם הזוג האחרון פתוח (אין יציאה עדיין).
- **`total_seconds`**: סכום משכי כל הזוגות בשניות. זוג פתוח נחשב עד `min(now, seder.end_time)`.
- **`status`**:
  - `absent` — אין session לאותו יום/סדר **וגם** אין דיווח אונס.
  - `present` — `total_seconds >= 90%` ממשך הסדר (ורשומת אונס לא קיימת).
  - `partial` — פחות מ-90% (ורשומת אונס לא קיימת).
  - `ones` — קיימת רשומה ב-`attendance_ones` לצירוף (אברך, סדר, תאריך). **דורסת** את שלושת הסטטוסים האחרים לצורך תצוגה ודיווח.

### ולידציה של `POST /api/attendance`

לפני שמירת זוג חדש, ה-service בודק:

- `entry_time >= seder.start_time`.
- `exit_time <= seder.end_time` (אם סופק).
- `entry_time < exit_time` (אם סופק `exit_time`).
- **אין חפיפה ולא נגיעה בקצוות** עם זוגות קיימים של אותו session. הבדיקה היא `<=` / `>=`: אסור ש-event חדש ייפול בדיוק על שניית קצה של זוג קיים, אחרת שני events ייפלו על אותה שנייה ויפגעו בצימוד הכרונולוגי. זוג פתוח קיים (בלי exit) נחשב תפוס עד `seder.end_time`. זוג חדש בלי exit נחשב תפוס עד `seder.end_time`.
- אם לא קיים session לצירוף (avreich, seder, date) — נוצר חדש בתוך טרנזקציה יחד עם אירועי הכניסה/יציאה.

תגובה: `201 { session_id }`. ה-UI סומך על `invalidateQueries(attendanceKeys.all)` כדי לרענן את ה-GET ולהציג את הנתונים המעודכנים.

### עריכה ומחיקה של זוג קיים

הפעולות הן ברמת **זוג** (entry + exit אופציונלי), מזוהות לפי `entry_id` שהוא יציב לאורך חיי הזוג.

#### `PUT /api/attendance/pairs/:entryId`

Body:

```json
{ "entry_time": "09:00:30", "exit_time": "13:00:45" }
```

- `entry_time` / `exit_time` מקבלים `HH:MM` או `HH:MM:SS` ומנורמלים בשרת ל-`HH:MM:SS` קנוני (ראו "פורמטי זמן ו-timezone").
- `exit_time` רשות. אם לא נשלח / `null`: ה-exit הקיים (אם יש) נמחק והזוג נהפך לפתוח. אם הזוג היה פתוח ונשלח `exit_time` — נוצר exit חדש.
- ולידציה: `entry_time >= seder.start_time`, `exit_time <= seder.end_time`, `entry_time < exit_time`, אין חפיפה ואין נגיעה בקצוות מול זוגות אחרים באותו session (תוך החרגה של הזוג הנוכחי).
- תגובה: `200 { session_id }`.

#### `DELETE /api/attendance/pairs/:entryId`

- מוחק את אירוע הכניסה ואת אירוע היציאה הצמוד (אם יש) בטרנזקציה אחת.
- ה-`attendance_session` עצמו נשאר גם אם זה היה הזוג היחיד (status יהיה `absent`).
- תגובה: `204` ללא body.
- ולידציה: אי אפשר להגיע למצב של יציאה ללא כניסה — השרת מוחק את הזוג כולו תמיד.
- ולידציה בשרת: `OVERLAP_ERROR` (409) אם הזוג החדש חופף (כולל נגיעה בקצוות) עם זוג קיים. זוג פתוח קיים (ללא exit) נחשב תפוס עד `seder.end_time`.

#### קודי שגיאה

| code | status | מתי |
|---|---|---|
| `NOT_FOUND` | 404 | `entry_id` לא קיים או לא מסוג entry |
| `SEDER_NOT_FOUND` | 404 | הסדר של ה-session לא קיים יותר |
| `VALIDATION_ERROR` | 400 | `entry_time` חסר; חוץ מטווח הסדר; `entry >= exit` |
| `OVERLAP_ERROR` | 409 | חפיפה עם זוג אחר באותו session |

### דיווח אונס (`attendance_ones`)

רשומה אחת לכל צירוף (אברך, סדר, תאריך). כשהיא קיימת, ב-`GET /api/attendance` לשורה תמיד **`status: "ones"`** ומוחזר אובייקט **`ones`** (פרטי הדיווח). דיווח ידני מהמערכת נרשם עם `source_method: "manual"`; דרך טלפון — `"phone"` (כשיופעל בעתיד עם `authorized_phone_id`).

#### API

| Method | Path | Body | תגובה |
|---|---|---|---|
| `POST` | `/api/attendance/ones` | `{ avreich_id, seder_id, date, reason? }` | `201 { id }` |
| `DELETE` | `/api/attendance/ones` | `{ avreich_id, seder_id, date }` | `204` (אידמפוטנטי אם אין רשומה) |

ה-POST הוא **upsert** — דיווח חוזר על אותו צירוף מעדכן את ה-`reason` ואת `reported_by`, ו-id הרשומה נשמר (`ON DUPLICATE KEY UPDATE id = LAST_INSERT_ID(id)`).

`reason` הוא טקסט חופשי ללא הגבלת אורך (`TEXT`), אופציונלי.

**קודי שגיאה:**

| code | status | מתי |
|---|---|---|
| `VALIDATION_ERROR` | 400 | חסרים שדות חובה / האברך לא משויך לסדר |
| `SEDER_NOT_FOUND` | 404 | `seder_id` לא קיים |

#### צורת השדה `ones` בתגובת GET /api/attendance

```json
"ones": {
  "reason": "… או null",
  "source_method": "manual",
  "reported_at": "<ISO>",
  "reported_by_name": "… או null",
  "phone_label": "… או null"
}
```

`null` כשאין דיווח. `phone_label` מאוכלס רק כש-`source_method = "phone"` (FK ל-`authorized_phones.description`).

#### UI — מסך נוכחות

- **בטבלה** (עמודת פעולות נעוצה משמאל): pill טקסטואלי עם המילה "אונס".
  - לא דווח → pill עם מסגרת בלבד.
  - דווח → pill מלא בצבע sky עם אייקון `Check`, באותו צבע של תג הסטטוס `ones`.
  - לחיצה על ה-pill פותחת את `AttendanceRowDetailDrawer` (אותו panel כמו קליק על שורה).
- **`AttendanceRowDetailDrawer`**: panel מאוחד ליום — `DayTimeline` (read-only), `AttendanceSummary` (status-aware: אונס מלא / נוכח+אונס / לא נכח / metrics רגילים), `UnifiedEventList` (רשימה אחת ממוינת-לפי-זמן של זוגות-נוכחות + תקופות-אונס, מקודדת-צבע לפי סוג: emerald/sky/violet), ופוטר-כפתורים משותף ("הוסף כניסה" / "הוסף תקופת אונס"). single-editor invariant דרך `useDrawerEditor` — עורך אחד פתוח בכל רגע. ה-drawer מרונדר-מותנה (mount/unmount) ולכן סגירה מאפסת אוטומטית. **הערות:** לכל זוג הערת-כניסה (`entry_note` על `attendance_events.note` של ה-entry) ולכל אונס סיבה (`reason`) - אותה שפת-UI (`NoteField` בקלט עם גדילה-אוטומטית, `NoteDisplay` בתצוגה עם קיפול + "הצג עוד"); ניתנות לניקוי מלא. הערת-סדר (`attendance_sessions.note` / `row.note`) מוצגת read-only אם קיימת (legacy) ואינה נכתבת מה-UI.

### ניהול זוגות כניסה/יציאה — `AttendanceRowDetailDrawer`

כל ניהול הזוגות (הוספה / עריכה / מחיקה) מתבצע **בתוך drawer הפירוט** (`AttendanceRowDetailDrawer`). אין מודל ייעודי נפרד להוספה.

#### גישה למודל

| מקום | פעולה | תוצאה |
|---|---|---|
| לחיצה על שורה בטבלה | `onRowClick` | מודל נפתח במצב `view` |
| לחיצה על pill "אונס" | `onOpenDetail` → `onRowClick` | אותו מודל (`view`) |
| לחיצה על כפתור `+` בעמודת פעולות | `onAddPair` | מודל נפתח עם פורם ההוספה מורחב (`initialMode='add'`) |

#### פעולות בתוך המודל

| פעולה | כפתור | תנאי |
|---|---|---|
| הוסף כניסה חדשה | `+ הוסף כניסה` (בתחתית הרשימה) | תמיד פעיל; טולטיפ אזהרה אם יש כניסה פתוחה. שרת יחזיר `OVERLAP_ERROR` (409) אם הזוג חופף זוג קיים. |
| הוסף יציאה לכניסה פתוחה | `LogOut` icon על הזוג | רק על זוגות ללא exit |
| ערוך זוג סגור | `Pencil` icon על הזוג | רק על זוגות עם entry_id |
| מחק זוג | `Trash2` icon → אישור inline | מחיקת entry + exit בטרנזקציה |

#### State machine פנימי (`useDrawerEditor.ts`) — single-editor invariant מאוחד

מכונת-מצב יחידה ברמת ה-drawer, `active` מתויג-`kind` (`attendance`/`ones`) — מקור-אמת אחד
לזוגות **ולאונסים** גם יחד:

```
none ──(start.addPair / addOnes)──▶ adding{kind}
none ──(start.editPair(id) / editOnes(id))──▶ editing{kind, id}
none ──(start.deletePair(id) / deleteOnes(id))──▶ deleting{kind, id}
כל מצב ──(cancel / onSuccess)──▶ none
```

רק עורך אחד פתוח בכל רגע (זוג או אונס) — פתיחת עורך חדש סוגרת את הקודם ומאפסת את כל
ה-mutations. כשעורך פתוח, כל שאר הפעולות (כולל אשר/דחה/checkbox של אונס) מושבתות.
`useDrawerEditor` מרכיב שתי משפחות-מוטציה סימטריות: `usePairMutations` + `useOnesActions`.
פעולות-האונס המיידיות (אשר/דחה/"טופס נמסר") אינן פותחות עורך — שגיאתן ב-slot יחיד
`immediate: { onesId, isPending, error }` ב-`useDrawerEditor` (מיזוג מודל-השגיאה בשלב 2b).

#### קומפוננטות ניתנות לשימוש חוזר

| קומפוננטה | מיקום | שימוש |
|---|---|---|
| `InlineConfirmDelete` | `components/ui/` | אישור מחיקה inline — גנרי לכל הפרויקט |
| `FormError` | `components/ui/` | תצוגת שגיאת שדה אחיד לטפסים (`ApiError.fields[key]`) |
| `FormFooter` | `components/ui/` | שורת ביטול/שמירה אחידה (`size: 'sm' \| 'md'`) |
| `formStyles.ts` (`formInputClass`) | `components/ui/` | מחרוזת Tailwind משותפת לכל input/select בטפסים |
| `BoolIcon` | `components/ui/` | אייקון `✓ / ✗ / —` גנרי לערכי boolean (מחליף `BoolCell`/`BoolTag` שהיו inline) |
| `PairForm` | `components/attendance/detail-modal/` | פורם זמנים מאוחד (add / edit / add-exit) + הערת-כניסה (`entry_note`) |
| `PairRow` | `components/attendance/detail-modal/` | תצוגת זוג (controlled) + כפתורי פעולה + `NoteDisplay` להערת-כניסה |
| `NoteField` | `components/attendance/detail-modal/` | textarea משותף להערת-כניסה ולסיבת-אונס (`field-sizing-content`, גדילה-אוטומטית) |
| `NoteDisplay` | `components/attendance/detail-modal/` | תצוגת-הערה read-only משותפת (`line-clamp-2` + "הצג עוד/פחות") |
| `UnifiedEventList` | `components/attendance/detail-modal/` | רשימה אחת ממוינת-לפי-זמן של זוגות (`PairRow`) + תקופות-אונס (`OnesPeriodCard`), מקודדת-צבע לפי סוג; מחווטת כולה מ-`useDrawerEditor`. החליף את `PairsList` + `OnesEditSection` (נמחקו) |
| `useDrawerEditor` | `hooks/` | מכונת-מצב יחידה ל-drawer (single-editor invariant): `active` מתויג-`kind`; מרכיב `usePairMutations`+`useOnesActions`; חושף `start/cancel/reset`, עוטפי-submit, ו-`immediateUpdateOnes`. החליף את `usePairActions` (נמחק) |
| `usePairMutations` | `hooks/` | צנרת-פעולות זוג דקה (add/update/delete) + `status.{add,edit,delete}.{isPending,error}`. סימטרי ל-`useOnesActions`; חולץ מ-`usePairActions` |
| `useOnesActions` | `hooks/` | צנרת-פעולות אונס מאוחדת (create/update/delete) סימטרית ל-`usePairMutations`; חושף `status.{create,update,delete}.{isPending,error}`. החליף את `useOnesPeriodActions` (נמחק) |
| `useAttendancePage` | `hooks/` | hook אורקסטרציה לעמוד `/`: queries, mutations, modal state (`{ type: 'detail', avreichId, initialMode? }`), אינווליידיישנים |

### יציאה אוטומטית (auto-exit)

עמודת `auto_exit_offset_minutes` קיימת בטבלת `seder_policies` אך **אינה מוצגת ב-UI** (לא בהוספה, עריכה, ולא בתצוגה של עמוד הסדר).

**Job אוטומטי** (`server/jobs/auto-exit.job.js`) רץ כל דקה (`node-cron`). הוא:
1. מאתר כניסות פתוחות בסדרים שחלון הטלפון שלהם (`phone_window_after_minutes`) כבר עבר.
2. מחשב את זמן היציאה האוטומטית: `min(entry_time + AUTO_EXIT_OFFSET_MINUTES, seder_end_time)`.
3. מכניס רשומת `exit` עם `source_method = 'auto'` לכל כניסה כזו.
4. משתמש ב-`INSERT IGNORE` כדי לדלג על מקרים שחוזרים על עצמם.

הקבוע `AUTO_EXIT_OFFSET_MINUTES = 5` מוגדר בתחילת `auto-exit.job.js`.

**הצגה בטבלת הנוכחות:** שורות עם יציאה אוטומטית (`exit_source === 'auto'`) מוצגות ברקע אמבר רך + קו accent ימני (`row-auto-exit`); שורות עם אונס ממתין לאישור מנהל (`ones.periods[].status === 'pending'`) מוצגות ברקע רוז רך + קו accent ימני (`row-ones-pending`). פוקוס click-through מהשבועי = גלילה לשורה (`useAgGridScrollToRow`) + טבעת סגולה מתמשכת (`row-focused-from-nav`) שלא דורסת את צבע הטריאז' (ללא flash). מאחר ש-`getRowId` יציב, `AttendanceTable` קורא ל-`api.redrawRows()` ב-`useEffect` על `[data, focusAvreichId]` כדי שצבעי השורות יתעדכנו בהחלפת יום/סדר, אחרי `keepPreviousData` placeholder, ואחרי מוטציה (recolor). צבעי **שורות טריאז'** מוגדרים ב-`DataTable.css` (מבנה DRY עם CSS custom props) ומיושמים דרך `getRowClass` ב-`AttendanceTable`. צבעי **סטטוס** (badges בטבלה + נקודות בסרגל הסיכום) - מקור אמת יחיד ב-`attendanceStatus.ts` (`StatusTone`, `TONE_STYLES`, `STATUS_BUCKET`, `SUMMARY_BUCKET_META`; badges דרך `statusBadgeClass()`). predicates (`hasAutoExit`, `hasOnesPendingApproval`) ב-`attendanceHelpers.ts`; `getAttendanceRowClass` ב-`attendanceRowStyle.ts` בוחר class לפי שניים אלו בלבד. `needsHandling` (ספירה/סינון בסרגל - Increment 2) משתמש באותם predicates + `hasOnesMissingForm`. **סרגל סיכום יום:** `DaySummaryBar` ממומשק מעל הטבלה ב-`AttendanceView` (2.3); סיכום ו-`visibleData` דרך `useAttendanceDayView`. כפתור "דורש טיפול" מסנן את הטבלה לחריגים בלבד (2.4); הספירות בסרגל נשארות על הדאטה המלא. הסינון **מבוטל** בכל החלפת סדר/תאריך וגם בהגעת focus מ-click-through (כלל אחיד; איפוס state בזמן רנדר ב-`useAttendanceDayView`, ללא useEffect). כשלא נותרו חריגים בזמן סינון מוצג פאנל "אין שורות הדורשות טיפול - הכל מטופל" עם "הצג הכל" (2.5).

## פורמטי זמן ו-timezone (חשוב)

הסעיף הזה קיים כדי למנוע באגים חוזרים של "השעה לא נכונה ב-3 שעות".

### פורמט קנוני: `HH:MM:SS`

כל זמני שעון-קיר במערכת (events של נוכחות, `start_time`/`end_time` של סדרים) הם **`HH:MM:SS`**. השרת מקבל גם `HH:MM` ב-API ומנרמל ל-`HH:MM:SS` באמצעות `normalizeTime` ב-`server/utils/time.js`. הלקוח מציג תמיד עם שניות, גם אם הן `00`. ה-helper המקובל בלקוח הוא `formatHMS` ב-`client/src/utils/time.ts`.

המשכים (`total_seconds`, `duration_seconds`) הם מספר שניות שלם (`Math.round(diffMinutes * 60)`); ה-helper `formatDuration` בלקוח מציג אותם כ-`h:mm:ss`.

### כלל אכיפה: אין שני events באותה שנייה ב-session

`pairEvents` מצמיד אירועים לזוגות לפי הסדר שמגיע מ-DB. אם שני events נופלים על אותה שנייה בדיוק (למשל exit של זוג A ו-entry של זוג B), הסדר ב-`ORDER BY event_time` לא דטרמיניסטי וייתכן צימוד פגום. לכן ה-overlap validation בשרת אוסר נגיעה בקצוות (`<=` / `>=` בלולאה ב-`addPair`/`updatePair`), וב-DB מומלץ להוסיף `UNIQUE KEY uq_event_session_time (session_id, event_time)` כשכבת ביטחון.

זה לא חוסם שני אברכים שונים מלדווח באותה שנייה — לכל אברך session_id שונה (`uq_attendance_session_per_day`).

### מה השרת מחזיר

`server/config/database.js` מגדיר `dateStrings: ['DATETIME', 'DATE']` — כלומר `mysql2` מחזיר `DATETIME` ו-`DATE` כמחרוזות ולא כ-`Date` objects. הפרטים:

| עמודה | סוג ב-DB | פורמט שמגיע ללקוח |
|---|---|---|
| `sedarim.start_time` / `sedarim.end_time` | `TIME` | מחרוזת `"HH:MM:SS"` ללא TZ |
| `attendance_events.event_time` | `DATETIME` | מחרוזת `"YYYY-MM-DD HH:MM:SS"` — שעון קיר ישראל כפי שנשמר ב-DB |
| `attendance_sessions.session_date` | `DATE` | מחרוזת `"YYYY-MM-DD"` |
| `created_at`, `updated_at`, `reported_at` | `TIMESTAMP` | `Date` object → ISO Z ב-JSON |

**הבדל חשוב מ-`mysql2` ברירת מחדל:** ללא `dateStrings`, `DATETIME` היה מגיע כ-`Date` ולאחר `JSON.stringify` — ISO עם `Z` (UTC). כי `dateStrings` מוגדר, מקבלים מחרוזת שעון קיר ישראל ישירות, ואין המרת TZ.

### איך לפרמט נכון בלקוח

`formatHMS` ב-`client/src/utils/time.ts` מקבל שלושה פורמטים: ISO Z (לפי `TIMESTAMP`), `"YYYY-MM-DD HH:MM:SS"` (לפי `DATETIME` עם `dateStrings`), ומחרוזת זמן בלבד (`"HH:MM[:SS]"`). יש להעביר תמיד דרך `formatHMS` — לא לחתוך ידנית.

### בשרת

ב-`computeFlags` וב-overlap validation משתמשים ב-`eventTimeToSeconds` (`server/utils/time.js`) — חיתוך טקסטואלי ב-`slice(11,13)`, `slice(14,16)`, `slice(17,19)` מתוך מחרוזת ה-DATETIME. אין שימוש ב-`getHours()` על `Date`, ולכן הפונקציה לא תלויה ב-TZ של ה-process.

### הנחה תפעולית

המערכת מתוכננת למשתמשים בישראל ולשרת שרץ בישראל. אם משתמש פותח את הלקוח מאזור זמן אחר — שעות הזוגות יופיעו לפי שעון מקומי שלו. זה לא בעיה כרגע.

## שפה וכיוון

- ממשק בעברית; כיוון RTL כשהדבר נדרש לפריסה.

## עיצוב וטון

- Tailwind לפי הקומפוננטות הקיימים (`components/ui`, `layout`).
- עקביות עם `AppLayout`, `Header`, `Sidebar`.

## שגיאות API — מה ה-UI יכול לסמוך עליו

כל שגיאה מהשרת מגיעה בפורמט הבא:

```json
{
  "error": {
    "code": "SOME_CODE",
    "message": "הודעה כללית למשתמש",
    "fields": {
      "id_number": "הערך כבר קיים"
    },
    "details": {
      "source": "db"
    }
  }
}
```

מה מובטח ללקוח:

- תמיד יש `error.code` יציב ללוגיקה ב-UI.
- תמיד יש `error.message` להצגה כללית.
- `error.fields` (אם קיים) מכיל שמות שדות של הטופס ב-UI, לא שמות אינדקסים/constraints של DB.
- `error.details` מיועד לדיבוג נשלט, לא להצגת משתמש.

איך להציג במסכים:

- הצג `error.message` כהודעה כללית.
- אם יש `error.fields`, הצמד כל הודעה לשדה המתאים בטופס.

דוגמאות:

- Duplicate תעודת זהות:
  - `code: "DUPLICATE_VALUE"`
  - `fields: { "id_number": "הערך כבר קיים" }`
- שדה חובה חסר:
  - `code: "VALIDATION_ERROR"`
  - `fields: { "email": "שדה חובה" }`

להנחיות פיתוח מלאות בצד שרת (אחריות שכבות + חוזה שגיאות), ראה `/.cursor/rules/server.mdc`.

## מוסכמות שכבת Data (React Query)

- **Query Key Factories**: כל דומיין מגדיר אובייקט `<domain>Keys` ב-`<domain>.keys.ts` עם מפתחות היררכיים (`as const`). משתמשים **רק** במפתחות מהפקטורי — אף פעם לא מחרוזות ישירות.
- **`queryOptions()` Factories**: במקום hooks עוטפים (`useXxxQuery`), כל דומיין מגדיר אובייקט `<domain>Queries` ב-`<domain>.queries.ts` עם פונקציות `queryOptions()`. קומפוננטות קוראות `useQuery(domainQueries.xxx())`.
- **Mutations מאוחדים**: כל ה-mutations של דומיין נמצאים בקובץ אחד `<domain>.mutations.ts`, עם invalidation דרך key factories.
- **Barrel Exports**: כל תיקיית דומיין מייצאת דרך `index.ts`. אין לייבא ישירות מקובץ פנימי.
- **`ApiError` כברירת מחדל**: מוגדר גלובלית ב-`queryClient.ts` דרך `Register['defaultError']` — לא צריך לציין את טיפוס השגיאה בכל hook.

## תוספות (Bonuses)

### מה זה

מערכת גנרית לדיווח **תוספות** (בונוסים) לאברכים, עם תמיכה ב-4 תדירויות (יומי/שבועי/חודשי/חד-פעמי) ו-2 scopes (per_avreich / per_seder). ניהול הקטלוג נעשה דרך טאב **"סוגי בונוסים"** ב-`/management`.

בונוסים שכבר מוגדרים במערכת (לדוגמה — לא קשיחים בקוד): `mussar` (יומי, per_avreich), `phone_aside` (יומי, per_seder), `continuous_learning` (יומי, per_seder). מנהל יכול להוסיף/לערוך/למחוק כל סוג בונוס מ-UI ללא נגיעה ב-DB.

### מושגי יסוד

- **`frequency`**: `daily` / `weekly` / `monthly` / `one_time` — קובע את "התקופה" של דיווח יחיד.
- **`scope`**: `per_avreich` (פעם בתקופה לאברך, cross-seder) / `per_seder` (פעם בתקופה לאברך **בסדר ספציפי**).
- **`value_type`**: `boolean` (checkbox) / `select` (dropdown של אופציות מתוך `bonus_type_options`).
- **תקופה**: 4 עמודות int ב-DB (`period_year`/`period_month`/`period_day`/`period_week`). `0` = "לא רלוונטי לתדירות זו". `seder_id` מאוחסן ב-`per_seder` בלבד; `per_avreich` מאחסן `NULL`. UNIQUE טבעי על כל הצירוף חוסם דיווח כפול.

### כללי עסק

- **`daily` + `per_seder`** (למשל `phone_aside`): דורש **נוכחות פעילה** (session) באותו סדר באותו יום. ביטול = idempotent.
- **`daily` + `per_avreich`** (למשל `mussar`): פעם ביום לאברך, **cross-seder** — גם אם דווח בסדר אחר, מסומן בכל הסדרים שמשויכים.
- **`weekly` / `monthly` / `one_time`**: דיווח אינו דורש session; ה-uniqueness מוגדר לפי התקופה (שבוע/חודש בשנה / כל-הזמן).
- **שינוי `frequency`/`scope`/`value_type`** של סוג עם דיווחים קיימים: **חסום** (`FREQUENCY_CHANGE_BLOCKED` / `SCOPE_CHANGE_BLOCKED` / `VALUE_TYPE_CHANGE_BLOCKED`).
- **מחיקת סוג בונוס**: hard delete רק אם 0 דיווחים, אחרת `is_active=0` (soft).
- **הסרת שיוך לסדר** מסוג שיש לו דיווחים בסדר הזה: **לא נמחק**, רק `is_active=0` ב-`seder_bonus_types` (soft-deactivate). ה-UI מציג `ConfirmDialog` ותג "יש דיווחים" ליד שמות הסדרים הרלוונטיים.

### מסד נתונים

| טבלה | תפקיד |
|---|---|
| `bonus_types` | קטלוג: `code` (מפתח עסקי), `name`, `frequency`, `scope`, `value_type`, `is_active`, `display_order`, `description` |
| `bonus_type_options` | אופציות ל-`value_type='select'`: `bonus_type_id`, `value`, `label`, `display_order`, `is_active` |
| `seder_bonus_types` | שיוך בונוס↔סדר (many-to-many) עם `is_active` (לאפשר soft-deactivate) |
| `avreich_bonus_reports` | דיווחים: `avreich_id`, `bonus_type_id`, `seder_id` (nullable, `SET NULL` במחיקת סדר), `session_id` (nullable, `SET NULL` במחיקת session, רלוונטי ל-daily בלבד), `period_year/month/day/week`, `report_date`, `value VARCHAR(50) NULL` + `seder_key` generated column = `COALESCE(seder_id,0)` + UNIQUE `(avreich_id, bonus_type_id, seder_key, period_*)` |

### API — `/api/bonus-types` (קטלוג)

| Method | Path | תיאור |
|---|---|---|
| `GET` | `/api/bonus-types` | רשימה (active + inactive) + options + `sedarim_ids` |
| `POST` | `/api/bonus-types` | יצירה. Body: `{ code, name, frequency, scope, value_type, description?, display_order?, is_active?, options?, sedarim_ids? }` — transaction אטומית |
| `GET` | `/api/bonus-types/:id` | סוג בודד + options + sedarim_ids + `reports_count` + `sedarim_with_reports` |
| `PUT` | `/api/bonus-types/:id` | עדכון. חוסם שינוי frequency/scope/value_type אם יש דיווחים. תומך ב-`position: { type: 'start'\|'end'\|'after', after_id? }` לעדכון `display_order` כולל renumber של כל הקטלוג |
| `DELETE` | `/api/bonus-types/:id` | hard אם 0 דיווחים, אחרת soft. מחזיר `{id, deleted, reports_count?}` |
| `PUT` | `/api/bonus-types/:id/options` | set-replace אופציות. Body: `{ options: [...] }` |
| `PUT` | `/api/bonus-types/:id/sedarim` | set-replace שיוך לסדרים. Body: `{ seder_ids: number[] }` — סדרים עם דיווחים → soft-deactivate (`is_active=0`); ללא דיווחים → hard delete מהשיוך |

### API — `/api/bonus-reports` (דיווחים)

| Method | Path | תיאור |
|---|---|---|
| `POST` | `/api/bonus-reports` | דיווח. Body: `{ avreich_id, seder_id?, date, bonus_code, value? }`. `seder_id` חובה ל-`scope='per_seder'` ול-`frequency='daily'`. השרת מחשב `period_*` מהתאריך לפי `frequency`. Upsert (ON DUPLICATE KEY UPDATE על value). מחזיר `201 { id }` |
| `DELETE` | `/api/bonus-reports` | ביטול דיווח. Body: `{ avreich_id, bonus_code, date, seder_id? }` |

**מיפוי תאריך → תקופה (server-side):**
- `daily`: `period_year/month/day` מהתאריך, `period_week=0`.
- `weekly`: `period_year/month` מהתאריך, `period_week=Math.ceil(day/7)` (1-5), `period_day=0`.
- `monthly`: `period_year/month` מהתאריך, `period_day/week=0`.
- `one_time`: כל ארבעת ה-period_* = 0.

**קודי שגיאה ייחודיים:**

| code | status | מצב |
|---|---|---|
| `BONUS_NOT_FOUND` | 404 | `bonus_code` לא קיים |
| `BONUS_TYPE_NOT_FOUND` | 404 | get/update/delete לסוג שלא קיים |
| `VALIDATION_ERROR` | 400 | בונוס לא זמין בסדר זה, חסר session, חסר `seder_id` ל-per_seder, value לא תואם ל-value_type |
| `BONUS_ALREADY_REPORTED` | 409 | UNIQUE violation על דיווח כפול לאותה תקופה |
| `BONUS_CODE_TAKEN` | 409 | יצירת סוג עם code קיים |
| `BONUS_OPTION_DUPLICATE` | 409 | value כפול באותו סוג |
| `BONUS_SEDER_DUPLICATE` | 409 | שיוך כפול לסדר |
| `FREQUENCY_CHANGE_BLOCKED` / `SCOPE_CHANGE_BLOCKED` / `VALUE_TYPE_CHANGE_BLOCKED` | 409 | שינוי השדה עם דיווחים קיימים |

### שדה `bonuses` ב-GET /api/attendance

כל שורה כוללת:

```json
"bonuses": {
  "available": [{ "code": "mussar", "name": "מוסר", "frequency": "daily", "scope": "per_avreich", "value_type": "boolean", "display_order": 1, "options": [] }],
  "reported": [{ "bonus_code": "mussar", "value": null }]
}
```

- **`available`** — סוגי הבונוסים הפעילים המשויכים לסדר הנבחר. כיום השרת מסנן ל-`frequency='daily'` בלבד; הצגת weekly/monthly/one_time בטבלת הנוכחות מתוכננת ב-Chunk 6 של הפיצ׳ר (ראו `docs/features/bonus-types-management.md`).
- **`reported`** — דיווחים שהאברך כבר ביצע בתאריך הנבחר. `per_seder` מסונן ל-seder הנוכחי; `per_avreich` cross-seder.

### שדות בונוסים ב-GET /api/attendance/summary (שבועי/חודשי)

לטבלה השבועית/חודשית, ה-summary endpoint מחזיר נתוני בונוסים נוספים:

```json
{
  "bonuses_catalog": {
    "daily":  [{ "code": "mussar", "name": "מוסר", "frequency": "daily",  "scope": "per_avreich", "value_type": "boolean", "options": [] }],
    "weekly": [{ "code": "review", "name": "חזרה",  "frequency": "weekly", "scope": "per_seder",   "value_type": "select",  "options": [{ "value": "good", "label": "טוב" }] }],
    "monthly": [{ "code": "monthly_review", "name": "מבחן חודשי", "frequency": "monthly", "scope": "per_avreich", "value_type": "boolean", "options": [] }]
  },
  "avreichim": [
    {
      "avreich_id": 1, "first_name": "...", "last_name": "...",
      "days": [...],
      "totals": { "present": 10, "partial": 2, "absent": 5, "ones_regular": 1, "ones_partial": 1, "total": 19, "auto_exit_days": 1, "exceptions_to_handle": 2 },
      "daily_bonus_reports":  { "2026-05-17": [{ "bonus_code": "mussar", "value": null }] },
      "weekly_bonus_reports": [{ "bonus_code": "review", "value": "good" }],
      "monthly_bonus_reports": [{ "bonus_code": "monthly_review", "value": null }]
    }
  ]
}
```

- `bonuses_catalog.daily` / `bonuses_catalog.weekly` / `bonuses_catalog.monthly` — סוגי הבונוסים הפעילים המשויכים לסדר, מסוננים לפי תדירות.
- `daily_bonus_reports` — דיווחים יומיים, מקובצים לפי תאריך (`YYYY-MM-DD`). `per_avreich` cross-seder, `per_seder` מסונן לסדר הנבחר.
- `weekly_bonus_reports` — דיווחים שבועיים לטווח הנוכחי. שבוע מיוחס לכל תאריך בו לפי `report_date` של יום חמישי (anchor) — ראו "Thursday-anchor" למטה.
- `monthly_bonus_reports` — דיווחים חודשיים לטווח הנוכחי. בטאב החודשי ה-client שולח `date=from` (יום 1 של החודש המוצג) כדי לשמור על `period_year/month` של החודש הנצפה.
- `totals.auto_exit_days` — מספר ימים עם יציאה אוטומטית; בטאב החודשי התא קליקבילי ומנווט ליומי לתאריך הראשון הרלוונטי.
- `totals.exceptions_to_handle` — מספר פריטי אונס פעילים שדורשים טיפול מנהלי (`pending` או טופס פיזי חסר), בלי ספירה כפולה לאותו פריט.

### Thursday-anchor לדיווחי weekly

ה-DB מאחסן `period_year` / `period_month` / `period_week` לכל דיווח שבועי. לחישוב עקבי בין UI לבין השרת, **כל תאריך מנורמל ליום חמישי של אותו שבוע קלנדרי (א׳–ש׳)** לפני חישוב `period_*` — דרך `normalizeToWeekThursday` ב-`server/utils/time.js`. כך כל שבוע מקבל זהות יחידה (Thursday's date), ושמירה של דיווח עם תאריך כלשהו בשבוע מאתרת את אותה רשומה ב-UPSERT. בלקוח, `getReportDateForWeekly(weekDates)` ב-`client/src/utils/time.ts` מחזיר את התאריך ה-anchor (index 4 = יום חמישי) לשליחה ב-`POST /api/bonus-reports`.

### UI — ניהול קטלוג (`/management` → טאב "סוגי בונוסים")

- טבלת AG Grid: שם, קוד, תדירות, scope, value_type, סדרים, פעיל. סינון: פעילים/מושבתים/הכל.
- **AddModal**: form יחיד (RHF) — שדות בסיסיים + position picker (start/end/after X) + sedarim selector + options inline (כש-value_type='select'). submit יחיד → POST.
- **EditModal**: Accordion עם 2 sections —
  - **פרטים בסיסיים**: כל השדות + options inline (אם select) + כפתור שמירה מאוחד שמטפל ב-`updateMutation` ו-`replaceOptionsMutation`.
  - **שיוך לסדרים**: רשימה עם תג "יש דיווחים" + `ConfirmDialog` של soft-deactivate.
  - `ConfirmDialog` של "שינויים לא שמורים" בסגירה אם `isDirty`.
- **מחיקה**: `ConfirmDialog` עם הודעה שונה לפי `reports_count` (hard vs soft).

### UI — מסך נוכחות (`/`)

טבלת הנוכחות מציגה עמודות דינמיות לפי `bonuses.available`:

- **יש session, לא דווח** → checkbox/dropdown פעיל.
- **יש session, דווח** → מסומן/בעל ערך, ניתן לבטל/לשנות.
- **אין session, לא דווח** → disabled (אין נוכחות).
- **אין session, דווח** (relevant ל-`per_avreich`) → מסומן + disabled + tooltip "דווח בסדר אחר".

לחיצה מפעילה mutation (`useReportBonusMutation` / `useRemoveBonusMutation`) שמרעננת את `attendanceKeys.all`.

### הוספת בונוס חדש

דרך ה-UI בלבד (לא SQL): טאב **"סוגי בונוסים"** ב-`/management` → **"הוסף סוג בונוס"** → מילוי פרטים + שיוך לסדרים → "צור". העמודה תופיע אוטומטית בטבלת הנוכחות לסדרים שאליהם שויך הבונוס (כל עוד ה-frequency הוא `daily` — תדירויות אחרות יוצגו אחרי Chunk 6).



<!-- דוגמאות — מחק או החלף:

- דף X: שדות ..., כפתור ..., אימות ...
- דוחות: ...
- הרשאות: ...
-->

## טלפונים מורשים — ניהול וזמניים

### ארכיטקטורה (שתי טבלאות)

| טבלה | תפקיד |
|------|--------|
| `authorized_phones` | זהות הטלפון - שורה אחת לכל מספר. `phone` UNIQUE. מחיקה מותרת רק בלי שימוש בנוכחות |
| `phone_authorization_grants` | חלונות הרשאה — כמה שרוצים לאותו טלפון. `valid_from`, `expires_at` (NULL = קבוע) |

**כלל "מורשה בפועל" ברגע T:** `valid_from <= T AND (expires_at IS NULL OR expires_at > T)`

### API

| Method | Path | תיאור |
|--------|------|--------|
| `GET` | `/api/authorized-phones` | רשימה עם grant אפקטיבי (`effective_grant_*`), כולל שם יוצר |
| `POST` | `/api/authorized-phones` | יצירת טלפון. Body: `{ phone, description? }`. מחזיר `PHONE_ALREADY_EXISTS` (409) עם `details.phone_id` אם קיים כבר |
| `PUT` | `/api/authorized-phones/:id` | Body: `{ phone?, description? }`. `description` תמיד מותר; שינוי `phone` חסום עם שימוש (`PHONE_HAS_USAGE` 409) |
| `DELETE` | `/api/authorized-phones/:id` | מחיקה מלאה רק בלי שימוש בנוכחות. CASCADE grants. `PHONE_HAS_USAGE` 409 |
| `GET` | `/api/authorized-phones/:id/usage` | `{ has_usage }` - ל-DetailModal |
| `GET` | `/api/authorized-phones/:id/grants` | היסטוריית כל חלונות ההרשאה |
| `POST` | `/api/authorized-phones/:id/grants` | פתיחת חלון חדש. Body: `{ expires_at?, valid_from? }` - T-form. `OPEN_GRANT_EXISTS` 409 |
| `PUT` | `/api/authorized-phones/:id/grants/:grantId` | Body: `{ valid_from?, expires_at? }` - T-form; grant עתידי: שני השדות; grant פעיל: רק `expires_at`; ב-`updateGrant` מותר `expires_at == valid_from` ל-"נתק כעת" |
| `DELETE` | `/api/authorized-phones/:id/grants/:grantId` | hard delete - רק grant עתידי (`GRANT_NOT_FUTURE` 409) |

### UX — מסך `/management`

#### הוספת מספר — `AuthorizedPhoneAddModal`

כפתור יחיד "הוסף מספר" פותח מודל עם שני טאבים:

- **קבוע** — grant ללא תאריך פקיעה (התחלה מיידית).
- **זמני** — בחירת פקיעה: "משך זמן" (presets 10/20/30/שעה + מותאם) או "עד תאריך ושעה". אפשרות **"מאוחר יותר"** לתזמון `valid_from`. מוצגת תצוגת "יפוג ב-HH:MM" / "יופעל מ-HH:MM" - **מתעדכנת במעבר הדקה** כשהבסיס הוא "עכשיו" (משך זמן).

שדה הטלפון הוא Creatable SearchableSelect: מציג מספרים קיימים עם סטטוס, מאפשר הקלדת מספר חדש. בחירת מספר חדש מסתיר את ה-select ומציג "מספר חדש: X" עם אפשרות שינוי. אם המספר כבר קיים (שגיאת `PHONE_ALREADY_EXISTS`) — grant נפתח על הזהות הקיימת אוטומטית. לשמירת שטח, ה-SearchableSelect עטוף ב-`min-h-[200px]` כדי למנוע קפיצות גובה.

#### פרטי מספר — `AuthorizedPhoneDetailModal`

נפתח בלחיצה על שורה בגריד:

- **כותרת**: מספר הטלפון + סטטוס כנקודה צבעונית + טקסט.
- **תיאור** inline: טקסט עם אייקון עיפרון. לחיצה - input + שמור/ביטול (קורא ל-`PUT /api/authorized-phones/:id`).
- **ניהול מספר** (Slice 5): טעינת `GET /:id/usage` בפתיחה. אם יש שימוש - banner נעילה (בלי מספרים); רק תיאור ניתן לעריכה. אם אין - "ערוך מספר" (RHF + checkbox confirm) ו-"מחק מספר" (confirm inline). בלוק בתחתית המודל (אחרי היסטוריה). שגיאות inline; כשל בדיקת usage מסתיר ערוך/מחק.
- **פעולות לפי מצב**:
  - **פעיל** (קבוע/זמני): "נתק כעת" (confirm inline) + "שנה שעת סיום" (זמני) / "הגדר שעת סיום" (קבוע).
  - **פאנל "שינוי שעת סיום"**: טאבים "משך זמן" / "עד תאריך ושעה"; preview "סיום נוכחי / סיום חדש" (במשך זמן - "סיום חדש" זז עם מעבר הדקה); קיצור מותר (הערה כתומה); סיום בעבר חסום (להשתמש ב-"נתק כעת").
  - **עתידי** (Slice 4): באנר "יופעל מ-..." + "בטל הרשאה מתוזמנת" + "שנה תזמון". **אין** "נתק"/"שנה שעת סיום".
  - **לא פעיל**: "הוסף הרשאה חדשה" (פותח AddModal עם preselect).
- **היסטוריית הרשאות**: רשימה גלילה `max-h-52`, ממוינת לקסיקוגרפית (חדש→ישן), כל שורה: תאריכי `valid_from עד expires_at` + "נוסף ע״י" + סטטוס כנקודה.

#### עמודת סטטוס בגריד

נקודה קטנה (7px) בצבע המתאים + טקסט:
- ירוק: `פעיל קבוע`
- כתום: `יפוג ב-DD/MM HH:MM`
- כחול: `יופעל מ-DD/MM HH:MM` (grant עתידי - תחת טאב "פעילים")
- אפור: `פג תוקף`

הסטטוס **חי בלקוח** (`useIsraelNowTick`): מתהפך במעבר הדקה (future→active, ending→ended) בלי refetch. חזרה ללשונית אחרי שהייתה ברקע מרעננת מיד (`visibilitychange`).

#### טאבי סינון

שלושה כפתורים נפרדים בסגנון SederSelector (border, `px-3 py-1.5 text-sm`): **פעילים / פגי תוקף / הכל**, כל אחד עם ספירה.

### קודי שגיאה ייחודיים

| code | status | מצב |
|------|--------|-----|
| `PHONE_ALREADY_EXISTS` | 409 | מספר קיים; `details.phone_id` מוחזר לפתיחת grant |
| `OPEN_GRANT_EXISTS` | 409 | כבר יש חלון הרשאה שלא הסתיים (פעיל או מתוזמן) |
| `GRANT_NOT_FUTURE` | 409 | ניסיון לבטל/לשנות `valid_from` על grant שכבר החל |
| `GRANT_NOT_FOUND` | 404 | `grantId` לא קיים |
| `AUTH_PHONE_NOT_FOUND` | 404 | `phoneId` לא קיים |

### Timezone — DATETIME של grants

`expires_at` ו-`valid_from` נשמרים כ-DATETIME בשעון ישראל (via `toIsraelDatetime` / `normalizeWallClockInput` ב-`server/utils/time.js`). השרת לא משתמש ב-`NOW()` ב-SQL של grants - `nowIsrael` כפרמטר `?`. העמודה בגריד וההיסטוריה משתמשים בחיתוך טקסטואלי / השוואת מחרוזות - לא `new Date(serverString)`.

---

## תזכורות — חוזה נתונים למערכת הטלפונית

המערכת **לא בונה מנוע-ירי פרואקטיבי** (שמחייג לאברך ביוזמתו) - רק מספקת את שכבת הקונפיגורציה. הסעיף הזה מתעד את החוזה.

> **מיושם בטלפון (5.7.2026):** נתיב ה-IVR ([phone/phone_modules/presence.js](phone/phone_modules/presence.js)) כבר קורא את `reminder_streams`+`reminder_schedule` בזמן דיווח-יציאה, כדי להחליט אילו בונוסים שבועיים/חודשיים לשאול - בדיוק לפי לוגיקת החלון של סעיף "האם לתזכר עכשיו?" למטה (`enabled=1` + לוח אפקטיבי + `reminder_day <=` היום), ואז בדיקת-חובת-דיווח לפי `period_target`. מה שעדיין לא נבנה הוא מנוע-ירי פרואקטיבי; ה-IVR שואל רק כשהאברך מתקשר ומדווח יציאה.

> **תיקון קידוד בונוס שבועי + מיגרציה (6.7.2026):** קידוד תקופת בונוס **שבועי** בטלפון חייב להיות **זהה לשרת** - עוגן ליום חמישי: `period_month = חודש-החמישי`, `period_week = CEIL(יום-החמישי / 7)` (1..5), `period_day = 0` (ראה `computeWeeklyPeriod` ב-`presence.js` ו-`server/utils/time.js` → `normalizeToWeekThursday`). לפני-כן הטלפון שמר שבועי כ-`period_month=0` + `period_week=שבוע-בשנה` והדיווחים היו בלתי-נראים בדשבורד. בוצעה מיגרציה חד-פעמית שהמירה 39 שורות היסטוריות (`bonus_type_id=12`), כולל פתירת התנגשות בודדת (אברך 128, שבוע 25/6) - 0 שורות שבורות נותרו. **אומת בבדיקות טלפניות חיות (7.7.2026):** דיווח שבועי חדש דרך IVR נכתב בקידוד השרת ומופיע בדשבורד, חיוג חוזר אינו יוצר כפילות, ובונוס ללא זרם-תזכורת אינו נשאל.

### זיהוי

- **טלפון מורשה**: grant פעיל ב-`phone_authorization_grants` לפי `valid_from <= T AND (expires_at IS NULL OR expires_at > T)` (exclusive ב-`expires_at`) עם JOIN ל-`authorized_phones`. בקוד: `nowIsrael` כפרמטר - לא `NOW()` ב-SQL. זהו רק "מי מורשה לחייג מהמספר הזה" - לא זהות האברך.
- **זיהוי האברך**: כל אברך מזדהה ב-`personal_code` (UNIQUE ב-`avreichim`). אותו טלפון יכול לשמש מספר אברכים שונים — לכן מספר הטלפון אינו מספיק. רלוונטיים רק אברכים **פעילים היום** — לפי `avreich_active_periods` (לא `avreichim.is_active`, שטרם הוסרה מה-DB).

### זרמי תזכורת (`reminder_streams`)

שורה אחת לכל אונס/בונוס שבועי/בונוס חודשי. השדות:

| שדה | משמעות |
|---|---|
| `stream_kind` | `'ones'` (יחיד במערכת) / `'bonus'` |
| `bonus_type_id` | NULL ל-ones; FK ל-`bonus_types` ל-bonus |
| `enabled` | מתג ON/OFF פר-זרם. ברירת מחדל ON |

> **שינוי refactor 6.x (26.5.2026):** העמודה `period_target` הוסרה מהזרם ועברה ל-`reminder_schedule` — כל שורת לוח היא "כלל מלא" עם `period_target` משלה. זה מאפשר היסטוריה כמו "עד יוני 2026 תזכרנו על החודש הנוכחי, מ-יולי 2026 על הקודם".

### לוח התזכורת (`reminder_schedule`)

היסטוריית הגדרות פר-זרם. UNIQUE על `(stream_id, effective_from)` — שורה אחת לכל תקופת תוקף. השדות העיקריים:

| שדה | משמעות |
|---|---|
| `effective_from` | `DATE` — מתי הכלל הזה נכנס לתוקף. `monthly`/`ones` תמיד `YYYY-MM-01`. `weekly` תמיד ראשון של אותו שבוע (snap בשרת). |
| `reminder_day` | **פולימורפי** — ראה למטה |
| `period_target` | `'current'` / `'previous'` — על איזו תקופה מתזכרים. ניתן לעריכה ב-`PUT .../schedule/:id` |
| `note` | טקסט חופשי עד 250 תווים |

**`reminder_day` פולימורפי:**

- `bonus_types.frequency = 'monthly'` או `stream_kind='ones'` (ones תמיד "כמו חודשי") → יום-בחודש `1-31`.
- `bonus_types.frequency = 'weekly'` → יום-בשבוע `0-6` (קונבנציית JS: ראשון=0, שבת=6).

**סמנטיקה — `reminder_day` הוא נקודת התחלת חלון, לא יום-בודד:** המערכת הטלפונית לא מחייגת ביוזמתה — האברך מתקשר (IVR) ונדרשת תזכורת. השאלה "האם לתזכר היום?" נענית ע"י `reminder_day <= today` (לא `=`), בתוך החודש/שבוע הרלוונטי.

ה-schedule הוא **history של ההגדרה לאורך זמן**, לא של הירי. דוגמאות:

- ל-bonus חודשי:
  - שורה `(2026-06-01, 25, current)` = "מ-1.6.2026 נתזכר על החודש הנוכחי החל מ-25 לחודש"
  - שורה `(2026-08-01, 20, previous)` = "מ-1.8.2026 נתזכר על החודש הקודם החל מ-20 לחודש"
- ל-bonus שבועי:
  - שורה `(2026-05-31, 4, current)` = "מהשבוע שמתחיל ב-31.5.2026 (ראשון), מתזכרים על השבוע הנוכחי החל מיום חמישי"
  - שורה `(2026-08-02, 3, current)` = "מהשבוע שמתחיל ב-2.8.2026, מתזכרים מיום רביעי"

ה-stream פועל **כל שבוע/חודש**, אבל ה-`reminder_day`, ה-`period_target` וההגדרה כולה ניתנים לשינוי בגרעיניות של תקופת תוקף.

### השורה האפקטיבית (`effective_schedule`)

לכל זרם בכל רגע נתון יש לכל היותר שורת-לוח אחת "אפקטיבית" — ההגדרה התקפה לתאריך הנוכחי. הלוגיקה (`server/services/reminder.service.js` → `loadEffectiveSchedule` → `findEffectiveScheduleByStream`):

```
SELECT * FROM reminder_schedule
 WHERE stream_id = ?
   AND effective_from <= todayInIsrael()
 ORDER BY effective_from DESC
 LIMIT 1
```

`period_target` של השורה הזו הוא חלק מההחזרה (לא מחושב בנפרד). כך גם UI וגם המערכת הטלפונית מקבלים "כלל מלא" — יום + תקופה + הערה.

**אם החזרה היא `null`** (אין כלל שורות־לוח עד לתאריך הנוכחי) → **אסור לתזכר**, גם אם `enabled=1`. ה-API מחזיר `effective_schedule: null` וה-UI מציג fallback "אין הגדרת לוח לחודש הנוכחי" + CTA "הוסף הגדרה".

### האם לתזכר עכשיו? (דוגמת SQL לחיוג טלפוני)

המערכת הטלפונית (כשתיבנה) צריכה לפעמים בודדות ביום לקבל את רשימת הזרמים שצריך לתזכר עליהם **היום**.

> **חשוב:** המודל הוא **חלון תזכורת** — `reminder_day <= today-in-period`. כך אם המנהל הגדיר "להתחיל לתזכר מ-25 לחודש", התזכורת **תופיע בשיחות** מ-25, 26, 27... עד שיש דיווח או עד שהחודש נגמר.

```sql
SELECT st.id AS stream_id, st.stream_kind, st.bonus_type_id,
       rs.period_target, rs.reminder_day, rs.effective_from,
       bt.code AS bonus_code, bt.frequency
FROM reminder_streams st
LEFT JOIN bonus_types bt ON bt.id = st.bonus_type_id
JOIN reminder_schedule rs ON rs.stream_id = st.id
  AND rs.effective_from <= CURDATE()
WHERE st.enabled = 1
  AND (st.stream_kind = 'ones' OR bt.is_active = 1)
  AND rs.id = (
    -- השורה האפקטיבית: האחרונה effective_from <= today באותו stream
    SELECT id FROM reminder_schedule
    WHERE stream_id = st.id
      AND effective_from <= CURDATE()
    ORDER BY effective_from DESC LIMIT 1
  )
  -- חלון פתוח: היום הוא >= reminder_day של אותו חודש/שבוע
  AND rs.reminder_day <= CASE
    WHEN bt.frequency = 'weekly' THEN DAYOFWEEK(CURDATE()) - 1  -- MySQL DAYOFWEEK: ראשון=1; JS: ראשון=0
    ELSE DAY(CURDATE())
  END;
```

### על מה לתזכר (cross-reference)

לאחר שיודעים שיש זרם לתזכר עליו, צריך לבדוק לכל אברך אם הוא חייב בדיווח:

- **`stream_kind='ones'`**: לבדוק `attendance_ones` של האברך לטווח התאריכים שמגדיר `period_target` — תקופות פתוחות שדורשות טיפול (הגדרה מדויקת תיקבע בעת בניית המערכת הטלפונית; כרגע השדה הרלוונטי הוא `form_submitted`).
- **`stream_kind='bonus'`**: לחפש ב-`avreich_bonus_reports` רשומה לאותו `bonus_type_id`, `avreich_id` והתקופה (`period_year`/`period_month`/`period_week` לפי frequency). היעדר רשומה = אברך לא דיווח → צריך לתזכר.

### מה לא רלוונטי לחוזה הזה

- שעת ירי, חלון תזכורת, retry — באחריות המערכת הטלפונית.
- ניהול session/state של השיחה — באחריות המערכת הטלפונית.
- consolidation של מספר תזכורות לאותו אברך לשיחה אחת — באחריות המערכת הטלפונית.

---

## הערות מהשיחות איתי (הדבק כאן תמציות)

<!-- כל פעם שסיכמת משהו חשוב בצ'אט, שמור שורה או פסקה כאן. -->

- **עריכת אברך (אפריל 2026):** עריכת כל שדות האברך (כולל קוד אישי ות"ז) דרך מודאל — נפתח גם מכפתור "עריכה" בעמוד פרטי אברך (`/avreichim/:id`) וגם מפעולת העריכה בטבלת האברכים (`/avreichim`). endpoint: `PUT /api/avreichim/:id`.
- **דיווח אונס (מאי 2026):** טבלת `attendance_ones` (אברך+סדר+תאריך, UNIQUE), endpoints `POST /api/attendance/ones` ו-`DELETE /api/attendance/ones`. סטטוס `ones` ב-GET דורס `present`/`partial`/`absent` כשיש רשומה. UI: pill "אונס" בטבלה (מסגרת/sky-100), `OnesModal` עם `reason` עד 250 תווים, ובלוק "דיווח אונס" ב-`AttendanceRowDetailModal` (מקור / מועד / מי דיווח / טלפון / סיבה).
- **ניהול זוגות — ריפקטור (מאי 2026):** הסרת `AttendancePairModal` המיועד. כל ניהול הזוגות (הוספה, עריכה, הוספת יציאה לכניסה פתוחה, מחיקה) עבר לתוך `AttendanceRowDetailModal`. הארכיטקטורה: `usePairActions` hook עם `ActiveAction` state machine + 3 mutations, `PairForm` מאוחד, `PairRow` לתצוגה, ו-`InlineConfirmDelete` גנרי ב-`ui/`. לחיצה על `+` בטבלה פותחת את מודל הפירוט עם `initialMode='add'`. endpoint מחיקה `DELETE /api/attendance/pairs/:entryId` כבר היה קיים בשרת.
- **טלפונים מורשים זמניים (מאי 2026):** מעבר ממודל טבלה אחת ל-`authorized_phones` + `phone_authorization_grants`. מחיקת מספר מותרת רק בלי שימוש בנוכחות (יוני 2026). Datetimes נשמרים בשעון ישראל (`toIsraelDatetime`).
- **UX redesign טלפונים מורשים (מאי 2026):** מודל הוספה מאוחד (`AuthorizedPhoneAddModal`) עם טאבים קבוע/זמני + Creatable SearchableSelect. מודל פרטים (`AuthorizedPhoneDetailModal`) עם עריכת תיאור inline, ניתוק עם אישור, שינוי שעת סיום (duration+datetime), היסטוריה גלילה. עמודת סטטוס: נקודה צבעונית + טקסט. טאבי סינון בסגנון SederSelector. liveDetailPhone מ-React Query cache למניעת stale state.
- **ריפקטורינג Client — טלפונים מורשים (מאי 2026):** הפרדת לוגיקה מ-UI: `utils/grantUtils.ts` מרכז את כל פונקציות הסטטוס/badge/תאריך + `DURATION_PRESETS`; `components/authorized-phones/StatusBadge.tsx` קומפוננטה משותפת עם adapter ל-ag-grid (`PhoneStatusCellRenderer`); `constants/authorizedPhonesColumns.ts` (הפך ל-`.ts` ללא JSX); `AuthorizedPhonesList.tsx` נמחק ומוזג ל-`AuthorizedPhones.tsx`; `AddPhonePayload` הועבר ל-`types/authorizedPhone.type.ts`; כל הטפסים ב-`DetailModal` ו-`AddModal` על react-hook-form; `useMemo`/`useCallback` בכל מקום נדרש.
- **הרחבת טלפונים מורשים (יוני 2026):** Slices 0-6 - תזמון `valid_from`, `effective_grant_*`, סטטוס חי (tick מיושר-דקה + visibility refresh), חלון אחד (`OPEN_GRANT_EXISTS`), ביטול/עריכת grant מתוזמן, ניהול מספר (usage/מחיקה), תיקוני באגים (ניתוק באותה דקה, race מחיקה, UX פאנלים, preview משך זמן). מסמך מלא: `docs/features/authorized-phones-grants-enhancement.md`.
- **נוכחות — שיפורי UX (מאי 2026):** הדף בוחר אוטומטית את הסדר הפעיל הראשון ברשימה עם טעינת הנתונים (ללא `useEffect` — `effectiveSeder` נגזר ישירות בזמן ה-render מ-`selectedSederId ?? first active seder`). נוסף כפתור "היום" ליד ה-date picker (מושבת כשכבר על היום). נוסף מצב שגיאה כשטעינת הסדרים נכשלת. `attendanceQuery` משתמש ב-`placeholderData: keepPreviousData` למעבר חלק בין סדרים/תאריכים. `attendanceKeys.list` ו-`attendanceQueries.list` מקבלים `number | null` (לא 0). **(תוקן ב-7.7.2026, ראו להלן)** מעבר בין תאריך/סדר/תקופה הציג לרגע את הנתונים הישנים תחת ההקשר החדש בלי אינדיקציית טעינה, כי `keepPreviousData` משאיר `isLoading=false` בזמן המעבר.
- **נוכחות — תיקון "נתונים ישנים" במעבר + `LoadingOverlay` (7.7.2026):** נוסף `client/src/components/ui/LoadingOverlay.tsx` — רכיב-עזר גנרי (`{ active, children }`) שמעמעם תוכן, חוסם אינטראקציה (`pointer-events-none`, כדי שלא תתבצע פעולה על הקשר הלא-נכון) ומציג spinner, בעיכוב-הופעה ~200ms כדי לא להבהב ברשת מהירה. מופעל לפי `query.isPlaceholderData` (לא `isFetching` — כדי לא לחסום רענון-רקע רגיל של אותו מפתח, למשל אחרי דיווח בונוס) בשלושת ה-views (`AttendanceView`/`AttendanceWeeklyView`/`AttendanceMonthlyView`), **כולל ענף ה-empty-state** (לא `return` מוקדם לפניו) — כדי שגם מעבר מסדר/תאריך/תקופה ריקים לכאלה עם נתונים (ולהפך) יעומעם כראוי במקום להציג "אין אברכים משויכים" הישן תחת ההקשר החדש. הדפוס תועד כ-convention כללי ב-`.cursor/rules/project-overview.mdc` (סעיף "Client loading states") ו-`.cursor/rules/client.mdc`, כדי שיוצע מחדש בכל query עתידי עם `keepPreviousData`.
- **בונוסים — תדירויות מגוונות + CRUD מלא (מאי 2026):** הרחבת מערכת הבונוסים מ-"מוסר היחיד `once_per_day`" ל-קטלוג גמיש עם `frequency` (daily/weekly/monthly/one_time) ו-`scope` (per_avreich / per_seder). מיגרציית DB: הוספת 4 עמודות `period_*`, `seder_id`, `seder_key` generated column, UNIQUE טבעי על הצירוף; שינוי `session_id` ל-`SET NULL`. server-side: CRUD מלא ל-`/api/bonus-types`, חישוב period מהתאריך לפי frequency, חסימת שינוי frequency/scope/value_type כשיש דיווחים, soft-deactivate לשיוך לסדר עם דיווחים. client-side: טאב "סוגי בונוסים" ב-`/management` עם AddModal (single submit) + EditModal (Accordion: basics+options-inline עם שמירה מאוחדת, sedarim עם soft-deactivate confirm). חולצו 8 reusables: `Accordion`/`AccordionItem`, `ConfirmDialog`, `SectionHeader`, `FilterPills`, `ErrorPanel`, `BonusTypeBasicFields` (עם `slotBeforeDescription` prop), `BonusTypeOptionsEditor`, `BonusTypeSedarimField`. תיעוד: `docs/features/bonus-types-management.md`. ה-`BonusTestPanel` (דיווח מינימלי לבדיקת המעגל) והצגת בונוסים שבועי/חודשי בטבלת הנוכחות — Chunks 5+6, ראו תכנית.
- **יציאה אוטומטית + הדגשת שורות (מאי 2026):** הוסתר `auto_exit_offset_minutes` מכל ממשקי הסדר (הוספה/עריכה/תצוגה). נוצר `server/jobs/auto-exit.job.js` (cron כל דקה) שמוצא כניסות פתוחות בסדרים שחלון הטלפון עבר, ומכניס יציאה עם `source_method='auto'` ב-`min(entry+5min, seder_end_time)`. טבלת הנוכחות מדגישה שורות: אמבר ליציאה אוטומטית, אדום בהיר לאונס ממתין לאישור — דרך `getRowClass` + CSS classes ב-`DataTable.css` (פתרון שמנצח את בעיית ה-hover עם `!important`). הלוגיקה ב-`client/src/utils/attendanceRowStyle.ts`.
- **נוכחות — ריפקטור ארכיטקטוני (מאי 2026):** מבנה התיקיות תחת `components/attendance/` חולק ל-`table/`, `detail-modal/` (כולל `OnesPeriodCard`/`OnesPeriodForm` מאז Increment 6), `ones-modal/` (הוסר ב-Increment 6); כל ה-hooks (`usePairActions`, `useOnesPeriodActions`, `useAttendancePage`) הועברו ל-`src/hooks/` (אין יותר colocation תחת `components/`). נוצרו atoms משותפים ב-`components/ui/`: `BoolIcon`, `FormError`, `FormFooter`, `formStyles` (משמשים גם ב-`PairForm` וגם ב-`OnesPeriodForm`). הוצאו constants ל-`src/constants/attendanceStatus.ts`, `onesType.ts`, `onesStatus.ts` ו-factory עמודות `attendanceColumns.tsx`. helpers טהורים ב-`src/utils/attendanceHelpers.ts` (`formatOnesTimeRange`, `computeExistingOnesType`). `AttendancePage.tsx` הפך thin (74 שורות, רק אורקסטרציה דרך `useAttendancePage`). מצב המודלים מאוחד ל-discriminated union (`{ type: 'detail' \| 'ones', row, mode? }`). ניתוק bonus↔attendance: `useInvalidateAttendance` חשוף מ-`react-query/attendance/index.ts` ונצרך ב-`bonus.mutations.ts` במקום ייבוא ישיר של `attendanceKeys`.
- **נוכחות — תצוגות שבועי וחודשי (מאי 2026):** הדף הראשי (`/`) מקבל 3 טאבים — יומי / שבועי / חודשי — עם בקרי תקופה דינמיים בקצה השמאלי של ה-tab bar (date picker ל-יומי, `PeriodNavigator` עם `todayLabel` "השבוע"/"החודש" ל-שבועי/חודשי). שבועי: מטריצת אברך×יום (א׳–ש׳) עם `StatusCell` (badge קטן בצבעי `STATUS_CONFIG`); חודשי: טבלת סיכום עם סה״כ נוכח/חלקי/חסר/אונס ר׳/אונס ח׳/סה״כ ימים. סימני pending אונס (אייקון Clock) ויציאה אוטומטית (אייקון Zap) בעיגולים לבנים בפינות ה-StatusCell. שרת: `GET /api/attendance/summary?seder_id=&from=&to=` (עד 31 יום; שימוש חוזר ב-`pairEvents` ו-`computeFlags`; שאילתות `findSessionsInRange` ו-`findOnesInRange`). קליינט: `useAttendanceWeekly` / `useAttendanceMonthly` hooks עם ניווט קודם/הבא/היום (כל החישובים ב-UTC + `_toISOIsrael` כדי להישאר עקבי עם `time.ts`). DataTable זכה ל-prop `fillParent` (domLayout="normal" + `data-table-fill h-full`) שמאפשר גלילה פנימית בשני הצירים בלי לגלול את העמוד; AppLayout עודכן ל-flex column עם `min-h-0 flex-1` שמאפשר ל-page למלא את שאר הגובה (backward-compatible לדפים האחרים). כל הטבלאות (יומי/שבועי/חודשי) משתמשות ב-`fillParent` והדף לא נגלל כעמוד שלם.
- **נוכחות שבועית — בונוסים + click-through (מאי 2026):** טבלת השבועי מציגה כעת גם בונוסים: שורת סטטוס לכל אברך עם `ChevronToggle` להרחבה → שורות-בנות (אחת לכל בונוס יומי) שמציגות את הערך לכל יום (`BonusValueDisplay`: V ירוק / — אפור ל-boolean, chip צבעוני ל-select). עמודות שבועיות בקצה הטבלה עם `BonusInputCell` (checkbox/select) לדיווח inline — שולח את התאריך לפי anchor יום חמישי. קליק על תא יום (לא על תוכן פנימי, בזכות `pointer-events-none`) מנווט לטאב היומי עם פוקוס מתמשך על האברך (גלילה + טבעת סגולה) שנעלם רק על פעולה משמעותית (החלפת תאריך/טאב/סדר/קליק על שורה). שרת: הרחבת `GET /api/attendance/summary` עם `bonuses_catalog` (daily+weekly), `daily_bonus_reports` (גרופ לפי תאריך), `weekly_bonus_reports`; `normalizeToWeekThursday` ב-`server/utils/time.js` לעיגון weekly periods לחמישי-עוגן. reusables חדשים: `TableSkeleton` (גנרי לטבלאות), `ChevronToggle`, `BonusValueDisplay`, `BonusInputCell`, `useCollapsibleRows` (useReducer), `useAgGridScrollToRow` (scroll-to-row; החליף `useAgGridFlashFocus` ביוני 2026). DataTable זכה ל-`gridRef`, `onGridReady`, `getRowId`, `animateRows`. תיעוד מלא: `docs/features/weekly-attendance-bonuses.md`.
- **נוכחות יומית — Increment 2: סרגל טריאז' (יוני 2026):** `DaySummaryBar` מעל הטבלה עם ספירות נוכח/אונס/חסר/"דורש טיפול" (`StatChip` + `attendanceStatus.ts`). כפתור "דורש טיפול" מסנן לחריגים; הסינון **מבוטל** בהחלפת סדר/תאריך או click-through. פאנל 0-תוצאות "הכל מטופל" + "הצג הכל". `useAttendanceDayView` = מקור אמת לסיכום/סינון. stale row-class: `redrawRows()` על `[data, focusAvreichId]`. click-through: scroll + טבעת (ללא flash). תיעוד: `docs/features/attendance-daily-redesign.md`.
- **נוכחות חודשית — סיכום מורחב (מאי 2026):** טאב "חודשי" מציג סיכום נוכחות מורחב לכל אברך: נוכח/חלקי/חסר/אונס/סה״כ, `auto_exit_days` (badge אמבר, ללא ניווט כרגע), `אונסים לטיפול` (badges inline: אדום ל-"ממתין לאישור", כתום ל-"טופס חסר"; ללא חפיפה — pending+form=ממתין, pending+no_form=טופס), סיכומי בונוסים daily/weekly read-only (chips ב-flex-col עם value כ-key), ועמודות monthly עם `BonusInputCell` (pinned left) לדיווח inline. דיווח חודשי שולח `date=from` (יום 1 של החודש המוצג). `one_time` לא מוצג ב-MVP. תיעוד מלא: `docs/features/monthly-attendance-summary.md`.
- **נוכחות יומית — Increment 1 (יוני 2026):** איחוד panel: pill "אונס" + קליק שורה → `AttendanceRowDetailDrawer` (מ-Increment 6; היה `AttendanceRowDetailModal`). `OnesEditSection` מחליף `OnesPeriodsList` read-only. `AttendanceSummary` status-aware + `computeOnesDurationSeconds`. `closeModal` מאפס מוטציות אונס. תיעוד: `docs/features/attendance-daily-redesign.md`.
- **נוכחות יומית — Increments 4-5: timeline + ברירות-מחדל + client_mirror (יוני 2026):** `DayTimeline` (נתיב יחיד מקוטע, read-only) בראש ה-panel; מעבר ל-`Drawer` 600px משמאל (Drawer-first). ברירות-מחדל חכמות בטפסים (גרנולריות-שנייה, tint "מוצע" שנמחק בעריכה). **שיקוף-חפיפה `client_mirror`** לזוג ולאונס (הודעה inline + שמירה מושבתת; השרת = רשת-ביטחון, לעולם לא קפדן ממנו). **פישוט טופס האונס:** `ones_type` נגזר מהטווח (`deriveOnesType`), ה-`OnesTypeToggle` הוסר. **איחוד צנרת האונס** ל-`useOnesActions` (החליף את `useOnesPeriodActions`). לוגיקה טהורה ב-`dayReportSlots.ts` + `timelineSegments.ts`. **נדחה למסמך-עיצוב-מחדש עתידי:** עורך-יחיד פעיל ב-drawer, scroll-to-ones מ-pill, יציבות-layout. תיעוד: `docs/features/attendance-daily-redesign.md`.
- **נוכחות יומית — Increment 6: ניקוי + refactor (יוני 2026):** מחיקת `OnesModal`/`OnesPeriodsList`/`OnesPeriodRow` + תיקיית `ones-modal/`; `OnesPeriodCard`/`OnesPeriodForm` → `detail-modal/`; rename → `AttendanceRowDetailDrawer`; `SederTimeRange`/`SederInfo` ב-`attendance.type.ts`; פיצול `timelineSegments.ts` מ-`dayReportSlots`. client-only, אפס שינוי API/UI. תיעוד: `docs/features/attendance-daily-redesign.md`.
- **תזכורות — UX copy polish (1.6.2026):** טקסטים frequency-aware ב-`reminderLabels.ts` (מקור יחיד): summary "מתחיל להזכיר...", prefix "כלל זה בתוקף מ-", מפריד `TEXT_SEP` (מקף רגיל), סטטוס כבוי/אין-לוח, warning tokens, Drawer משמאל, chips "בתוקף"/"עתידי" בהיסטוריה.
- **מערכת תזכורות (מאי 2026):** טאב "תזכורות" ב-`/management` החליף את "לוח זמני הזכרה" הישן. 3 סקציות (אונס/בונוסים שבועיים/בונוסים חודשיים) עם `ReminderCard` per-זרם (Switch ל-`enabled`, summary frequency-aware, "כלל זה בתוקף מ-"), `ScheduleDrawer` עם CRUD מלא לשורות הלוח דרך `ScheduleEntryForm`. אונס מתנהג כמו בונוס חודשי. DB: `reminder_streams` + `reminder_schedule` (מיגרציה מ-`ones_reminder_schedule` ו-DROP). Server: 6 endpoints חדשים תחת `/api/reminders/streams` + הרחבת `POST/GET /api/bonus-types` ליצירת stream + schedule בטרנזקציה. **frequency-aware**: `reminder_day` הוא יום-בחודש (1-31) ל-monthly/ones, יום-בשבוע (0-6 — קונבנציית JS) ל-weekly; UI מציג segmented buttons (ראשון..שבת) במקום input מספרי, ו-period labels של "השבוע" vs "החודש". helper יחיד `buildReminderSummary` ב-`utils/reminderLabels.ts` משמש את `ReminderCard` ו-`BonusTypeEditModal` כדי לא לדמות duplication. תיעוד מלא + חוזה נתונים למערכת הטלפונית: ראו סעיף "תזכורות — חוזה נתונים למערכת הטלפונית" למעלה.
- **תזכורות — refactor `effective_from` + `period_target` פר-שורה (26.5.2026):** מודל הנתונים שונה: `reminder_schedule.(year,month)` → `effective_from DATE`; `reminder_streams.period_target` הוסר ועבר לכל שורת לוח (כלל מלא: יום + תקופה + הערה). `monthly`/`ones` → `effective_from=YYYY-MM-01`; `weekly` → ראשון של אותו שבוע (snap בשרת ע"י `snapEffectiveFrom`). UNIQUE החדש `(stream_id, effective_from)`. סמנטיקת `reminder_day` עוברת ל-**חלון תזכורת** (`<=`) במקום יום-בודד (`=`) — SQL החיוג עודכן. `loadEffectiveSchedule` מפושט ל-`effective_from <= today ORDER BY DESC LIMIT 1`; `computeEffectivePeriod` נמחק. שינוי frequency של bonus ללא דיווחים → `resetStreamForBonus` אוטומטית (מחיקת stream+schedule + יצירת ברירת-מחדל חדשה ל-frequency החדש, בטרנזקציה). UI ל-weekly: `<input type="date">` + preview "ייבחר השבוע: ראשון 7.6 - שבת 13.6.2026". `ReminderCard` עם CTA "הוסף הגדרה" כש-`effective_schedule===null`.
- **השבתת אברכים (31.5.2026):** "מחיקה" מהרשימה = השבתה רכה (`DELETE /api/avreichim/:id`). סטטוס נגזר מ-`avreich_active_periods` (inclusive). UI ברשימה: 4 מצבים, cancel השבתה/הפעלה, מודלים. דף סדר: סטטוס בכולל + הגבלות שיוך. **דף פרטים לא עודכן** (legacy). תיעוד: `docs/features/avreich-deactivation.md`.
- **ייצוא דוח נוכחות ל-Excel (1.7.2026):** טאב "דוח נוכחות" ב-`/management`. `GET /api/attendance/export?seder_id=&from=&to=` מחזיר JSON מפורמט-לתצוגה (עברית: סטטוס/זמנים/משך/`✓`/תווית select) והלקוח בונה `.xlsx` ב-SheetJS (`exportAttendanceReport.ts`; גיליון `נתונים`; RTL דרך `workbook.Workbook.Views[{RTL:true}]` — **לא** `worksheet['!views']`, ש-SheetJS 0.20.3 מתעלם ממנו). רק ימים עם ≥1 session; אברך משויך חסר → "חסר"; אונס חלקי → שורה לכל תקופה; עמודות בונוס דינמיות מהקטלוג היומי. שם קובץ `דוח_נוכחות_{from}_{to}_{sederName}.xlsx`. מצבי-קצה: כפתור מושבת בלי סדר (דרך `watch`), ולידציה חסינה, טווח עתידי/ריק → הודעה, תקרת שנה (`RANGE_TOO_LARGE` 366 יום, שרת+client), fallback לתקלות תשתית. תיעוד מלא: `docs/features/attendance-report-export.md`.
- **יישור חלון-האיסוף בטלפון למערך-התזכורות (5.7.2026):** [phone/phone_modules/presence.js](phone/phone_modules/presence.js) שואל בונוס שבועי/חודשי ב-IVR (בזמן דיווח יציאה) לפי `reminder_streams`+`reminder_schedule` במקום החוקים הקשיחים `dayOfWeek>=4` (שבועי) ו-"יום אחרון בחודש" (חודשי). גישה דו-פאזית: פאזה 1 - שאילתת מועמדים עם JOIN לזרמים וסינון חלון ב-SQL (`enabled=1` + לוח אפקטיבי + `reminder_day<=` היום, בדיוק כמו `findEffectiveScheduleByStream` בשרת, עם `todayStr`/`dow`/`dom` מחושבי-JS ולא `CURDATE`); פאזה 2 - `periodForBonus` יחיד (מכבד `frequency`+`period_target`) + בדיקת-קיום פר-מועמד (דדופ מול דיווחי טלפון/דשבורד לפי `seder_key`+tuple) + `INSERT IGNORE` באותה תקופה. **החוזה החדש: אין זרם מאופשר/לוח → הטלפון לא שואל** (מערך-התזכורות הוא מקור-האמת). `daily`/`one_time` ללא שינוי. שינוי בקובץ יחיד, ללא DB/שרת/לקוח. תכנית: `phone_reminder_window_alignment`.
- **ייצוא דוח נוכחות — הסרת מגבלת-אורך + סדר עמודות (7.7.2026):** `attendance_ones.reason` שונה מ-`varchar(250)` ל-`TEXT` (DB widening, ללא אובדן נתונים) - הוסר `maxLength=250` מטופס `OnesPeriodForm.tsx` בהתאם. בדוח (`exportAttendanceReport.ts`) עמודת "הערה" הועברה להיות **העמודה האחרונה** בגיליון, אחרי עמודות הבונוס הדינמיות (במקום לפניהן). ללא שינוי בשרת - `pairNote()`/`reason` ממשיכים לספק את תוכן העמודה כרגיל. עמודת-ההערה בייצוא לנוכחות נשענת על `pairNote()` (שרשור `entry.note`+`exit.note`) - מאז 5c (יולי 2026) הערת-הכניסה שנכתבת מה-UI (`entry_note`) מופיעה שם אוטומטית. הערת-סדר (`attendance_sessions.note`) עדיין לא כלולה בדוח ואינה נכתבת מה-UI.
- **נוכחות — הערת-כניסה + יישור הערת-אונס (13.7.2026, שלב 5c):** API חושף/כותב `entry_note` על אירוע-הכניסה (`attendance_events.note`). ב-drawer: `NoteField` + `NoteDisplay` משותפים לזוג ולאונס (גדילה-אוטומטית בקלט, קיפול + "הצג עוד" בתצוגה); ניקוי מלא ל-`null`; תווית-שמירה/"שמור" וגודל-פוטר מיושרים. הערת-סדר (`row.note`) נשארת read-only ל-legacy בלבד. תיעוד: `docs/features/attendance-modal-redesign.md`.
