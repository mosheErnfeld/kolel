---
name: attendance 3d alignment
overview: "יישור אונס↔נוכחות ב-drawer (שלב 3d) ✅ הושלם: 3d-1 ✅ (כרטיס+מקפים+מבנה/חץ), 3d-2 ✅ (חילוץ חלקים חוצי-חתך), 3d-3 ✅ (מיקוד באנר-החפיפה - side במקור-האמת), 3d-doc ✅ (מסמך-הפיצ'ר עודכן 2026-07-12). client-only, בלי שינוי-API."
todos:
  - id: 3d-1
    content: "3d-1 ✅: יישור OnesPeriodCard ל-PairRow (מכולה/מבנה/חץ/משך/tooltip/font) + מקפים + מחיקת formatOnesTimeRange - קוד בוצע, ממתין לאישור ויזואלי"
    status: completed
  - id: 3d-2
    content: "3d-2 ✅: חילוץ ConflictBanner + NoteField + useFormServerErrors + useReactiveSuggestion + suggestClass מ-PairForm/OnesPeriodForm (refactor טהור) - כל הקבצים קיימים ובשימוש בשני הטפסים"
    status: completed
  - id: 3d-3
    content: "3d-3 ✅: מיקוד ConflictBanner לכניסה/יציאה - side מחושב במקור-האמת (findOverlapConflict) ולא ב-props. פירוט ב-attendance_3d3_conflict_side_564387e6.plan.md"
    status: completed
  - id: 3d-doc
    content: "3d-doc ✅: עודכן attendance-modal-redesign.md (2026-07-12) - שלב 3 סומן הושלם, סעיף-3d נכתב-מחדש כהושלם, השאלות-הפתוחות הומרו להכרעות, נוספה רשומת-יומן. אין שינוי-API → project-overview.mdc לא נגע."
    status: completed
isProject: false
---

# שלב 3d - יישור אונס↔נוכחות (client-only)

מפוצל לשלושה תת-שלבים עצמאיים-ובטוחים, לפי הסדר המומלץ. המערכת עובדת תקין אחרי כל אחד.
אין שינוי-API, כלל-החפיפה בשרת לא נגע, single-editor invariant נשמר.

**מדיניות תיעוד:** [`attendance-modal-redesign.md`](docs/features/attendance-modal-redesign.md) מתעדכן **רק אחרי סיום כל 3d** (לא אחרי כל תת-שלב). עד אז - קובץ-תכנית זה הוא מקור-האמת לסטטוס.

## סטטוס נוכחי

| תת-שלב | סטטוס | הערה |
|---|---|---|
| 3d-1 יישור-כרטיס + מקפים | ✅ הושלם בקוד | ממתין לאישור ויזואלי של המשתמש; פירוט ב-[attendance_3d1_card_alignment_aabedbde.plan.md](attendance_3d1_card_alignment_aabedbde.plan.md) |
| 3d-2 חילוץ חוצה-חתך | ✅ הושלם בקוד | `ConflictBanner`/`NoteField`/`useFormServerErrors`/`useReactiveSuggestion`/`suggestField` חולצו ובשימוש בשני הטפסים |
| 3d-3 מיקוד באנר-חפיפה | ✅ הושלם בקוד | `side` מחושב ב-`findOverlapConflict`; אימות-3-שכבות עבר; פירוט ב-[attendance_3d3_conflict_side_564387e6.plan.md](attendance_3d3_conflict_side_564387e6.plan.md) |
| 3d-doc עדכון מסמך-פיצ'ר | ✅ הושלם | עודכן `attendance-modal-redesign.md` (2026-07-12); אין שינוי-API → `project-overview.mdc` לא נגע |

## 3d-1 - יישור-כרטיס + מקפים ✅ הושלם בקוד

יישור `OnesPeriodCard` ל-`PairRow` כך ששני הכרטיסים נקראים כאותו אובייקט. בוצע + follow-up מבני אחרי ביקורת.

**מה בוצע:**
- מכולה `rounded-lg ... px-3 py-2.5`; עיגול `h-7 w-7` + `font-semibold`.
- מבנה כמו הזוג: עיגול בעמודה נפרדת → עמודת-טקסט → כפתורים (`gap-3` / `items-center`).
- טווח-שעות עם חץ `←` + `font-medium` + רווחים (כמו `PairRow`); גם ל-`regular` - **בלי** תווית "כל הסדר".
- שורת-משך + tooltip; חישוב משך-גולמי (גם ל-`rejected`).
- tooltip-זמן מדויק (`formatHMS`).
- מקפים: כותרת Drawer + placeholder `'ללא'` ב-`PairRow`.
- `formatOnesTimeRange` נמחק (קוד מת); עודכן אזכור ב-`client.mdc`.

**הכרעות שסוכמו ב-3d-1:**
- משך לאונס-`rejected`: תמיד משך-גולמי לתצוגה (לא הסתרה / לא 0 מ-`computeOnesDurationSeconds`).
- תבנית שעות: חץ עם רווחים כמו הזוג (לא מקף צמוד).
- `regular`: רק טווח עם חץ; העיגול מסמן את הסוג.
- en-dash ב-`formatWeekLabel` / StatusCell / WeeklyMatrix / BonusInputCell - מחוץ להיקף.

## 3d-2 - חילוץ החלקים חוצי-החתך (refactor טהור, בלי שינוי-התנהגות) ✅ הושלם בקוד

הכפילות מילה-במילה בין [`PairForm.tsx`](client/src/components/attendance/detail-modal/PairForm.tsx) ל-[`OnesPeriodForm.tsx`](client/src/components/attendance/detail-modal/OnesPeriodForm.tsx). **חילוץ, לא god-component** - שני הטפסים נשארים wrappers דקים עם השדות הייחודיים להם. לחלץ ל-`detail-modal/`:

- **`ConflictBanner.tsx`** - מקבל `conflict: OverlapConflict | null`, מרנדר את באנר-הסכנה. מאחד את בלוק-הבאנר הכפול (`PairForm` / `OnesPeriodForm`) + לוגיקת `conflictMessage` (מסר גנרי לפי `conflict.kind`). ב-3d-2 שומר על ההודעה הגנרית הקיימת (בלי מיקוד עדיין).
- **`NoteField.tsx`** - textarea ממותג ידידותי-לטקסט-ארוך (`formInputClass` + `resize-y`), עוטף `FormField`. מחליף את ה-textarea ב-`PairForm` (`note`) וב-`OnesPeriodForm` (`reason`). זהו גם הרכיב ש-5c ישתמש בו.
- **hook משותף** ב-`hooks/` - `useFormServerErrors(error, setError, fields)` שמחליף את שני ה-`useEffect` של `error.fields → setError`. ניתן לאחד עם ה-hook את ההצעה-הריאקטיבית של השדה-השני (`suggestExit`/`suggestAbsentTo`) - אותה תבנית `dirtyFields`+`setValue`.
- **קבוע+helper משותפים:** `SUGGEST_TINT_CLASS` + `suggestClass` (כפולים בשני הקבצים) → למקור-אמת אחד.

קריטריון: `git diff` של ההתנהגות = אפס; רק הרכבה-מחדש. build+lint+type-check ירוקים.

## 3d-3 - מיקוד באנר-החפיפה לכניסה/יציאה (שינוי-התנהגות מבודד, client-only) ✅ הושלם בקוד

מיישם את ממצא 3.1 **בלקוח בלבד** (השרת נשאר ממוסך P3). פירוט מלא: [`attendance_3d3_conflict_side_564387e6.plan.md`](attendance_3d3_conflict_side_564387e6.plan.md).

**שינוי-כיוון מהסקיצה (חריגה מוצדקת, לא מה-rules):** במקום להעביר `candidateStartSec`/`endSec` כ-props ל-`ConflictBanner` ולחשב שם - הצד מחושב **במקור-האמת עצמו**, בתוך `findOverlapConflict` ([`dayReportSlots.ts`](client/src/utils/dayReportSlots.ts)), שם קיים המידע המדויק (כולל fallback של כניסה-פתוחה→סוף-סדר). כך נמנע שכפול-לוגיקה ודריפט, ו-`ConflictBanner`/הטפסים/הדראוור לא משתנים בחוזה - הם רק מעבירים `conflict` שכעת מכיל `side`.

**מה בוצע:**
- `OverlapConflict` קיבל שדה `side: 'start' | 'end' | null`.
- פונקציה טהורה פרטית `resolveConflictSide(candidate, occupied)` + עדכון ה-`return` היחיד ב-`findOverlapConflict` (נקודת-הבנייה היחידה).
  - המועמד מתחיל בתוך הפריט-החופף → `'start'` (החפיפה **בכניסה/משעה**).
  - המועמד מסתיים בתוך הפריט-החופף → `'end'` (החפיפה **ביציאה/עד-שעה**).
  - בליעה (הכלה בשני הכיוונים) → `null`, הודעה גנרית ללא-צד (ראו הכרעה).
- `ConflictBanner` מוסיף סיומת להודעה: `" - בתחילת הטווח"` / `" - בסוף הטווח"` (ניסוח גנרי לשני הטפסים).
- **diff מוגבל ל-2 קבצים** (`dayReportSlots.ts`, `ConflictBanner.tsx`); build+lint ירוקים; smoke ידני אושר.

## הכרעות (סגורות / פתוחות)

**סגורות (3d-1):**
- placeholder ריק ב-`PairRow`: `'ללא'` (בוצע).
- משך ל-`rejected`: גולמי לתצוגה (בוצע).
- תבנית שעות באונס: חץ כמו הזוג; `regular` בלי "כל הסדר" (בוצע).

**סגורות מראש (ל-3d-2/3d-3):**
- **מקרה-בליעה בבאנר:** הודעה גנרית ניטרלית-צד ("הטווח מכיל תקופת אונס/נוכחות קיימת") - כי אין קצה יחיד להאשים.
- **גבול איחוד-הטפסים:** חילוץ בלבד (banner/note/hook/helper). שני הטפסים נשארים נפרדים עם השדות הייחודיים - לא נגזרת קומפוננטת-טופס אחת.

## קריטריוני-קבלה (לכל 3d)

- כרטיס-אונס וכרטיס-זוג זהים ויזואלית (מכולה/מבנה/חץ/גודל-עיגול/משך/tooltip/font) - **3d-1**.
- טפסי הזוג/אונס חולקים את `ConflictBanner`/`NoteField`/hook; שניהם wrappers דקים - **3d-2**.
- הבאנר מציין אם החפיפה בכניסה או ביציאה - **3d-3**.
- אין מקף-ארוך בקבצים שנגעו; build+lint+type-check ירוקים; single-editor invariant נשמר.

## אחרי השלמת כל 3d

- לעדכן את סטטוס 3d ל-✅ ואת יומן-השינויים ב-[`attendance-modal-redesign.md`](docs/features/attendance-modal-redesign.md) (רק אחרי אישור מפורש; כולל את כל ההכרעות מ-3d-1/2/3).
- אין שינוי-API → אין עדכון ל-`project-overview.mdc`.
