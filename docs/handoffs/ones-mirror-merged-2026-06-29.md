> הוראה ל-agent: זהו הקשר-המשך מתוך שיחה קודמת. קרא את הקובץ במלואו, הפנם אותו כהקשר חי לכל אורך השיחה, והמשך מ"הצעד הבא" שמופיע למטה - בלי לשאול את המשתמש על מה דיברנו ובלי לחזור על דיונים שכבר הוכרעו. אם משהו מתנגש עם המצב הנוכחי של הקוד - ציין זאת לפני שתמשיך.

# סיכום-המשכיות

## נושא

ביצוע תכנית **Ones mirror merged** - שיקוף-חפיפה client-side לטאב הנוכחות היומי, פישוט טופס האונס (גזירת `ones_type` מהטווח), איחוד צנרת-פעולות האונס, ועורך-יחיד ב-drawer. הכל client-only, בלי שרת/DB.

## מצב נוכחי

**שלבים 1-4 הושלמו.** build+lint ירוקים בכל שלב. התכנית המלאה: `.cursor/plans/ones_mirror_merged_2d4cbad1.plan.md` (todos מעודכנים).

**הצעד הבא המיידי:** **שלב 5 - שיקוף-חפיפה ל-`OnesPeriodForm`** (E3). דפוס סימטרי לשלב 3 (`PairForm`): `checkOnesConflict` + `excludeOnesId` מההורה, חישוב מ-`watch(absent_from/absent_to)`, הודעה מתחת ל-`absent_from`, השבתת "שמור" דרך `FormFooter.disabled`. קבצים: `OnesPeriodForm.tsx`, `OnesEditSection.tsx`, `OnesPeriodCard.tsx`, וחיווט checker ב-`AttendanceRowDetailModal`.

## החלטות שהתקבלו

1. **כלל-הברזל:** שיקוף-הלקוח **זהה לשרת או מתירני ממנו - לעולם לא קפדני יותר**. השרת נשאר רשת-הביטחון.

2. **שלב 1 - ליבה טהורה ב-`dayReportSlots.ts` בלבד:** `OccupiedInterval` עם `{kind,id}`; `findOverlapConflict` משותף; `validatePairCandidate` / `validateOnesCandidate`; `deriveOnesType` (`regular` = כיסוי-מלא של גבולות-הסדר). בלי React, בלי UI.

3. **שלב 2 - פישוט טופס האונס:** הסרת `OnesTypeToggle` ו-`computeExistingOnesType`; `absent_from`/`absent_to` **תמיד גלויים**; `ones_type` נגזר ב-submit דרך `deriveOnesType`; תווית-חיווי חיה ("ייסומן כ: היעדרות מלאה / חלקי"); הסרת ענף "אברך מסומן כהיעדרות מלאה - מחק קודם" (כיסוי-מלא חוסם דרך `canReportOnes=false`).

4. **שלב 3 - שיקוף ל-`PairForm`:** ההורה (`AttendanceRowDetailModal`) בונה `checkPairConflict` שעוטף `validatePairCandidate`. חיווט דרך `PairsList`/`PairRow`. הודעת חפיפה כערך נגזר מ-`watch` (לא `setError` של RHF). `FormFooter` קיבל prop `disabled`. נוספו ולידציות גבולות-סדר ב-RHF.

5. **שלב 4 - `useOnesActions` (גישה A):** hook חדש כבעלים-יחיד של 3 mutations, חושף `create`/`update`/`delete` + `status.*.isPending`. **בידוד-שגיאות נשאר מקומי** (try/catch ב-`OnesEditSection` לטופס-הוספה, inline ב-`OnesPeriodCard` לעריכה+כפתורי-כרטיס) - כדי לא לדלוף שגיאות בין כרטיסים פתוחים במקביל. נמחק `useOnesPeriodActions.ts`. הוסר `createError` הגלובלי מ-`useAttendancePage`.

6. **ממצאים לא-חוסמים** נרשמים בסוף התכנית (סעיף "ממצאים לבדיקה לפני סגירת התכנית") - לטיפול רק בשלב 7, לא תוך-כדי השלבים.

7. **פרוטוקול stage-kickoff:** לשלבים מתוך plan - פתיחה + שער-אישור לפני ביצוע. המשתמש אישר ביצוע ישיר (ללא kickoff) לשלבים 2-4.

## התלבטויות ומה שנדחה

| אלטרנטיבה | למה נדחתה |
|---|---|
| **גישה B לשלב 4** - שגיאת-טופס מ-`status.*.error` של ה-hook | דליפת שגיאות בין כרטיסים כששני טפסי-עריכה פתוחים במקביל (אין invariant של טופס-יחיד עד שלב 6). המשתמש בחר **גישה A** |
| **הקדמת שלב 6 לפני שלב 4** | נדחה - המשתמש בחר גישה A במקום |
| **פיצול שלב 1 לשני שלבים** | נדחה - קובץ יחיד, אפס סיכון, אין תועלת |
| **הודעת חפיפה ב-`PairForm` דרך `setError` של RHF** | נדחה - מתערבב עם שגיאות-שרת; ערך נגזר + אלמנט הודעה נפרד |
| **רשימת-תפוסה שנייה ל-mirror** | נדחה - מפרה מקור-אמת אחד; `occupiedIntervals` מתויג משרת גם פערים וגם mirror |

## שאלות פתוחות

- **שלב 5** - טרם בוצע (הבא בתור).
- **שלב 6** - עורך-יחיד ב-drawer (`usePairActions.active` / `OnesEditSection.addingNew` / `OnesPeriodCard.isEditing`). יחזק את דיוק ה-mirror ויסגור את חלון-הדליפה שגישה B הייתה פותרת.
- **שלב 7** - סנכרון מסמכים + ממצאים לבדיקה + אישור מחיקת שני קבצי-המקור של התכנית.
- **ממצאים לפני סגירה:** נוסח `BLOCK_FULL_ONES`; `OnesModal.tsx` legacy עם `createError` כ-prop.

## קבצים / אזורי-קוד רלוונטיים

**תכנית:**
- `.cursor/plans/ones_mirror_merged_2d4cbad1.plan.md` - מקור-האמת לשלבים ו-todos

**ליבה (שלב 1):**
- `client/src/utils/dayReportSlots.ts` - `validatePairCandidate`, `validateOnesCandidate`, `deriveOnesType`, `OverlapConflict`, `OccupiedInterval`

**טופס אונס (שלב 2):**
- `client/src/components/attendance/ones-modal/OnesPeriodForm.tsx`
- `client/src/components/attendance/ones-modal/OnesPeriodCard.tsx`
- `client/src/components/attendance/detail-modal/OnesEditSection.tsx`
- נמחק: `OnesTypeToggle.tsx`, `computeExistingOnesType` מ-`attendanceHelpers.ts`

**שיקוף זוגות (שלב 3):**
- `client/src/components/attendance/detail-modal/PairForm.tsx`
- `client/src/components/attendance/detail-modal/PairRow.tsx`
- `client/src/components/attendance/detail-modal/PairsList.tsx`
- `client/src/components/attendance/AttendanceRowDetailModal.tsx` - `checkPairConflict`
- `client/src/components/ui/FormFooter.tsx` - prop `disabled`

**צנרת אונס (שלב 4):**
- `client/src/hooks/useOnesActions.ts` - **חדש**
- `client/src/hooks/useAttendancePage.ts`
- `client/src/pages/AttendancePage.tsx`
- נמחק: `client/src/hooks/useOnesPeriodActions.ts`

**לשלב 5 (טרם נגע):**
- `OnesPeriodForm.tsx` - להוסיף `checkOnesConflict`, `excludeOnesId`, conflict message, `disabled`
- `AttendanceRowDetailModal.tsx` - `checkOnesConflict` (עוטף `validateOnesCandidate`)
- `OnesEditSection.tsx`, `OnesPeriodCard.tsx` - חיווט props

**דפוס לחיקוי משלב 3:**
```typescript
// AttendanceRowDetailModal - דוגמה קיימת לזוגות
const checkPairConflict = (entryTime, exitTime, excludeEntryId?) =>
  entryTime ? validatePairCandidate(row, bounds, timeToSeconds(entryTime), exitTime ? timeToSeconds(exitTime) : null, excludeEntryId ?? null) : null
// לשלב 5: checkOnesConflict סימטרי עם validateOnesCandidate
```

## הכיוון להמשך

1. **שלב 5** - שיקוף-חפיפה ל-`OnesPeriodForm` (סימטרי לשלב 3). בדיקה: הוספה/עריכת אונס חופף -> הודעה מתחת ל-`absent_from` + "שמור" מושבת; מתירני-או-זהה לשרת.
2. **שלב 6** - invariant עורך-יחיד ב-drawer.
3. **שלב 7** - עדכון מסמכים + סקירת "ממצאים לבדיקה".
4. **לא לערוך** `*.plan.md` מעבר לעדכון todos/status (אלא אם המשתמש מאשר במפורש לשלב 7).
5. **לא לגעת** בשרת/DB/טלפון - הכל client-only.

## בדיקות ידניות שכבר בוצעו (שלבים 2-4)

- **שלב 2:** גזירת regular/partial מהטווח; toggle הוסר; תווית-חיווי חיה.
- **שלב 3:** חפיפת זוג -> הודעה + השבתת שמירה; excludeEntryId בעריכה; גבולות-סדר.
- **שלב 4:** אפס-רגרסיה - כל פעולות האונס + בידוד שגיאות פר-כרטיס.
