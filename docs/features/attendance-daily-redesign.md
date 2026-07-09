# שיפור UX - טאב נוכחות יומי

> עודכן לאחרונה: 2026-06-30 (v13 - Increment 6 הושלם: ניקוי קוד מת, `AttendanceRowDetailDrawer`, איחוד `detail-modal/`, `SederTimeRange`/`SederInfo`, פיצול `timelineSegments.ts`, refactor `dayReportSlots`)

## מטרה עסקית

הטאב היומי הוא מסך הטריאז' המרכזי של המנהל: נתונים מגיעים בעיקר אוטומטית מהטלפון, ורוב הימים רוב השורות הן "נוכח - אין מה לעשות". הבעיה: החריגים שדורשים טיפול (יציאה אוטומטית שגויה, אונס ממתין, טופס חסר) לא בולטים; ה-panel לדיווח מורכב כפול ומכיל מידע סותר; ובכלל קשה לראות בעיניים עצומות מה מצב היום.

**המטרה:** לגרום לכך שבמבט אחד מבינים את מצב היום, החריגים בולטים ומטופלים בלחיצה מינימלית, ואין מידע שסותר את עצמו.

**המשתמש:** מנהל כולל יחיד, דסקטופ, סדרים של עד ~20 אברכים.

## סטטוס התקדמות


| Increment | תיאור                                 | סטטוס                |
| --------- | ------------------------------------- | -------------------- |
| **1**     | בסיס נקי: summary + panel מאוחד       | ✅ הושלם (2026-06-21) |
| **2**     | סרגל טריאז' + סינון "דורש טיפול"      | ✅ הושלם (2026-06-23) |
| **3**     | פעולות inline (auto-exit, אישור אונס) | 🔵 נדחה ל-TODO עתידי (לא חוסם) |
| **4**     | `DayTimeline` (נתיב יחיד מקוטע)       | ✅ הושלם (2026-06-25) |
| **5**     | ברירות-מחדל + client_mirror + Drawer 600px (Drawer-first) | ✅ הושלם (2026-06-30) |
| **6**     | ניקוי סופי + refactor ארכיטקטוני       | ✅ הושלם (2026-06-30) |


## שלבים רלוונטיים לפיצ'ר זה

- [ ] שלב DB - לא נדרש (ללא שינוי API/DB)
- [ ] שלב Server - לא נדרש
- [x] שלב Client - כל השינויים
- [x] שלב UX/UI - עיצוב ואינטראקציה

## In Scope / Out of Scope

**בפנים:**

- טאב יומי בלבד (שבועי/חודשי לא נגעים)
- סרגל טריאז' מעל הטבלה (ספירת מצבים + "דורש טיפול") — Increment 2
- איחוד `OnesModal` + `AttendanceRowDetailModal` ל-panel אחד — ✅ Increment 1
- תיקון `AttendanceSummary` להיות status-aware — ✅ Increment 1
- `DayTimeline` - פס זמן בנתיב יחיד מקוטע (נוכחות/אונס הדדית-בלעדיים בזמן) - Increment 4
- ברירות-מחדל חכמות לזמנים בטפסים + שיקוף חפיפה (client_mirror) + מעבר ל-Drawer 600px - Increment 5
- קוד נקי: מחיקת קוד מת, חילוץ helpers משותפים, אפס כפילות — ✅ Increment 6

**בחוץ:**

- שינויי API/DB
- טאב שבועי/חודשי
- בונוסים (נשארים inline בטבלה כמות שהם)
- ייצוא אקסל
- מצבי "חיסור בלי הסבר" / "נוכחות חלקית" כ-"דורש טיפול"
- תצוגת מובייל/טאבלט
- פעולות inline מהירות (תיקון יציאה אוטומטית, אישור/דחיית אונס) — נדחה ל-TODO עתידי (Increment 3). קיצור-דרך בלבד: כל הפעולות כבר אפשריות מה-panel המאוחד (Increment 1). עצמאי - אינו חוסם את Increments 4-6

## שאלות פתוחות + החלטות שאושרו


| שאלה                                         | החלטה                                                                                                                                                                                                                              | תאריך      |
| -------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------- |
| XOR בינארי אונס/נוכחות?                      | לא - אונס חלקי + כמה זוגות = לגיטימי                                                                                                                                                                                               | 2026-06-21 |
| מה נכלל ב"דורש טיפול"?                       | אונס pending + אונס בלי טופס + יציאה אוטומטית בלבד                                                                                                                                                                                 | 2026-06-21 |
| האם לשמור `OnesModal` נפרד?                  | לא - הכל מתאחד ל-panel אחד                                                                                                                                                                                                         | 2026-06-21 |
| בונוסים ב-panel?                             | לא בשלב זה - נשארים inline בטבלה                                                                                                                                                                                                   | 2026-06-21 |
| יציאה אוטומטית = לאישור או לתיקון?           | תמיד לתיקון (placeholder שגוי בהכרח)                                                                                                                                                                                               | 2026-06-21 |
| Drawer מול Modal לפanel?                     | Drawer הוא היעד הסופי (שלב 2+), שלב 1 נשאר Modal                                                                                                                                                                                   | 2026-06-21 |
| `getAttendanceRowClass` מול `needsHandling`? | הצביעה נשארת explicit (auto + pending בלבד). `needsHandling` - ספירה וסינון בלבד. "חסר טופס" נספר אך לא צובע - כי הטיפול בו אינו בידי המנהל                                                                                        | 2026-06-21 |
| חישוב "אונס Y דק'" ב-`ones_partial`?         | סכום תקופות שאינן `rejected` (pending + approved). אם יש pending - מוסיפים "(X ממתינים לאישור)"                                                                                                                                    | 2026-06-21 |
| גורל `onOpenOnes` אחרי האיחוד?               | נמחק לגמרי. ה-pill קורא ל-`onOpenDetail` (מחובר ל-`onRowClick`/`openDetail`). `openOnes` ו-`closeOnesModal` ב-hook נמחקים                                                                                                          | 2026-06-21 |
| reset מוטציות בסגירת ה-panel?                | `closeModal` חייב לאפס את שלוש מוטציות האונס (כפי ש-`closeOnesModal` עשה)                                                                                                                                                          | 2026-06-21 |
| scroll לאזור אונס בפתיחה מ-pill?             | נדחה - להעריך לאחר הוספת `DayTimeline` ב-Increment 4, לטפל ב-Increment 5 אם נדרש                                                                                                                                                   | 2026-06-21 |
| מתי למחוק קבצים / קוד מת?                    | **רק בסוף הפיצ'ר** (Increment 6), אחרי שכל Increments 1-5 עברו קריטריוני קבלה. בינתיים: שינויי התנהגות (חיווט, ניתוב) מותרים; מחיקת קבצים ו-move של תיקיות - לא. הפרויקט לא מחובר ל-remote git - אין לסמוך על `git restore` לשחזור | 2026-06-21 |
| פלטת צבעי שורות טריאז'?                      | auto-exit: `#fffbeb` / `#fef3c7` / accent `#f59e0b`. ones-pending: `--color-danger-bg` / `#fecdd3` / accent `#f43f5e`. מבנה DRY עם CSS custom props ב-`DataTable.css`                                                              | 2026-06-22 |
| פוקוס click-through + טריאז'?                | ring סגול (`outline`) בלבד - לא דורס רקע; כל מצב (רגיל/auto-exit/pending) נשאר מובחן בפוקוס                                                                                                                                        | 2026-06-22 |
| predicates משותפים לצביעה ולטריאז'?          | `hasAutoExit` / `hasOnesPendingApproval` / `hasOnesMissingForm` ב-`attendanceHelpers.ts`; `getAttendanceRowClass` משתמש בשניים הראשונים בלבד (explicit). אין כפילות inline                                                         | 2026-06-23 |
| reset סינון "דורש טיפול"?                    | **מבוטל** (לא "מושעה") - כל החלפת סדר/תאריך או הגעת `focusAvreichId` מ-click-through מאפסים את הסינון                                                                                                                              | 2026-06-23 |
| click-through - flash?                       | הוסר (`useAgGridScrollToRow` = גלילה בלבד). פידבק = scroll + טבעת סגולה מתמשכת (`row-focused-from-nav`)                                                                                                                            | 2026-06-23 |
| stale row-class ב-AG Grid?                   | `api.redrawRows()` ב-`useEffect` על `[data, focusAvreichId]` (מכסה `keepPreviousData` placeholder, recolor אחרי מוטציה, טבעת)                                                                                                      | 2026-06-23 |
| timeline: דו-מסלולי או נתיב אחד?            | **נתיב יחיד מקוטע** - אונס ונוכחות הדדית-בלעדיים בזמן, ולכן חלוקה רציפה אחת של ציר הסדר. מבטל את הדו-מסלולי                                                                                                                          | 2026-06-25 |
| צבעי timeline?                               | `TONE_STYLES`/`STATUS_CONFIG` הקיימים - אין פלטה שלישית. נוכחות=emerald, אונס רגיל=sky, אונס חלקי=violet, פער=gray, auto-exit=amber                                                                                                | 2026-06-25 |
| auto-exit על ה-timeline?                     | רסיס אמבר **תמיד גלוי ומודגש** (חריג מאושר לכלל "מקטע קטן=tooltip בלבד") + פער אפור אחריו = placeholder שבור לתיקון                                                                                                                | 2026-06-25 |
| כניסה פתוחה על ה-timeline?                   | נמתחת עד "עכשיו" (תאריך=היום) או עד סוף-סדר (תאריך עבר), בסגנון פתוח/מקווקו. תופסת לוגית `[entry, סוף-סדר]` (תואם שרת)                                                                                                              | 2026-06-25 |
| קו "עכשיו"?                                   | כן, **מותנה** - רק כשהתאריך=היום וההווה בתוך חלון הסדר                                                                                                                                                                             | 2026-06-25 |
| Drawer מול Modal - מתי?                       | **Drawer-first**: המעבר ל-Drawer מקדים את ה-timeline (רק החלפת מעטפת). Drawer **600px** משמאל; `width` כ-prop (default 420 שומר על `ScheduleDrawer`); ה-rename ל-Drawer.tsx נדחה ל-Increment 6                                     | 2026-06-25 |
| `AttendanceSummary` עם timeline?             | **שורה קומפקטית** (מטריקות מספריות בלבד) - ה-timeline מספר את הסיפור; summary מלא = כפילות                                                                                                                                          | 2026-06-25 |
| אזהרת חפיפה בטפסים?                          | אין "חפיפה לגיטימית" - השרת חוסם הכל ב-409. הלקוח **משקף** (`client_mirror`, inclusive): הודעה inline + **שמירה מושבתת** עד תיקון. אסור לחסום שמירה שהשרת היה מקבל                                                                  | 2026-06-25 |
| סימון ברירת-מחדל "מוצע"?                     | tint/border עדין על שדה עם ערך-ברירת-מחדל, שנמחק בעריכה (כמו autofill). הערך **ממשי וניתן-לשמירה**, לא placeholder ולא טקסט "מוצע"                                                                                                  | 2026-06-25 |
| `<480px hide timeline`?                      | **מבוטל** - מתייתר עם Drawer רחב (600px)                                                                                                                                                                                           | 2026-06-25 |
| בחירת `ones_type` בטופס האונס?              | **נגזרת מהטווח, לא ידנית.** `regular` = הטווח שווה לגבולות-הסדר, אחרת `partial` (`deriveOnesType` ב-`dayReportSlots.ts`). ה-toggle הוסר; שני שדות `absent_from`/`absent_to` תמיד גלויים; תווית-חיווי חיה "ייסומן כ:". `ones_type` ב-DB/שרת/סטטוס ללא שינוי | 2026-06-30 |
| צנרת-פעולות האונס?                          | אוחדה ל-`useOnesActions` (create/update/delete + status אחיד) סימטרי ל-`usePairActions`; `useOnesPeriodActions` נמחק. שגיאת-טופס מאוחדת (מתחת ל-`absent_from`), שגיאת-כפתורי-כרטיס נשארת פר-כרטיס | 2026-06-30 |
| שיקוף-חפיפה בטופס האונס (`client_mirror`)?  | סימטרי ל-`PairForm`: `checkOnesConflict`+`excludeOnesId` מההורה, חישוב ברמת-הטופס מ-`watch`, הודעה inline מעל תווית-החיווי + שמירה מושבתת. `mode:'onChange'` בשני הטפסים. מיפוי `error.fields` של השרת ל-RHF כרשת-ביטחון נראית | 2026-06-30 |


---

## תפיסת UX מרכזית

### עיקרון מנחה

הטאב היומי הוא **מסך טריאז'**, לא גריד הזנה. שורות "נוכח" נסוגות לרקע. חריגים בולטים לעין וניתנים לתיקון מהיר. הכל ממקום אחד, בלי מידע סותר.

### הגדרת "דורש טיפול"

```
hasAutoExit(row):        row.events.some(e => e.exit_source === 'auto')
hasOnesPendingApproval:  row.ones.periods.some(p => p.status === 'pending')
hasOnesMissingForm:      row.ones.periods.some(p => p.status !== 'rejected' && !p.form_submitted)

needsHandling(row) = hasAutoExit || hasOnesPendingApproval || hasOnesMissingForm
```

זהו ה-**predicate היחיד** שמשמש את ספירת הסרגל והסינון. **מקור אמת אחד** ב-`client/src/utils/attendanceHelpers.ts`.

> **הערה:** `needsHandling` **אינו** משמש לצביעת שורות. הצביעה explicit ב-`getAttendanceRowClass` דרך `hasAutoExit` + `hasOnesPendingApproval` בלבד - ראה סעיף 2ד.

### מפת הפלטת הצבעים (עודכן ב-2.0)


| מצב                   | Class                  | רקע                           | hover                          | accent (קו ימני)    | משמעות       |
| --------------------- | ---------------------- | ----------------------------- | ------------------------------ | ------------------- | ------------ |
| יציאה אוטומטית        | `row-auto-exit`        | `#fffbeb` (amber-50)          | `#fef3c7` (amber-100)          | `#f59e0b`           | תיקון נדרש   |
| אונס pending          | `row-ones-pending`     | `--color-danger-bg` (#ffe4e6) | `#fecdd3`                      | `#f43f5e`           | אישור נדרש   |
| נוכח רגיל             | ללא class              | לבן                           | `--color-primary-soft` (לבנדר) | -                   | הכל בסדר     |
| פוקוס (click-through) | `row-focused-from-nav` | **לא משתנה**                  | **לא משתנה**                   | ring סגול `outline` | "הגעתי לכאן" |


**מימוש:** [client/src/components/ag-grid-table/DataTable.css](client/src/components/ag-grid-table/DataTable.css) - מבנה DRY עם `--row-tint` / `--row-tint-hover` / `--row-accent` פר-class. קו accent נשאר גם ב-hover.

**צבע שורה = "הפעולה תקועה אצל המנהל"** בלבד. "חסר טופס" אינו צובע כי האברך הוא שצריך לדווח על הטופס - לא המנהל.

---

## Increment 1 - בסיס נקי: אמת ואיחוד

> **ללא שינוי API/DB. blast radius: טאב יומי בלבד.**
>
> **מה מסיים (התנהגות):** אין עוד מידע סותר. כל ניהול האונס מ-panel אחד. pill "אונס" פותח את אותו panel.
>
> **מחיקות קבצים (`OnesModal`, `OnesPeriodsList`, `OnesPeriodRow`, move `ones-modal/`):** ✅ בוצעו ב-[Increment 6](#increment-6---ניקוי-סופי--refactor-ארכיטקטוני).

### 1א - תיקון `AttendanceSummary` להיות status-aware

**הבעיה:** כרגע מוצג "בזמן? / עד הסוף? / משך: X" לכל שורה - גם כשהאברך באונס מלא (אז המספרים חסרי משמעות ומטעים).

**פתרון:** הסרגל מתאים עצמו לסטטוס:

```
status = 'ones_regular'  -> "אונס מלא - כל הסדר"  (ללא metrics נוכחות)
status = 'ones_partial'  -> "נוכח: X דק' · אונס: Y דק'"  (שתי עמודות)
status = 'absent'        -> "לא נכח"  (ללא metrics)
status = 'present'/'partial' -> הצגה רגילה (הנוכחי)
```

**חישוב "אונס Y דק'":** helper `computeOnesDurationSeconds(periods)` ב-`attendanceHelpers.ts` - מסכם תקופות שאינן `rejected` (pending + approved). אם `pendingSeconds > 0` מוסיפים טקסט קטן: `(X ממתינים לאישור)`.

**קבצים:**

- **מעודכן:** `client/src/components/attendance/detail-modal/AttendanceSummary.tsx` ✅
- **מעודכן:** `client/src/utils/attendanceHelpers.ts` - הוספת `computeOnesDurationSeconds` ✅

**סטטוס 1א: ✅ בוצע (2026-06-21)**

### 1ב - `OnesEditSection` (חלפן `OnesPeriodsList` read-only)

**הבעיה:** ב-`AttendanceRowDetailModal` האונס מוצג כרשימה read-only (`OnesPeriodsList`). אי אפשר לאשר/לערוך/למחוק אונס מה-panel הראשי.

**פתרון:** מחליפים את `OnesPeriodsList` ב-`OnesEditSection` - קומפוננטה חדשה שמגלמת:

- רשימת `OnesPeriodCard` (כבר קיים, editable, עם אישור/דחייה/עריכה/מחיקה)
- כפתור "הוסף תקופה" + `OnesPeriodForm` inline (כמו ב-`OnesModal` היום)
- מקבל את אותם props שמקבלת `OnesModal` (mutations + loading states)

**קבצים:**

- **חדש:** `client/src/components/attendance/detail-modal/OnesEditSection.tsx` ✅
- **מעודכן:** `client/src/components/attendance/AttendanceRowDetailModal.tsx` (מקבל ones-mutations, מרנדר `OnesEditSection`) ✅
- **מעודכן:** `client/src/pages/AttendancePage.tsx` (מעביר `ones.`* ל-detail modal) ✅
- **מעודכן:** `client/src/hooks/useAttendancePage.ts` (`closeModal` מאפס מוטציות אונס) ✅
- **נמחק (Increment 6):** `OnesPeriodsList.tsx`, `OnesPeriodRow.tsx` - כרגע קוד מת, לא בשימוש

**סטטוס 1ב: ✅ בוצע (2026-06-21)** - ללא מחיקות.

---

### 1ג - ניתוב כל הכניסות ל-panel אחד (התנהגות בלבד)

**הבעיה:** שני entry points נפרדים (קליק על שורה → `DetailModal`, pill "אונס" → `OnesModal`) שסותרים זה את זה.

**פתרון:** ה-pill קורא ל-`onOpenDetail` ב-`attendanceColumns.tsx` (מחובר ל-`onRowClick`/`openDetail` דרך `AttendanceTable` → `AttendanceView` → `AttendancePage`). הסרת render של `OnesModal` מה-page וניקוי `onOpenOnes` / `openOnes` / `closeOnesModal` / ענף `'ones'` ב-hook. **קובץ `OnesModal.tsx` נשאר על הדיסק** עד Increment 6.

**קבצים (שינוי התנהגות):**

- **מעודכן:** `client/src/constants/attendanceColumns.tsx` - pill קורא ל-`onOpenDetail` עם `event.stopPropagation()` ✅
- **מעודכן:** `client/src/components/attendance/AttendanceTable.tsx` - מעביר `onOpenDetail: (row) => onRowClick?.(row)` ✅
- **מעודכן:** `client/src/components/attendance/AttendanceView.tsx` - הסרת `onOpenOnes` מ-props ✅
- **מעודכן:** `client/src/hooks/useAttendancePage.ts` - `ActiveModal` רק `{ type: 'detail' }`; הסרת `openOnes`, `closeOnesModal` ✅
- **מעודכן:** `client/src/pages/AttendancePage.tsx` - הסרת render של `<OnesModal>` (לא מחיקת הקובץ) ✅

**סטטוס 1ג: ✅ בוצע (2026-06-21)** - pill → detail panel; הסרת render של `OnesModal` וניקוי hook. **ללא מחיקת קובץ.**

---

### 1ד - move `ones-modal/` → `ones/` (נדחה ל-Increment 6)

העברת `OnesPeriodCard`, `OnesPeriodForm`, `OnesTypeToggle` + עדכון imports. **לא לבצע לפני Increment 6** - move = מחיקה מהמיקום הישן.

---

### קריטריוני קבלה - Increment 1 (התנהגות)

- [x] פותחים אברך שסטטוסו `ones_regular` - ה-summary מציג "אונס מלא", לא "בזמן?/עד הסוף?"
- [x] פותחים אברך עם `ones_partial` - ה-summary מציג נוכחות ואונס בנפרד + הערת pending אם רלוונטי
- [x] מה-panel ניתן לאשר/לדחות/לערוך/למחוק תקופות אונס
- [x] מה-panel ניתן להוסיף תקופת אונס חדשה
- [x] לחיצה על pill "אונס" פותחת את `AttendanceRowDetailModal` (לא `OnesModal`)
- [x] סגירת ה-panel מאפסת מוטציות אונס (אפס "שגיאה תקועה" בפתיחה מחדש) - בוצע ב-1ב
- [x] שבועי/חודשי ו-click-through לא נשברו (build ירוק)

**קריטריוני קבלה - Increment 6 (מחיקות, בסוף הפיצ'ר):**

- [x] `OnesModal.tsx`, `OnesPeriodsList.tsx`, `OnesPeriodRow.tsx` לא קיימים בפרויקט
- [x] `OnesPeriodCard` + `OnesPeriodForm` ב-`detail-modal/`; תיקיית `ones-modal/` נמחקה; אין imports יתומים
- [x] lint נקי, build ירוק

**סטטוס Increment 1: ✅ הושלם** (1א+1ב+1ג + מחיקות קבצים ב-Increment 6)

### ביקורת Increment 1 - פערים תכנון מול ביצוע


| נושא                          | תכנון                                    | ביצוע                                                                                                                            | פעולה                                                                |
| ----------------------------- | ---------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------- |
| שם callback ב-columns         | `onRowClick`                             | `onOpenDetail` ב-`buildAttendanceColumns`; מחובר ל-`onRowClick` ב-`AttendanceTable`                                              | תיעוד בלבד - אין פער התנהגותי                                        |
| קבצים מתים                    | מחיקה ב-Increment 6                      | נמחקו; `OnesPeriodCard`/`OnesPeriodForm` ב-`detail-modal/`                                                                          | ✅ Increment 6                                                         |
| סדר סקשנים ב-panel            | לא נקבע                                  | `AttendanceSummary` → `OnesEditSection` → `PairsList`                                                                            | תקין; `OnesEditSection` לפני זוגות                                   |
| בלוק מטא-דיווח אונס           | `PRODUCT.md` מתאר בלוק "מקור/מועד/טלפון" | לא קיים בקוד (גם לפני Increment 1)                                                                                               | מחוץ ל-scope Increment 1; לשקול ב-Increment 4/5 או לתקן `PRODUCT.md` |
| `needsHandling` / סרגל טריאז' | חלק מהמטרה העסקית                        | helpers ✅ (2.1); DaySummaryBar+StatChip ✅ (2.2); מאונט ✅ (2.3); סינון פעיל ✅ (2.4); סינון מבוטל+reset+0-תוצאות+stale-fix ✅ (2.5) | Increment 2 - ✅ הושלם                                                |
| צבעי שורות טריאז'             | לא תועד                                  | ✅ 2.0 - DRY custom props + focus ring                                                                                            | תיעוד עודכן                                                          |


---

## Increment 2 - טריאז': לדעת מה מצב היום

> **✅ הושלם** (2.0 ✅, 2.1 ✅, 2.2 ✅, 2.3 ✅, 2.4 ✅, 2.5 ✅). תוספת מעל הטבלה.
>
> **מה מסיים:** במבט אחד יודעים מה מצב היום. "דורש טיפול" קפיץ לעין.

### 2.0 - רענון צבעי שורות (CSS בלבד) ✅

**קובץ:** [client/src/components/ag-grid-table/DataTable.css](client/src/components/ag-grid-table/DataTable.css)

**מה בוצע (2026-06-22):**

- מבנה DRY: `--row-tint` / `--row-tint-hover` / `--row-accent` פר-class + מבנה משותף (רקע + accent + hover) פעם אחת.
- `row-auto-exit`: בסיס `#fffbeb`, hover `#fef3c7`, accent `#f59e0b` (פלטה "נסוג" רכה).
- `row-ones-pending`: בסיס `--color-danger-bg`, hover `#fecdd3`, accent `#f43f5e` (רוז רך במקום אדום בוהק).
- `.row-focused-from-nav`: ring סגול (`outline`) בלבד - לא דורס רקע טריאז'; כל מצב מובחן בפוקוס.
- אפס שינוי JS; `getAttendanceRowClass` ללא שינוי.

**תוקן ב-2.5 (2026-06-23):** באג "פוקוס לא נעלם בקליק על שורה" - `redrawRows()` על `[data, focusAvreichId]` ב-`AttendanceTable.tsx`.

**סטטוס 2.0: ✅ בוצע (2026-06-22)** - build + lint ירוקים; אימות ויזואלי אושר.

---

### 2א - helper `needsHandling` + ספירות ✅

**קבצים:**

- **מעודכן:** `client/src/utils/attendanceHelpers.ts` - predicates + `DaySummary` + `computeDaySummary` ✅
- **מעודכן:** `client/src/utils/attendanceRowStyle.ts` - `getAttendanceRowClass` משתמש ב-`hasAutoExit`/`hasOnesPendingApproval` (בוצע מוקדם; תוכנן ל-2.6) ✅

**מה בוצע (2026-06-23):**

- `hasAutoExit`, `hasOnesPendingApproval`, `hasOnesMissingForm` - predicates משותפים
- `needsHandling(row)` - predicate יחיד לספירה ולסינון (helpers בלבד; חיווט UI ב-2.4)
- `type DaySummary` + `computeDaySummary(rows)` - ספירת present/ones/absent/needsHandling; `not_assigned` מתעלמים
- `getAttendanceRowClass` - רפקטור למקור אמת אחד; צביעה explicit (auto+pending בלבד); JSDoc מעודכן
- build + lint ירוקים; אפס שינוי UI

**סטטוס 2א: ✅ בוצע (2026-06-23)**

### 2.2א - מקור אמת לצבעי סטטוס ✅

**קבצים:**

- **מעודכן:** `client/src/constants/attendanceStatus.ts` - `StatusTone`, `TONE_STYLES` (badge+dot), `STATUS_CONFIG` (`{ label, tone }`), `statusBadgeClass()`, `STATUS_BUCKET`, `SUMMARY_BUCKET_META`
- **מעודכן:** `StatusCell`, `AttendanceStatusBadge`, `OnesStatusBadge` - `statusBadgeClass()` במקום `classes`
- **מעודכן:** `computeDaySummary` - קיבוץ דרך `STATUS_BUCKET` במקום switch

**החלטות:**

- אותו גוון צבע כמו הטבלה, צורה שונה (נקודה בסרגל vs badge בטבלה).
- "חסר" בסרגל = **אדום** (red), לא slate-400.
- `ones_partial` נספר בקבוצת "אונס"; `not_assigned` מתעלמים.

**סטטוס 2.2א: ✅ בוצע (2026-06-23)** - build + lint ירוקים; badges בטבלה/מודאל/אונס ללא שינוי ויזואלי; אימות ידני אושר.

### 2ב - רכיב `DaySummaryBar` + `StatChip` ✅

**קבצים חדשים:**

- `client/src/components/ui/StatChip.tsx` - ui משותף: נקודת צבע מ-`TONE_STYLES.dot` + מספר + תווית
- `client/src/components/attendance/DaySummaryBar.tsx` - 3 StatChip מ-`SUMMARY_BUCKET_META` + טוגל אמבר + chip "מציג: דורש טיפול בלבד" + "הכל תקין"

```
+----------------------------------------------------------+
|  ● 14 נוכחים  ·  ● 2 אונס  ·  ● 3 חסר  |  ! 2 דורש טיפול  |
+----------------------------------------------------------+
```

- "דורש טיפול: N" בולט (אמבר) ו**קליקבילי** - מפעיל סינון ✅ (2.4)
- כשסינון פעיל: chip "מציג: דורש טיפול בלבד" + כפתור ניקוי
- כשאין חריגים: "הכל תקין" בירוק שקט, לא-לחיץ

Props: `summary: DaySummary`, `isFiltered: boolean`, `onToggleFilter: () => void`

**סטטוס 2ב: ✅ בוצע (2026-06-23)** - build + lint ירוקים; אימות ויזואלי badges אושר.

### 2.3 - מאונט `DaySummaryBar` + `useAttendanceDayView` ✅

**קבצים:**

- **חדש:** `client/src/hooks/useAttendanceDayView.ts` - מקור אמת למצב הטאב היומי; `{ summary, visibleData }` (כרגע `visibleData === rows`)
- **מעודכן:** `client/src/components/attendance/AttendanceView.tsx` - hooks בראש; `DaySummaryBar` מעל `AttendanceTable` ב-flex column

**מה בוצע (2026-06-23):**

- החלטה: לוגיקה ב-hook ייעודי, לא inline ב-view ולא ב-`useAttendancePage`.
- `const rows = attendanceQuery.data ?? []` + `useAttendanceDayView(rows)` לפני early-returns.
- empty-state על `rows.length === 0` (דאטה מלאה).
- `DaySummaryBar` עם `isFiltered={false}` ו-`onToggleFilter` no-op (display-only; סינון ב-2.4).
- `availableBonuses` מ-`rows[0]` (לא מ-`visibleData`).

**סטטוס 2.3: ✅ בוצע (2026-06-23)** - build + lint ירוקים; אימות ידני אושר (ספירות, פריסה, no-op טוגל).

### 2.4 - הפעלת סינון "דורש טיפול" ✅

**קבצים:**

- **מעודכן:** `client/src/hooks/useAttendanceDayView.ts` - `showOnlyNeedsHandling`, `toggleNeedsHandlingFilter`, `visibleData` מסונן ב-`useMemo` עם `needsHandling`
- **מעודכן:** `client/src/components/attendance/AttendanceView.tsx` - חיווט `isFiltered`/`onToggleFilter` מה-hook

**מה בוצע (2026-06-23):**

- אותו `needsHandling` לספירה ולסינון - אין פער בין המספר בכפתור לשורות בטבלה.
- `summary` תמיד על `rows` המלאים; `visibleData` מסונן כשהטוגל דולק.
- `DaySummaryBar`: `aria-pressed`, chip "מציג: דורש טיפול בלבד", ניקוי בלחיצה חוזרת.
- empty-state (`rows.length === 0`) נשאר על דאטה מלאה.

**סטטוס 2.4: ✅ בוצע (2026-06-23)** - build + lint ירוקים; אימות ידני אושר. המשך ב-2.5 (reset, 0-תוצאות, stale row-class, הסרת flash).

### 2.5 - סינון מבוטל + reset + 0-תוצאות + הסרת flash + תיקון stale row-class ✅

**החלטות שאושרו (שינוי מהתכנון המקורי):**

- **סינון = מבוטל, לא "מושעה":** כל החלפת הקשר (סדר/תאריך) או ניווט ממוקד (click-through) **מאפס** את הסינון. כלל אחיד ופשוט במקום מצב "מושעה" סמוי.
- **הסרת ה-flash:** ה-`flashCells` היה בלתי-נראה (אין CSS מותאם; ברירת המחדל של AG Grid נבלעת בשורות הצבועות) והיה הדבר היחיד שמתנגש עם `redrawRows()`. הוסר. הפידבק לניווט = גלילה (`ensureNodeVisible`) + טבעת סגולה מתמשכת (`row-focused-from-nav`). ה-hook `useAgGridFlashFocus` צומצם ושמו שונה ל-`useAgGridScrollToRow` (scroll בלבד).
- **stale row-class - הפתרון הבולטפרוף:** מכיוון ש-`getRowId` יציב, AG Grid לא מריץ מחדש `getRowClass` על עדכון rowData. בגלל `placeholderData: keepPreviousData` ב-query, החלפת יום/סדר מתעדכנת בשני שלבים (placeholder ואז נתונים אמיתיים), ולכן `key=seder-date` בלבד לא הספיק. הפתרון: `api.redrawRows()` ב-`useEffect` על `[data, focusAvreichId]` (דילוג מאונט ראשון). מנגנון יחיד שמכסה החלפת יום/סדר, placeholder->אמיתי, recolor אחרי מוטציה (אישור אונס), והופעת/היעלמות הטבעת. ה-`key` הוסר (היה מיותר וגרם remount על נתוני placeholder).

**מה בוצע (2026-06-23):**

- `useAttendanceDayView(rows, { selectedSederId, date, focusAvreichId })` - איפוס הסינון בזמן רנדר (דפוס React מומלץ) על החלפת סדר/תאריך או הגעת `focusAvreichId`. `DaySummaryBar` מקבל `isFiltered={showOnlyNeedsHandling}` (ללא "suspend").
- `AttendanceView`: חיווט הפרמטרים ל-hook + פאנל 0-תוצאות ("אין שורות הדורשות טיפול - הכל מטופל" + "הצג הכל") כש-`showOnlyNeedsHandling && visibleData.length === 0`. הסרגל נשאר מעליו. ה-empty-state הקיים נשאר על `rows.length === 0` (דאטה מלאה).
- `AttendanceTable`: redraw על `[data, focusAvreichId]`; הסרת `handleFocusConsumed` המיותר (`onFocusConsumed` נשאר ב-`handleRowClicked`).
- **חדש:** `client/src/hooks/useAgGridScrollToRow.ts`; **נמחק:** `client/src/hooks/useAgGridFlashFocus.ts`.

**קבצים:**

- `client/src/hooks/useAttendanceDayView.ts`, `client/src/components/attendance/AttendanceView.tsx`, `client/src/components/attendance/AttendanceTable.tsx`, `client/src/hooks/useAgGridScrollToRow.ts` (חדש, החליף את `useAgGridFlashFocus.ts`).

**סטטוס 2.5: ✅ בוצע (2026-06-23)** - build + lint ירוקים; אימות ידני אושר על ידי המשתמש.

---

### 2ד - `getAttendanceRowClass` explicit (חלקי ✅ ב-2.1)

`getAttendanceRowClass` **נשאר explicit** - אינו קורא ל-`needsHandling`. הצביעה מייצגת "הפעולה תקועה אצל המנהל" בלבד, לכן רק `hasAutoExit` ו-`hasOnesPendingApproval`. "חסר טופס" נספר ב-`needsHandling` אך לא צובע שורה.

**מימוש (2026-06-23):** [client/src/utils/attendanceRowStyle.ts](client/src/utils/attendanceRowStyle.ts) - predicates משותפים מ-`attendanceHelpers`, JSDoc מעודכן.

```typescript
export function getAttendanceRowClass(row: AttendanceRow): string | undefined {
  if (hasAutoExit(row)) return 'row-auto-exit'
  if (hasOnesPendingApproval(row)) return 'row-ones-pending'
  return undefined
}
```

**סטטוס 2ד: ✅ נסגר (2026-06-23)** - תיעוד+רפקטור הושלמו יחד עם Increment 2.

### קריטריוני קבלה - Increment 2

- [x] צבעי שורות טריאז' רועננו: auto-exit אמבר רך, ones-pending רוז רך, קו accent ימני, hover מובחן לכל מצב (2.0)
- [x] פוקוס click-through = ring סגול שלא דורס צבע טריאז' (2.0)
- [x] סרגל מוצג מעל הטבלה עם ספירות נוכחים/אונס/חסר/"דורש טיפול" (2.3)
- [x] לחיצה על "דורש טיפול" מסננת את הטבלה לחריגים בלבד (2.4)
- [x] מוצג chip "מציג: דורש טיפול בלבד [x]" כשסינון פעיל (2.4)
- [x] כשמגיע `focusAvreichId` (click-through מהשבועי) - הסינון מבוטל ושורת האברך גלויה (2.5)
- [x] הסינון מבוטל בכל החלפת סדר/תאריך; פאנל 0-תוצאות עם "הצג הכל" כשלא נותרו חריגים בזמן סינון (2.5)
- [x] stale row-class תוקן (redraw על `[data, focusAvreichId]`) - צבעים נכונים בהחלפת יום/סדר ואחרי מוטציה; flash הוסר (2.5)
- [x] `needsHandling` הוא predicate יחיד לספירה ולסינון (2.1 helpers; 2.4 סינון פעיל)
- [x] `getAttendanceRowClass` explicit - predicates משותפים, לא תלוי ב-`needsHandling` (2.1)
- [x] כשאין חריגים: "הכל תקין" (2.3)
- [x] lint נקי, אפס כפילות לוגיקה (2.1 - predicates משותפים)

**סטטוס: ✅ הושלם** (2.0 ✅, 2.1 ✅, 2.2 ✅, 2.3 ✅, 2.4 ✅, 2.5 ✅)

---

## Increment 3 - פעולות inline מהירות

> 🔵 **נדחה ל-TODO עתידי (2026-06-23).** קיצור-דרך בלבד, לא יכולת חסרה: כל הפעולות (תיקון יציאה אוטומטית, אישור/דחיית/עריכת/מחיקת/הוספת אונס) כבר אפשריות מה-panel המאוחד שנבנה ב-Increment 1. עצמאי לחלוטין - אינו חוסם את Increments 4-6 (Increment 5 תלוי ב-`firstFreeGap` מ-**Increment 4**, לא מכאן). לכשנחזור: ליישם כמתואר למטה ולהחזיר את הקריטריונים הגלובליים שהועברו ל-TODO עתידי.
>
> **לחיצה אחת ישירות מהשורה, בלי לפתוח panel.**
>
> **מה מסיים:** תיקון יציאה אוטומטית (המקרה התכוף ביותר) + אישור אונס - בלחיצה/שתיים.

### 3א - `AutoExitInlineEditor`

יציאה אוטומטית היא placeholder שגוי **בהכרח**. המנהל צריך להזין את הזמן האמיתי.

**רכיב חדש:** `client/src/components/attendance/table/AutoExitInlineEditor.tsx`

מוצג בעמודת הפעולות (מחליף/מוסיף לצד ה-`+`) כשיש יציאה אוטומטית:

```
+--------------------------------------------+
|  יציאה אוטומטית  [עד הסוף] [__:__] v       |
+--------------------------------------------+
```

- **"עד הסוף"**: מגיש מיד `exit_time = seder.end_time` (מקרה שכיח)
- **שדה שעה + v**: לזמן מותאם
- לחיצה מגישה `PUT /api/attendance/pairs/:entryId`
- לאחר הגשה מוצלחת: שורה יוצאת מ-"דורש טיפול" ומ-`row-auto-exit`

**קבצים:**

- **חדש:** `client/src/components/attendance/table/AutoExitInlineEditor.tsx`
- **מעודכן:** `client/src/constants/attendanceColumns.tsx` - מוסיפים את הרכיב לעמודת הפעולות כשיש auto-exit
- **מעודכן:** `client/src/hooks/useAttendancePage.ts` - חשיפת `handleUpdatePair` אם לא קיים

---

### 3ב - `OnesApproveInlineActions`

כשיש אונס pending, אפשרות לאשר/לדחות ישירות מהשורה:

```
+------------------------------------------+
|  אונס ממתין  [אשר] [דחה]                  |
+------------------------------------------+
```

- משתמש ב-`useOnesPeriodActions` הקיים
- "אשר" → patch `status: 'approved'`; "דחה" → patch `status: 'rejected'`
- לפעולות מורכבות יותר (עריכת זמן, הוספת תקופה) → קליק על השורה פותח את ה-panel המלא

**קובץ חדש:** `client/src/components/attendance/table/OnesApproveInlineActions.tsx`

---

### קריטריוני קבלה - Increment 3

- [ ] שורה עם יציאה אוטומטית מציגה `AutoExitInlineEditor` בעמודת הפעולות
- [ ] לחיצה על "עד הסוף" מגדירה `exit_time = seder.end_time` ומגישה מיד
- [ ] לאחר תיקון: שורה מוצאת מ-highlight אמבר ומהספירה "דורש טיפול"
- [ ] שורה עם אונס pending מציגה כפתורי אשר/דחה inline
- [ ] לאחר אישור: אונס pending מוסר מהספירה (אם אין חריגים אחרים)
- [ ] אין regression לכפתורי "הוסף כניסה" וקליק-על-שורה

**סטטוס: 🔵 נדחה ל-TODO עתידי (2026-06-23)** - לא חוסם את Increments 4-6.

---

## סמנטיקת דומיין (אומת מול קוד השרת - 2026-06-25)

> בסיס לכל ההחלטות ב-timeline, בטפסים ובשיקוף החפיפה. אומת מול `server/services/attendance.service.js`.

- **נוכחות = מכונת-מצבים של אירועי entry/exit נפרדים** (כך עובדת המערכת הטלפונית - דיווח כניסה או יציאה, לא זוג שמוזן יחד). אין כניסה פתוחה -> הפעולה היחידה = דיווח כניסה. יש כניסה פתוחה -> הפעולה היחידה = דיווח יציאה (או auto-exit ע"י ה-job). אין יציאה בלי כניסה.
- **אונס = אינטרוול סגור** (תמיד התחלה+סיום, אסור "פתוח"), **בלעדי מול נוכחות בזמן**. אכוף בשרת (`assertOnesInvariants`) וגם ב-UI (שני השדות חובה).
- **כלל הכניסה הפתוחה:** כניסה פתוחה תופסת לוגית `[entry_time, סוף-סדר]`. אונס/כניסה שחופפים לטווח -> חסומים; אונס שנגמר לפני `entry_time` -> מותר. **אין "פער שרת"** - `checkAttendanceOnesOverlap`/`checkOverlap` כבר מחשבים זוג פתוח כ-`pairEnd = sederEndSec`.
- **נגזרת:** `getReportingState(row, seder, now)` = **מקור-אמת אחד** למכונת-המצבים, נצרך ע"י הטפסים, ה-timeline ושיקוף החפיפה. `firstFreeGap` מכבד כניסה פתוחה עד סוף-הסדר.

---

## Increment 4 - `DayTimeline`: תמונת יום ויזואלית

> **קומפוננטה חדשה, read-only, מוצגת בראש ה-panel.**
>
> **מה מסיים:** במקרים מורכבים (אונס חלקי + כניסות + כמה תקופות) המנהל רואה את כל היום בבת אחת.

### ארכיטקטורת `DayTimeline`

```
DayTimeline.tsx                     <- קומפוננטה ציבורית, layout + now snapshot
  +-- displaySegments.ts            <- טרנספורם-תצוגה טהור (פיצול כניסה-פתוחה לפי now)
  +-- TimelineTrack.tsx             <- נתיב יחיד מקוטע + overlays (קו "עכשיו", רסיסי auto-exit)
  |     +-- TimelineSegment.tsx     <- מקטע צבעוני בודד עם title
  +-- TimelineAxis.tsx              <- ציר שעות מתחת
```

**קובץ helper:** `client/src/utils/dayReportSlots.ts`

```typescript
// גבולות הסדר בשניות מאז חצות (נגזר מ-start_time/end_time דרך timeToSeconds)
type SederBounds = { startSec: number; endSec: number }

// ממיר events[] + ones.periods[] -> מערך מקטעים שטוח (נוכחות/אונס/פער) עם offsetPct/widthPct
// לפי טווח הסדר + tone מ-STATUS_CONFIG. הפיצול הוויזואלי נצפה/ממתין לפי now נשאר בשכבת הקומפוננטה.
export function computeTimelineSegments(
  row: AttendanceRow,
  seder: SederBounds,
): TimelineSegment[]

// מחזיר gap ראשון פנוי (לשימוש ב-Increment 5 לברירות-מחדל)
// מכבד כניסה פתוחה: מתייחס אליה כתפוסה עד סוף-הסדר (תואם שרת)
export function firstFreeGap(
  row: AttendanceRow,
  seder: SederBounds,
): { startSec: number; endSec: number } | null

// מקור-אמת אחד למכונת-המצבים (entry/exit/אונס) - נצרך ע"י הטפסים, ה-timeline ושיקוף החפיפה.
// ללא פרמטר now - המצב לא תלוי בשעה (כניסה פתוחה תופסת עד סוף-הסדר בכל מקרה).
export function getReportingState(
  row: AttendanceRow,
  seder: SederBounds,
): {
  openEntry: AttendanceEventPair | null
  canReportEntry: boolean
  canReportExit: boolean
  canReportOnes: boolean
  blockReason: string | null
}

// האם קיימת כניסה-פתוחה (entry בלי exit) - בלי תלות בגבולות-סדר. נצרך ע"י summary (Increment 4 / שלב C)
export function hasOpenEntry(row: AttendanceRow): boolean

// חפיפה inclusive המשקפת את סמנטיקת השרת (מיוצא לשימוש Increment 5 / שלב E)
export function overlaps(aStart: number, aEnd: number, bStart: number, bEnd: number): boolean
```

---

### Wireframe טקסטואלי (נתיב יחיד מקוטע)

```
  10:00        עכשיו(11:00)            13:00 (סוף-סדר)
   ▓▓▓▓▓▓▓▓▓▓▓▓▓│╱╱╱╱╱╱╱╱╱╱╱╱╱╱╱╱╱╱╱╱╱│
   │ נצפה (מלא) │  ממתין (מקווקו)      │
                ▲ קו "עכשיו"

  legend: [נוכחות emerald]  [אונס רגיל sky]  [אונס חלקי violet]  [פער gray]  [auto-exit amber]
```

**כללי עיצוב (מעודכן 2026-06-25 - נתיב יחיד):**

- **נתיב יחיד מקוטע** על אותו ציר שעות (מ"תחילת סדר" עד "סוף סדר") - אונס ונוכחות הדדית-בלעדיים בזמן, ולכן חלוקה רציפה אחת. **מבטל את הדו-מסלולי.**
- צבעים מ-`TONE_STYLES` בלבד (אין פלטה שלישית): נוכחות=emerald, אונס רגיל=sky, אונס חלקי=violet, פער "לא דווח"=gray.
- gap ריק = אפור ניטרלי ("לא דווח"), **לא** ירוק (כדי לא להציע "הכל בסדר").
- **כניסה פתוחה** = הארכה מקווקוות עד "עכשיו" (תאריך=היום) / סוף-סדר (תאריך עבר); תופסת לוגית עד סוף-הסדר.
- **auto-exit** = רסיס אמבר **תמיד גלוי ומודגש** (חריג מאושר לכלל "מקטע קטן = tooltip בלבד") + פער אפור גדול אחריו = placeholder שבור; tooltip "יציאה אוטומטית - כנראה לא מדויקת, לחץ לתיקון".
- **קו "עכשיו"** אנכי, **מותנה** - רק כשהתאריך=היום וההווה בתוך חלון הסדר.
- pending = opacity נמוכה + border מקווקו (בשפה הקיימת של המערכת).
- מקטע < 10% מהרוחב = tooltip בלבד, min hit-target 24px (פרט ל-auto-exit שתמיד מודגש).

**קבצים:**

- **חדש:** `client/src/utils/dayReportSlots.ts`
- **חדש:** `client/src/components/attendance/day-timeline/DayTimeline.tsx`
- **חדש:** `client/src/components/attendance/day-timeline/TimelineTrack.tsx`
- **חדש:** `client/src/components/attendance/day-timeline/TimelineSegment.tsx`
- **חדש:** `client/src/components/attendance/day-timeline/TimelineAxis.tsx`
- **מעודכן:** `client/src/components/attendance/AttendanceRowDetailModal.tsx` - `<DayTimeline>` בראש, מעל summary

---

### קריטריוני קבלה - Increment 4

- [x] אונס 08:00-09:15 + נוכחות 09:30-12:00 + אונס 12:00-12:30 - כולם גלויים על **נתיב יחיד מקוטע**
- [x] מקטע pending = מובחן ויזואלית (hatch מקווקו)
- [x] gap ריק = אפור, לא ירוק
- [x] auto-exit = רסיס אמבר תמיד גלוי (גם < 10% רוחב) + פער אפור אחריו + tooltip תיקון
- [x] כניסה פתוחה נמתחת עד "עכשיו"/סוף-סדר בסגנון מקווקו
- [x] קו "עכשיו" מוצג רק כשהתאריך=היום וההווה בתוך חלון הסדר
- [x] שעות ציר תואמות ל-`seder.start_time`/`seder.end_time`
- [x] hover על מקטע = tooltip עם זמנים מדויקים
- [x] `dayReportSlots.ts` טהור - ללא תלות ב-React, unit testable; כולל `getReportingState`
- [x] אחריות מפוצלת: 5 קבצים נפרדים (כולל `displaySegments.ts`), אף אחד לא עולה על ~80 שורות

**סטטוס: ✅ הושלם (2026-06-25)**

**הערות מימוש (as-built):**

- ה-timeline נבנה בשלושה תת-שלבים מדורגים (C1 פס סטטי, C2 שכבה תלוית-זמן, C3 summary קומפקטי), כל אחד ניתן-לבדיקה בנפרד ו-build+lint ירוקים.
- pending מובחן ב-**hatch בכיוון הפוך** (לא opacity+border): כניסה-ממתינה מול אונס-pending מובחנים בכיוון ה-hatch.
- קו "עכשיו" = קו דק כהה בלבד (ללא טקסט/תווית), מוצג **רק כשיש כניסה-פתוחה חיה** (היום+בחלון), יושב על גבול הפיצול נצפה/ממתין.
- tooltip ה-auto-exit הוא "יציאה אוטומטית - כנראה לא מדויקת, **לתיקון**" (read-only, ב-hover; בלי "לחץ").
- פיצול הכניסה-הפתוחה נעשה בטרנספורם-תצוגה טהור (`day-timeline/displaySegments.ts`, טיפוס `DisplaySegment`) - **בלי לגעת** ב-`dayReportSlots`; `now` snapshot יחיד בפתיחה (בלי tick).
- כניסה-פתוחה בתאריך-עבר הוכרה כמצב-באג שלא קורה (השרת סוגר auto-exit) -> fallback C1 שקט, בלי גוון-אזהרה ייעודי.
- `AttendanceSummary` צומצם לשורת-מטריקות status-aware + "עדיין בפנים - חסרה יציאה" inline ב-`text-amber-600` (מונח/צבע מ-`PairRow`); נחשף `hasOpenEntry(row)` ב-`dayReportSlots` כמקור-אמת יחיד.
- מקטעים צרים: `min-width` ~6px + `flex-shrink:0` שומר נראות ו-hover (במקום hit-target 24px); הפערים סופגים את ההפרש.

---

## Increment 5 - ליטוש: ברירות-מחדל חכמות + Drawer

> **שיפור איכות-חיים על גבי בסיס יציב.**
>
> **סדר מעודכן (2026-06-25):** ה-Drawer (5ג) **מקדים** את ה-timeline של Increment 4 (Drawer-first - רק החלפת מעטפת), וה-`AttendanceSummary` מצומצם לשורה קומפקטית יחד עם הצגת ה-timeline. פירוט שלבי-הביצוע (A-F) בתכנית-האב `increments_4-5_master_plan`.

### 5א - ברירות-מחדל חכמות + שיקוף חפיפה (client_mirror)

משתמשים ב-`firstFreeGap` + `getReportingState` שנבנו ב-Increment 4:

**PairForm** (הוספת כניסה חדשה):

- default `entry_time` = max(סוף זוג אחרון, סוף אונס אחרון)
- default `exit_time` = ריק (ולא `seder.end_time`)

**OnesPeriodForm** (הוספת אונס חדש):

- default = ה-gap הפנוי הראשון (`firstFreeGap`, בכפוף לכניסה פתוחה - רק פער שלפניה)
- אם אין gap: default = שעות הסדר (כמו היום)
- לוודא שאין התנגשות עם ה-`useEffect` שדורס ב-`regular`

**שיקוף חפיפה (`client_mirror`):** אין "חפיפה לגיטימית" - השרת חוסם הכל ב-409. הלקוח **משקף** את אותה בדיקה (inclusive, כולל כלל הכניסה הפתוחה): הודעה inline על השדה החופף + **כפתור שמירה מושבת** עד תיקון. השרת = רשת ביטחון. **כלל-ברזל:** שיקוף-הלקוח אסור לחסום שמירה שהשרת היה מקבל.

**סימון "מוצע":** tint/border עדין על שדה עם ערך-ברירת-מחדל, שנמחק בעריכה (כמו autofill). הערך **ממשי וניתן-לשמירה** - לא placeholder ולא טקסט "מוצע".

**הערה - floor של `entry_time` (לסגור במימוש):** ברירת-המחדל (סוף הפעילות האחרונה) **נוגעת** בגבול, ולכן השמירה מושבתת עד בחירת זמן מאוחר יותר. כדי לא ליצור מצב של "שמירה מושבתת בלי הסבר" כש-5א משוחרר לפני שיקוף-החפיפה - או ש-floor = סוף+דקה, או ששיקוף-החפיפה (client_mirror) משוחרר באותו שלב עם ברירות-המחדל.

---

### 5ב - scroll/anchor לאזור האונס (evaluate)

לאחר הוספת `DayTimeline` בראש ה-panel, לבדוק האם לחיצה על pill "אונס" דורשת scroll אוטומטי לאזור האונס. אם `DayTimeline` + summary דוחקים את האונס מתחת לקפל - להוסיף `initialSection: 'ones'` prop ל-`AttendanceRowDetailModal`.

---

### 5ג - מעבר ל-Drawer (Drawer-first - מקדים את ה-timeline)

**החלטה (2026-06-25):** המעבר ל-Drawer מתבצע **לפני** בניית ה-timeline (Drawer-first), כי זו רק החלפת מעטפת (היכולת לדווח/לעדכן נשמרת זהה) ובמצב הסופי ה-timeline ממילא יושב בתוך ה-Drawer - אחרת בניית timeline בתוך Modal צר תהיה עבודה כפולה.

- **רוחב = 600px**, נפתח **משמאל** (`left-0`), כמו ה-Drawer הקיים. הטבלה נשארת גלויה ברקע להתמצאות בין אברכים.
- הוספת `width` prop ל-`client/src/components/ui/Drawer.tsx` עם **default 420** כדי לא לשבור את `ScheduleDrawer` (השימוש היחיד הקיים).
- **שמירת קובץ:** בשלב זה רק מחליפים פנימית `Modal`->`Drawer` בתוך `AttendanceRowDetailModal.tsx`; ה-rename ל-`AttendanceRowDetailDrawer.tsx` (move) נדחה ל-Increment 6.
- אגב המעבר: תיקון ה-em-dash בכותרת ל-`-`.

**קבצים:**

- **מעודכן:** `client/src/components/ui/Drawer.tsx` - `width` prop (default 420)
- **מעודכן:** `client/src/components/attendance/AttendanceRowDetailModal.tsx` - `Drawer` (width=600) במקום `Modal` + תיקון em-dash; ה-rename נדחה ל-Increment 6
- **ללא שינוי שם בשלב זה:** `client/src/pages/AttendancePage.tsx`

---

### קריטריוני קבלה - Increment 5

- [x] הוספת זוג: ברירת-מחדל `entry_time` = אחרי הזוג/אונס האחרון, לא `seder.start_time`
- [x] הוספת אונס: ברירת-מחדל = gap פנוי ראשון (בכפוף לכניסה פתוחה)
- [x] שיקוף חפיפה (`client_mirror`): הודעה inline על השדה החופף + שמירה מושבתת עד תיקון (זוג + אונס, הוספה + עריכה)
- [x] שיקוף-הלקוח לא חוסם אף שמירה שהשרת היה מקבל
- [x] ערך-ברירת-מחדל מסומן ב-tint עדין שנמחק בעריכה (לא placeholder)
- [x] panel נפתח כ-Drawer 600px משמאל (הטבלה נשארת גלויה ברקע); `ScheduleDrawer` לא נשבר
- [x] אפס regression לכל שאר הפעולות

**הרחבות מעבר לתכנון המקורי (בוצעו כחלק מ-Increment 5):**

- [x] טופס האונס פושט - `ones_type` **נגזר מהטווח** (`deriveOnesType`); ה-toggle הוסר; שני השדות תמיד גלויים + תווית-חיווי חיה
- [x] צנרת-פעולות האונס אוחדה ל-`useOnesActions` (סימטרי ל-`usePairActions`); `useOnesPeriodActions` נמחק
- [x] עורך-יחיד פעיל ב-drawer (single-editor invariant) - **נדחה** למסמך-עיצוב-מחדש עתידי (ראה "נדחה / נישא-קדימה" למטה)

**סטטוס: ✅ הושלם (2026-06-30)** - build + lint ירוקים; בדיקה ידנית של ה-mirror בוצעה ואושרה.

---

## Increment 6 - ניקוי סופי + refactor ארכיטקטוני

> **✅ הושלם (2026-06-30).** אחרי אימות Increments 1-5. client-only, אפס שינוי API/DB/UI.

**מחיקות (מתוכנן + בוצע):**

- נמחק `client/src/components/attendance/ones-modal/OnesModal.tsx`
- נמחק `client/src/components/attendance/detail-modal/OnesPeriodsList.tsx`
- נמחק `client/src/components/attendance/detail-modal/OnesPeriodRow.tsx`
- נמחקה תיקיית `ones-modal/` (לאחר move)

**סטייה מהתכנון המקורי - move:**

- **תכנון:** `OnesPeriodCard` + `OnesPeriodForm` → `ones/`
- **בוצע:** → `detail-modal/` (נצרכים רק ע"י `OnesEditSection`; אין שימוש עתידי מחוץ ל-drawer)

**rename:**

- `AttendanceRowDetailModal` → **`AttendanceRowDetailDrawer`** (מימוש `<Drawer width={600}>` כבר מ-Increment 5)

**ליטושים ארכיטקטוניים (refactor בלבד, ללא שינוי התנהגות):**

- `SederTimeRange` / `SederInfo` ב-`types/attendance.type.ts` - מקור-אמת יחיד לגבולות סדר בטפסים/timeline
- איחוד `suggestExit`/`suggestAbsentTo` → `suggestExitFrom` ב-drawer
- `dayReportSlots.ts` - mirror/state/gaps בלבד; `overlaps`/`OccupiedInterval` פנימיים (ללא export)
- **`day-timeline/timelineSegments.ts`** - `computeTimelineSegments` + `TimelineSegment`/`SegmentKind` (נפרד מ-mirror)

**קריטריוני קבלה:**

- [x] כל קריטריוני הקבלה הגלובליים (למטה) רלוונטיים עברו לפני המחיקה
- [x] אין קבצים/imports יתומים
- [x] `npm run build` + lint נקיים

**סטטוס: ✅ הושלם (2026-06-30)**

---

## נדחה / נישא-קדימה (למסמך-פיצ'ר עתידי: עיצוב-מחדש של מודל הנוכחות)

> פריטים שהוכרעו כ**מחוץ-להיקף** של Increments 4-5 ונישאים קדימה. כשייפתח מסמך-פיצ'ר חדש לעיצוב-מחדש של ה-drawer/מודל - **לתת מסמך זה כהקשר** כדי שהפריטים האלה ייתפסו. כולם client-only, בלי שינוי שרת/DB.

### 1. עורך-יחיד פעיל ב-drawer (single-editor invariant) - העיקר

- **מה:** invariant ברמת ה-drawer שפתיחת טופס אחד סוגרת/חוסמת אחרים. כיום שלושה state-ים עצמאיים בלי מתאם: `usePairActions.active` (זוגות), `OnesEditSection.addingNew` (הוספת-אונס), `OnesPeriodCard.isEditing` פר-כרטיס (עריכת-אונס) - אפשר לפתוח כמה טפסים בו-זמנית.
- **למה זה חשוב (צימוד ל-mirror):** ה-`client_mirror` מחושב מול ה-`row` השמור, לא מול טופס-אחר-פתוח-שלא-נשמר. לכן עם שני טפסים פתוחים: השמירה הראשונה עוברת, השנייה חוטפת הפתעת-שרת (במקום הודעת-mirror inline); גם ברירות-המחדל ("פער פנוי") של הטופס השני מתעלמות מהראשון. עורך-יחיד **מחזק רטרואקטיבית את דיוק ה-mirror**.
- **למה לא נחסם עכשיו:** זו לא באג-נכונות - **השרת נשאר רשת-הביטחון** (חוסם ב-409). בנוסף, חלק מהחלון כבר הוקשח: `isRefetching` (= `attendanceQuery.isFetching`) משבית את כפתורי "הוסף תקופה"/"הוסף כניסה" בזמן רענון (5ד). מה שחסר הוא רק החלקת-UX, ששייכת טבעית לעיצוב-מחדש של המודל.
- **קבצים מעורבים (לעתיד):** `usePairActions`, `OnesEditSection.tsx`, `OnesPeriodCard.tsx`, תיאום ב-`AttendanceRowDetailDrawer.tsx`.

### 2. scroll/anchor לאזור האונס מ-pill (Increment 5ב, הוערך-ונדחה)

לבדוק האם לחיצה על pill "אונס" דורשת scroll אוטומטי לאזור האונס אחרי שה-`DayTimeline` + summary דוחקים אותו מתחת לקפל. אם כן - `initialSection: 'ones'` prop ל-`AttendanceRowDetailDrawer`.

### 3. יציבות layout (`min-h`)

`min-h` על אזור ה-timeline מול `keepPreviousData`, כדי למנוע "קפיצת" גובה בהחלפת יום/סדר.

### 4. ממצאים קטנים שנצברו (לא חוסמים)

- **נוסח `BLOCK_FULL_ONES`** ב-`client/src/utils/dayReportSlots.ts`: "אין זמן פנוי לאונס - הנוכחות מכסה את כל הסדר". המילה "הנוכחות" לא מדויקת כשהחוסם הוא דווקא אונס רגיל שמכסה את כל הסדר. לשקול נוסח ניטרלי ("אין זמן פנוי לאונס").
- **שגיאת-חפיפת-זוג נתלית תמיד על `entry_time`** (דורש שינוי-שרת): `OVERLAP_ERROR` / `ONES_OVERLAPS_ATTENDANCE` ב-`server/services/attendance.service.js` מחזירים `fields.entry_time` גם כשהחפיפה בצד היציאה -> ההודעה האדומה מופיעה תחת "שעת כניסה". לא תוקן - חורג מהיקף client-only. ה-mirror כבר מציג הודעה נכונה בזמן-אמת, אז זו שגיאת-fallback נדירה (חלון-stale). אם רוצים - משימת-שרת נפרדת.

---

## סדר ביצוע מומלץ (commit logic)

כל increment = PR נפרד, מבוסס על הקודם.

```
Increment 1a: fix(attendance): AttendanceSummary status-aware          ✅
Increment 1b: feat(attendance): OnesEditSection in detail panel       ✅ (ללא מחיקות)
Increment 1c: refactor(attendance): unify entry points (behavior only) ✅
Increment 2:  feat(attendance): DaySummaryBar + needsHandling + filter
  2.0 done:  style(attendance): triage row colors + focus ring (DataTable.css)
  2.1 done:  feat(attendance): needsHandling helpers + shared predicates (attendanceHelpers)
  2.2 done:  feat(attendance): status tone centralization + StatChip + DaySummaryBar (attendanceStatus, ui/StatChip)
  2.3 done:  feat(attendance): useAttendanceDayView + DaySummaryBar mount (display-only)
  2.4 done:  feat(attendance): needsHandling filter wired in useAttendanceDayView + AttendanceView
Increment 3:  feat(attendance): inline auto-exit fix + ones approve actions   🔵 נדחה ל-TODO עתידי (לא חוסם)
Increment 4a: feat(attendance): dayReportSlots + getReportingState (pure logic)  <- השלב הפעיל הבא
Increment 5ג: feat(attendance): Drawer width prop + Modal->Drawer (Drawer-first)
Increment 4b: feat(attendance): DayTimeline single-lane + compact summary
Increment 5א: feat(attendance): smart form defaults + client_mirror overlap
Increment 6:  chore(attendance): cleanup dead files + detail-modal consolidate + dayReportSlots split ✅

(פירוט שלבי-ביצוע A-F: תכנית-האב increments_4-5_master_plan; הסדר לעיל ממפה A->B->C->D->F)
```

---

## עקרונות קוד (אילוץ קשיח לכל increment)

- **מקור אמת יחיד**: `needsHandling` + predicates (`hasAutoExit`, `hasOnesPendingApproval`, `hasOnesMissingForm`) ב-`attendanceHelpers.ts` - ספירה וסינון. `STATUS_CONFIG` + `TONE_STYLES` + `STATUS_BUCKET` + `SUMMARY_BUCKET_META` ב-`attendanceStatus.ts` - צבעי/תוויות סטטוס וקיבוץ לסרגל. `getAttendanceRowClass` - צביעת שורות (explicit, משתמש ב-predicates משותפים, לא ב-`needsHandling`). `dayReportSlots.ts` - mirror/state/gaps/ברירות-מחדל; `timelineSegments.ts` - חישוב timeline. `SederTimeRange`/`SederInfo` ב-`attendance.type.ts`.
- **קומפוננטה אחת לקובץ**, אפס multi-export ב-JSX files.
- **אין קומפוננטות ארוכות מ-~100 שורות** - מפצלים לתת-רכיבים.
- **שימוש חוזר ב-atoms הקיימים**: `Drawer`, `FormFooter`, `FormError`, `formStyles`, `OnesPeriodCard`, `InlineConfirmDelete`, `BoolIcon`.
- **מחיקות ב-Increment 6** ✅ - קוד מת הוסר; `OnesPeriodCard`/`OnesPeriodForm` ב-`detail-modal/`.
- **lint נקי** בסוף כל increment לפני commit.

---

## קריטריוני קבלה גלובליים (לאחר כל Increments)

- [ ] ספירת "דורש טיפול" = 0 אחרי טיפול בכל חריגי הטריאז' של היום
- [ ] פותחים שורה מורכבת (אונס חלקי + 2 זוגות + אונס נוסף) - ה-timeline מציג הכל בבת אחת
- [x] אין summary סותר בשום סטטוס — Increment 1
- [x] click-through שבועי→יומי + `focusAvreichId` לא נשבר — Increment 2
- [ ] mutations בונוסים (שבועי/חודשי) לא נפגעו
- [x] `needsHandling` הוא הגדרה יחידה לספירה ולסינון - `getAttendanceRowClass` נשאר explicit ועצמאי — Increment 2

**נדחה ל-TODO עתידי (Increment 3 - לא חוסם):**

- [ ] תיקון יציאה אוטומטית: 2 קליקים מרביים ("עד הסוף" = 1 קליק)
- [ ] אישור אונס: 1 קליק מהשורה

**לאחר Increment 6 (מחיקות):**

- [x] `OnesModal.tsx`, `OnesPeriodsList.tsx`, `OnesPeriodRow.tsx` לא קיימים בפרויקט

---

## יומן שינויים


| תאריך      | שלב      | תיאור                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| ---------- | -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 2026-06-21 | תכנון    | תוכנית ראשונית - 5 increments, אפס שינוי API/DB                                                                                                                                                                                                                                                                                                                                                                                                                           |
| 2026-06-21 | תכנון v2 | תיקון 5 בעיות: הפרדת needsHandling מצביעה; helper חישוב אונס; מחיקת onOpenOnes מכל השרשרת; reset מוטציות בסגירה; defer scroll/anchor ל-Increment 5                                                                                                                                                                                                                                                                                                                        |
| 2026-06-21 | 1א       | `computeOnesDurationSeconds` + AttendanceSummary adaptive                                                                                                                                                                                                                                                                                                                                                                                                                 |
| 2026-06-21 | 1ב       | `OnesEditSection` + חיווט ל-detail modal; `closeModal` מאפס מוטציות. **ללא מחיקות**                                                                                                                                                                                                                                                                                                                                                                                       |
| 2026-06-21 | החלטה v3 | כל מחיקות קבצים (1ב.3, 1ג file delete, 1ד move) נדחות ל-Increment 6 - בסוף הפיצ'ר, אחרי אימות. ללא git remote                                                                                                                                                                                                                                                                                                                                                             |
| 2026-06-21 | 1ג       | pill → detail panel; הסרת `openOnes`/`closeOnesModal`/`OnesModal` render. **ללא מחיקת קובץ**                                                                                                                                                                                                                                                                                                                                                                              |
| 2026-06-21 | סגירה 1  | Increment 1 הושלם; ביקורת תכנון-ביצוע; עדכון `PRODUCT.md`                                                                                                                                                                                                                                                                                                                                                                                                                 |
| 2026-06-22 | 2.0      | רענון צבעי שורות ב-`DataTable.css`: מבנה DRY עם custom props, פלטת auto-exit (#fffbeb/#fef3c7), ones-pending רוז רך, focus ring שלא דורס טריאז'. build + lint ירוקים; אימות ויזואלי. **תוקן ב-2.5:** redrawRows בפוקוס/stale                                                                                                                                                                                                                                              |
| 2026-06-23 | 2.1      | `hasAutoExit`/`hasOnesPendingApproval`/`hasOnesMissingForm`/`needsHandling`/`DaySummary`/`computeDaySummary` ב-`attendanceHelpers.ts`; רפקטור `getAttendanceRowClass` ל-predicates משותפים + JSDoc. build + lint ירוקים; אפס שינוי UI                                                                                                                                                                                                                                     |
| 2026-06-23 | 2.2      | ריכוז מקור-אמת ב-`attendanceStatus.ts` (`StatusTone`, `TONE_STYLES`, `STATUS_BUCKET`, `SUMMARY_BUCKET_META`, `statusBadgeClass`); `StatChip` (ui); `DaySummaryBar`. "חסר" בסרגל=אדום. build + lint ירוקים; אימות ויזואלי badges אושר                                                                                                                                                                                                                                      |
| 2026-06-23 | 2.3      | `useAttendanceDayView` hook (summary + visibleData); מאונט `DaySummaryBar` מעל `AttendanceTable` ב-`AttendanceView` (display-only, טוגל no-op). build + lint ירוקים; אימות ידני אושר                                                                                                                                                                                                                                                                                      |
| 2026-06-23 | 2.4      | סינון "דורש טיפול" פעיל: `showOnlyNeedsHandling` + `visibleData` מסונן ב-`useAttendanceDayView`; חיווט `isFiltered`/`onToggleFilter` ב-`AttendanceView`. אותו `needsHandling` לספירה ולסינון. build + lint ירוקים; אימות ידני אושר. **נדחה ל-2.5:** reset, filterActive, 0-תוצאות, redrawRows                                                                                                                                                                             |
| 2026-06-23 | 2.5      | **סינון מבוטל** (לא מושעה): איפוס בזמן רנדר על החלפת סדר/תאריך + ביטול על הגעת `focusAvreichId` (`useAttendanceDayView`, חתימה מורחבת). פאנל 0-תוצאות + "הצג הכל" ב-`AttendanceView`. **הסרת flash:** `useAgGridFlashFocus` → `useAgGridScrollToRow` (scroll בלבד; הקובץ הישן נמחק). **תיקון stale row-class:** `redrawRows()` על `[data, focusAvreichId]` (מכסה `keepPreviousData` placeholder→אמיתי + recolor אחרי מוטציה + טבעת). build + lint ירוקים; אימות ידני אושר |
| 2026-06-23 | החלטה    | **Increment 3 (פעולות inline) נדחה ל-TODO עתידי** - קיצור-דרך בלבד, לא יכולת חסרה (הכל אפשרי מה-panel המאוחד של Increment 1). עצמאי - אינו חוסם את Increments 4-6 (Increment 5 תלוי ב-`firstFreeGap` מ-Increment 4, לא מ-3). עודכנו: טבלת סטטוס, In/Out Scope, כותרת+סטטוס Increment 3, קריטריונים גלובליים (2 הועברו ל-TODO עתידי), סדר commit. השלב הפעיל הבא = Increment 4 (`DayTimeline`) |
| 2026-06-23 | סגירה 2  | Increment 2 הושלם; כל קריטריוני הקבלה ✅; `PRODUCT.md` + feature doc עודכנו                                                                                                                                                                                                                                                                                                                                                                                                |
| 2026-06-23 | docs     | סנכרון תיעוד למצב קיים: תיקון bullet 2א (needsHandling); קריטריונים גלובליים click-through + needsHandling ✅; `PRODUCT.md` - איפוס סינון ב-render-time (לא effects)                                                                                                                                                                                                                                                                                                        |
| 2026-06-25 | תכנון 4-5 | ננעלו החלטות ה-UX ל-Increments 4-5 וסונכרן המסמך: timeline **נתיב יחיד מקוטע** (מבטל דו-מסלולי), צבעים מ-`TONE_STYLES`, auto-exit רסיס אמבר תמיד-גלוי + פער אפור, קו "עכשיו" מותנה, כניסה פתוחה תופסת עד סוף-סדר. **Drawer-first**: מעבר ל-Drawer **600px** משמאל (`width` prop, default 420) מקדים את ה-timeline; summary קומפקטי. **שיקוף חפיפה `client_mirror`** (inline + שמירה מושבתת; אסור לחסום שמירה שהשרת היה מקבל). סימון "מוצע" = tint שנמחק בעריכה. בוטל כלל `<480px hide timeline`. נוספה סמנטיקת דומיין (`getReportingState`, כלל הכניסה הפתוחה). שלבי-ביצוע A-F בתכנית-האב `increments_4-5_master_plan` |
| 2026-06-25 | סגירה 4 (שלב C) | **Increment 4 (`DayTimeline`) הושלם** - שלב C בתכנית-האב (`stage-c` → completed). נבנה ב-3 תת-שלבים: C1 פס סטטי RTL (flex, `min-width`, פערים-סופגים), C2 שכבה תלוית-זמן (פיצול כניסה-פתוחה נצפה/ממתין דרך `displaySegments.ts` הטהור, קו "עכשיו" מותנה לכניסה-פתוחה-חיה, רסיס auto-exit אמבר), C3 צמצום `AttendanceSummary` לשורת-מטריקות + "עדיין בפנים - חסרה יציאה". 5 קבצים תחת `day-timeline/` + `hasOpenEntry`/`secondsToHM` כעזרי מקור-אמת. תוקן באג centering של ה-overlays ב-RTL (`translate-x-1/2` חיובי). build + lint ירוקים; אימות ידני אושר. הסנכרון העמוק של טקסט-העיצוב (דו-מסלולי, `<480px`) נותר ל-stage F |
| 2026-06-30 | סגירה 5 (שלב E) | **Increment 5 הושלם** - שלב E בתכנית-האב (`stage-e` → completed). בוצע ב-7 שלבים (תכנית `ones_mirror_merged`): ליבה טהורה (`validatePairCandidate`/`validateOnesCandidate`/`deriveOnesType`), **פישוט טופס האונס** (`ones_type` נגזר מהטווח, ה-toggle הוסר, שני שדות תמיד גלויים), שיקוף-חפיפה `client_mirror` לזוג ולאונס (inline + שמירה מושבתת, הוספה+עריכה, `mode:'onChange'`), **איחוד צנרת האונס** ל-`useOnesActions` (`useOnesPeriodActions` נמחק), `suggestAbsentTo` ריאקטיבי + הקשחת `isRefetching`. **נדחה למסמך-עיצוב-מחדש עתידי:** עורך-יחיד פעיל (single-editor invariant / שלב G), scroll-to-ones מ-pill, יציבות-layout `min-h` (ראה סעיף "נדחה / נישא-קדימה"). build + lint ירוקים; בדיקת-mirror ידנית אושרה |
| 2026-06-30 | סגירה 6 | **Increment 6 הושלם** - מחיקת `OnesModal`/`OnesPeriodsList`/`OnesPeriodRow` + תיקיית `ones-modal/`; `OnesPeriodCard`/`OnesPeriodForm` → `detail-modal/` (לא `ones/`); rename → `AttendanceRowDetailDrawer`; `SederTimeRange`/`SederInfo`; `suggestExitFrom`; פיצול `timelineSegments.ts` מ-`dayReportSlots`; unexport `overlaps`/`OccupiedInterval`. build ירוק; אפס שינוי API/UI |


