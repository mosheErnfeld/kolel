> הוראה ל-agent: זהו הקשר-המשך מתוך שיחה קודמת. קרא את הקובץ במלואו, הפנם אותו כהקשר חי לכל אורך השיחה, והמשך מ"הצעד הבא" שמופיע למטה - בלי לשאול את המשתמש על מה דיברנו ובלי לחזור על דיונים שכבר הוכרעו. אם משהו מתנגש עם המצב הנוכחי של הקוד - ציין זאת לפני שתמשיך.

# הקשר-המשך: בדיקה ממוקדת לקראת עיצוב-מחדש של מודל הנוכחות

## נושא

סיימנו את הפיצ'ר `attendance-daily-redesign` (6 increments, client-only, הכל ✅). עכשיו פותחים סבב חדש שמטרתו עיצוב-מחדש/שיפור של מודל הנוכחות (ה-`AttendanceRowDetailDrawer`). הצעד הראשון בסבב הזה - שעליו נועד הקשר-ההמשך הזה - הוא **בדיקה ממוקדת (read-only)** של דומיין הנוכחות, שתזין את מסמך-הפיצ'ר של העיצוב-מחדש.

## סוג השיחה

חידוד-תכנית (טרום-תכנון). בשיחה הקודמת לא נכתב קוד ולא נוצרה תכנית-ביצוע - רק הוכרעו מבנה-העבודה וסדר-הצעדים.

## מצב נוכחי + הצעד הבא

- כל ההכרעות לגבי **איך** ניגשים לסבב החדש כבר נסגרו (ראה "החלטות שהתקבלו").
- **לא** בוצעה עדיין שום בדיקה ולא נכתב קוד.
- **הצעד הבא המיידי (זו המשימה של השיחה החדשה):** להריץ את **הבדיקה הממוקדת read-only** המתוארת בסעיף "מפרט הבדיקה" למטה, ולהפיק **רשימת-ממצאים מדורגת**. אסור לכתוב/לתקן קוד בשלב הזה - רק מיפוי ודיווח. הממצאים האלה ייכנסו אחר כך כסעיף "מצב נוכחי / ממצאים" בתוך מסמך-הפיצ'ר היחיד של העיצוב-מחדש.

## החלטות שהתקבלו (כולל rationale)

1. **בדיקה לפני תכנון.** מריצים בדיקה מקיפה-אך-ממוקדת *לפני* תכנון העיצוב-מחדש, כי אי-אפשר לתכנן עיצוב-מחדש טוב בלי לדעת על איזו תשתית הוא יושב (כפילות-לוגיקה, עקביות שגיאות, שדות API לא-בשימוש וכו' משפיעים ישירות על מה שהמודל יכול/צריך להציג).

2. **מסמך-פיצ'ר יחיד, client-first אבל לא client-only.** לא שני מסמכים נפרדים ולא מסמך-בדיקה נפרד. מסמך אחד (שם מוצע: `docs/features/attendance-modal-redesign.md`):
   - הציר המרכזי = client + UX/UI (העיצוב והאפשרויות החדשות).
   - **מסלול-שרת אופט-אין**: כשממצא מהבדיקה או יכולת-חדשה מצדיקים שיפור/ייעול בשרת - **עדיף לעשות זאת במקביל** ולא לדחות למסמך נפרד. `feature-workflow` תומך דרך phases (DB → Server → Client → UX), כולל שלב-DB עם SQL ב-phpMyAdmin אם יידרש.
   - **גארדרייל:** שינוי-שרת נכנס רק כשהוא משרת את העיצוב/היכולת - לא "אופטימיזציה כללית" שמרחיבה scope. כל שינוי-שרת = phase נפרד עם קריטריוני-קבלה משלו.

3. **תוצר הבדיקה חי בתוך מסמך העיצוב-מחדש** (סעיף "מצב נוכחי / ממצאים"), ומשם מזין את Phase 0 (Intake) ואז Phase 1 (Master Plan).

4. **עדיפות המשתמש:** ה-UI/UX הוא העיקר. השרת "עובד טוב", אבל המשתמש מעריך שאפשר ועדיף לשפר/לייעל אותו. לכן השרת = מסלול-משני, לא חוסם.

5. **אזהרה שהוסכמה:** עיצוב-מחדש ויזואלי על הנתונים הקיימים = client-only. ברגע שמבקשים **יכולת חדשה** שהשרת לא מספק - זה גורר עבודת-שרת/API/DB. לכן ב-Phase 0 צריך להפריד מוקדם בין "עיצוב-מחדש של הקיים" לבין "יכולות חדשות".

## התלבטויות ומה שנדחה

- **כמה מסמכים?** נשקלו: (א) מסמך אחד לכל-הארבעה, (ב) שני מסמכים (alignment-שרת + עיצוב), (ג) מסמך-עיצוב יחיד שמותר לו לגעת בשרת. **נבחר (ג)** - כי נושא 4 (ביקורת-איכות) הוא אודיט ולא פיצ'ר, נושא 3 (ריכוז דברים שנדחו) הוא איסוף-backlog ולא פיצ'ר, ונושא 1 (שרת) הוא מסלול-משני שמשרת את העיצוב - אז אין טעם במסמך נפרד שיכביד.
- **סדר העבודה.** בתחילה הוצע alignment-שרת לפני עיצוב. **נדחה** לטובת עיצוב-first, כי השרת עובד והסבב הקודם נבנה client-only כך שהלקוח כבר מותאם לחוזה הקיים - הסיכון נמוך, ואין סיבה לחסום את העיצוב מאחורי בדיקת-שרת. הפשרה: בדיקה ממוקדת קודם, אבל מיודעת ומהירה.
- **בדיקה רחבה מול ממוקדת.** הוכרע: **ממוקדת לדומיין הנוכחות בלבד** (לא אודיט של כל הפרויקט), read-only, פלט = ממצאים מדורגים ולא תיקונים.

## ארבעת הנושאים המקוריים שהמשתמש העלה (להקשר)

1. בדיקת שרת/DB + React-Query/API והתאמתם לשינויי-הלקוח (שפר/ייעל/בנה-מחדש/מחק כדי שיתאימו).
2. עיצוב-מחדש/שיפור-עיצוב של המודל עצמו - **העיקר למשתמש**.
3. ריכוז דברים שנדחו ולא מומשו, ולראות איך מתקדמים.
4. ווידוא שמה שנעשה תקין ובסטנדרטים גבוהים.

מיפוי: 4 = אודיט (חלק מהבדיקה), 3 = backlog (ראה סעיף למטה), 1 = מסלול-שרת בתוך מסמך-העיצוב, 2 = הציר המרכזי.

## מפרט הבדיקה (מה להריץ בשיחה החדשה)

read-only בלבד. ממוקד ב-`attendance` / `ones` / `bonus-reports`. הפלט: רשימת-ממצאים מדורגת - לכל ממצא: **מה**, **חומרה**, ו**client-only או דורש-שרת**.

מה לבחון:

1. **כפילות-לוגיקה לקוח↔שרת (הממצא הכי בעל-ערך):** האם ה-`client_mirror` וה-state-machine בלקוח משכפלים את לוגיקת-השרת, וכמה זה מסתכן ב-drift. מול:
   - לקוח: `client/src/utils/dayReportSlots.ts` (`getReportingState`, `validatePairCandidate`, `validateOnesCandidate`, `computeSuggestedExit`, `suggestedEntryDefault`, `suggestedOnesDefault`, `deriveOnesType`) ו-`client/src/components/attendance/day-timeline/timelineSegments.ts` (`computeTimelineSegments`).
   - שרת: `server/services/attendance.service.js` (`assertOnesInvariants`, `checkOverlap`, `checkAttendanceOnesOverlap`, חישוב הסטטוסים). הערה: לוגיקת ה-ones יושבת בתוך `attendance.service.js` (אין `ones.service.js` נפרד).
   - ההסכמה הקיימת (מהמסמך הישן): "השרת = רשת ביטחון; הלקוח משקף". השאלה: האם השיקוף הזה מתועד ומוסכם, או drift מסוכן.
2. **יעילות שאילתות (DB):** N+1, over-fetching, שדות שהשרת מחזיר ואף אחד לא צורך, אינדקסים חסרים. מול `server/repositories/attendance.repository.js` ו-`server/repositories/bonus.repository.js`.
3. **עקביות שגיאות API:** במיוחד הבאג המתועד - `OVERLAP_ERROR` / `ONES_OVERLAPS_ATTENDANCE` ב-`attendance.service.js` מחזירים `fields.entry_time` גם כשהחפיפה בצד היציאה (ההודעה האדומה תמיד תחת "שעת כניסה").
4. **שכבת React Query בלקוח:** `client/src/react-query/attendance/` (`attendance.queries.ts`, `attendance.mutations.ts`, `attendance.keys.ts`, `index.ts`) ו-`client/src/react-query/bonus/`. לבדוק: invalidation עודף/חסר, `keepPreviousData`, `isFetching`/`isRefetching`, עקביות query-keys.
5. **איכות הקוד שנבנה בסבב הקודם (נושא 4):** מקור-אמת אחד, אפס כפילות/קוד-מת, קומפוננטות לא ארוכות מ-~100 שורות, טיפוסים. מול `AttendanceRowDetailDrawer.tsx`, `detail-modal/*`, `day-timeline/*`, `hooks/usePairActions.ts`, `hooks/useOnesActions.ts`, `hooks/useAttendanceDayView.ts`.

## Backlog - דברים שנדחו (נושא 3)

מתועדים כבר בסעיף "נדחה / נישא-קדימה" שב-`docs/features/attendance-daily-redesign.md` (סביב שורה 715). יש לשאוב משם ולשבץ כל פריט לפיצ'ר הנכון:

1. **עורך-יחיד פעיל ב-drawer (single-editor invariant) - העיקר.** כיום שלושה state-ים עצמאיים בלי תיאום: `usePairActions.active`, `OnesEditSection.addingNew`, `OnesPeriodCard.isEditing` פר-כרטיס. אפשר לפתוח כמה טפסים יחד, וזה מחליש את דיוק ה-`client_mirror` (מחושב מול ה-row השמור, לא מול טופס-אחר-פתוח). client-only, שייך לעיצוב.
2. **scroll/anchor לאזור האונס מ-pill** (`initialSection: 'ones'` prop ל-drawer) - הוערך ונדחה.
3. **יציבות layout (`min-h`)** על אזור ה-timeline מול `keepPreviousData` (מניעת קפיצת-גובה בהחלפת יום/סדר).
4. **נוסח `BLOCK_FULL_ONES`** ב-`dayReportSlots.ts` - "הנוכחות מכסה את כל הסדר" לא מדויק כשהחוסם הוא אונס רגיל.
5. **שגיאת-חפיפת-זוג שנתלית תמיד על `entry_time`** - דורש שינוי-שרת (ראה מפרט הבדיקה סעיף 3).

## שאלות פתוחות (לטיפול ב-Phase 0 Intake, אחרי הבדיקה)

- מה ספציפית מפריע למשתמש בעיצוב הנוכחי של המודל.
- אילו "אפשרויות אחרות"/יכולות חדשות המשתמש רוצה להוסיף (ולסמן מי client-only ומי דורשת שרת).
- סף-החומרה שלפיו ממצא-שרת ייכנס לטיפול במקביל לעיצוב מול יידחה ל-backlog.

## קבצים / אזורי-קוד רלוונטיים

לקוח - מודל ו-UI:
- `client/src/components/attendance/AttendanceRowDetailDrawer.tsx`
- `client/src/components/attendance/detail-modal/` (`OnesEditSection.tsx`, `OnesPeriodCard.tsx`, `OnesPeriodForm.tsx`, `AttendanceSummary.tsx`, `PairsList.tsx`, `AttendanceStatusBadge.tsx`)
- `client/src/components/attendance/day-timeline/` (`DayTimeline.tsx`, `TimelineTrack.tsx`, `timelineSegments.ts`, `displaySegments.ts`)
- `client/src/components/ui/Drawer.tsx`

לקוח - לוגיקה/state/RQ:
- `client/src/utils/dayReportSlots.ts`, `client/src/utils/attendanceHelpers.ts`, `client/src/utils/attendanceRowStyle.ts`
- `client/src/types/attendance.type.ts`
- `client/src/hooks/` (`useAttendancePage.ts`, `useAttendanceDayView.ts`, `usePairActions.ts`, `useOnesActions.ts`, `useAgGridScrollToRow.ts`)
- `client/src/react-query/attendance/` + `client/src/react-query/bonus/`
- `client/src/api/attendanceApi.ts`, `client/src/api/bonusApi.ts`
- `client/src/constants/attendanceStatus.ts`, `client/src/constants/attendanceColumns.tsx`, `client/src/constants/onesStatus.ts`, `client/src/constants/onesType.ts`

שרת:
- `server/routes/attendance.router.js`, `server/controllers/attendance.controller.js`, `server/services/attendance.service.js`, `server/repositories/attendance.repository.js`
- `server/routes/bonus.router.js`, `server/controllers/bonus.controller.js`, `server/services/bonus.service.js`, `server/repositories/bonus.repository.js`

הקשר-על:
- `docs/features/attendance-daily-redesign.md` (הפיצ'ר שהושלם - לתת כהקשר)
- `.cursor/rules/project-overview.mdc` (טבלת חוזה ה-API)

## הכיוון להמשך (רצף הצעדים)

1. **שיחה חדשה (זו):** הרצת הבדיקה הממוקדת read-only -> רשימת-ממצאים מדורגת (חומרה + client-only/דורש-שרת).
2. פתיחת מסמך-הפיצ'ר היחיד `docs/features/attendance-modal-redesign.md` (העתקה מ-`docs/features/_template.md` לפי `feature-workflow`), עם הממצאים כסעיף "מצב נוכחי / ממצאים".
3. Phase 0 - Intake: שאלות-הכוונה לעיצוב + הפרדת "עיצוב-מחדש של הקיים" מ"יכולות חדשות".
4. Phase 1 - Master Plan: כולל phases של שרת היכן שצריך (אופט-אין, מגודר).
