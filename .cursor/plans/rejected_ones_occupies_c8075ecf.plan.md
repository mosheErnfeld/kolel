---
name: rejected ones occupies
overview: אונס בסטטוס rejected ימשיך לתפוס את משבצת-הזמן שלו (חפיפה בשרת + שיקוף בלקוח + הצגה בטיימליין), בלי לשנות את היותו נחשב "חסר" ומצב-סופי (סטטוס/סיכום/תזכורות ללא שינוי).
todos:
  - id: server-overlap
    content: "שרת: הסרת סינון rejected מ-checkAttendanceOnesOverlap ומ-assertOnesInvariants (כולל XOR) + עדכון הערות"
    status: completed
  - id: client-occupied
    content: "לקוח: occupiedIntervals + computeSuggestedExit כוללים rejected + עדכון JSDoc"
    status: completed
  - id: timeline-rejected
    content: "טיימליין: הצגת נדחה באדום מלא + טולטיפ 'אונס - נדחה (לא אושר)' (בלי hatch)"
    status: completed
  - id: docs-update
    content: "תיעוד: attendance-ones-logic.md + ones-system.md + אזכור ב-attendance-report-export.md"
    status: pending
  - id: manual-verify
    content: "בדיקה ידנית לפי קריטריוני הקבלה: דחייה חוסמת; מחיקה משחררת; סטטוס שורה נשאר 'חסר'"
    status: completed
isProject: false
---

# תיקון: אונס שנדחה תופס טווח-זמן

## מודל האמת (שני צירים נפרדים)

- **נוכחות** = עובדה (היה/לא היה), מ-`attendance_events`.
- **אונס** = בקשה של האברך להמיר "לא-היה" ל"נחשב כאילו היה" (טופס + הכרעת מנהל):
  - `pending` = בתהליך, טרם הוכרע.
  - `approved` = מוכר כנוכחות (מוצדק).
  - `rejected` = **נשאר חסר** - הבקשה נכשלה, אך היא עדיין אירוע אמיתי על ציר-הזמן.

**הכרעה:** `rejected` = "חסר" לצורכי ספירה/סטטוס/תזכורת (מצב-סופי, אין תזכורת אחרי הכרעה), אבל = "**תפוס**" לצורכי דיווח-כפול וטיימליין. שני הצירים חיים יחד.

```mermaid
flowchart LR
  subgraph change [לשנות - נדחה תופס משבצת]
    S1[checkAttendanceOnesOverlap]
    S2[assertOnesInvariants + XOR]
    C1[occupiedIntervals]
    C2[computeSuggestedExit]
    T1[timelineSegments + TimelineSegment]
  end
  subgraph keep [לא לשנות - נדחה=חסר, מצב-סופי]
    D1[displayStatus יומי]
    D2[summary onesMap]
    D3["computeOnesDurationSeconds / hasOnesMissingForm / needsHandling"]
    D4[תזכורות]
  end
```

## סטטוס ביצוע

- שלב 1 (שרת), שלב 2 (לקוח - `dayReportSlots`), שלב 3 (טיימליין): **בוצעו**. `build` (tsc + vite) ו-`lint` ירוקים.
- בדיקת נתונים-ישנים ב-phpMyAdmin (שאילתת-הזיהוי) + בדיקות ידניות לפי הקריטריונים: **בוצעו, תקין**.
- **נותר:** שלב 4 - תיעוד (טרם בוצע, ממתין לאישור נפרד).
- הרחבה עתידית שנדחתה בכוונה: אינדיקטור-שורה ל"חסר עם אונס שנדחה" (לא חלק מהתכנית הזו).

## שלב 1 - שרת

קובץ: [`server/services/attendance.service.js`](server/services/attendance.service.js)

- `checkAttendanceOnesOverlap` (שורה ~1112): להסיר את `.filter((p) => p.status !== "rejected")` - נוכחות תיחסם מול כל אונס כולל נדחה.
- `assertOnesInvariants` (שורה ~179): להסיר את אותו סינון מ-`otherPeriods` - גם חפיפת אונס↔אונס וגם XOR יכללו נדחה (נדחה `regular` תופס את כל הסדר). לעדכן את ההערה בראש הפונקציה (שורה ~139) ואת ההערה בשורה ~176.
- לוודא ש-3 שגיאות ה-409 (`OVERLAPPING_PERIODS` / `ONES_OVERLAPS_ATTENDANCE` / `CONFLICT_ONES_TYPE`) נשארות זהות - רק מקור הרשימה משתנה.
- **לא לגעת**: `getByDateAndSeder` (שורה ~326, `activePeriods`) ו-`getSummaryByRange` (שורה ~469, `onesMap`) - שם נדחה נשאר מסונן (נדחה = חסר לצורכי סטטוס/סיכום).

אין שינוי סכמה / repository / API shape.

## שלב 2 - לקוח (שיקוף חפיפה)

קובץ: [`client/src/utils/dayReportSlots.ts`](client/src/utils/dayReportSlots.ts)

- `occupiedIntervals` (שורה ~112): להסיר `if (p.status === 'rejected') continue`.
- `computeSuggestedExit` (שורה ~335): להסיר את אותו סינון בלולאת תקופות-האונס (פונקציה נפרדת שלא עוברת דרך `occupiedIntervals`).
- לעדכן JSDoc של `occupiedIntervals` / `freeGaps` / `computeSuggestedExit` ("אונס לא-rejected" → כל תקופות האונס).
- `freeGaps` / `reportableGaps` / `suggestedEntryDefault` / `suggestedOnesDefault` / `normalizeCandidate` / `validatePairCandidate` / `validateOnesCandidate` מתעדכנים **אוטומטית** דרך `occupiedIntervals` - בלי שינוי נפרד.

## שלב 3 - טיימליין (יישור UX)

קבצים: [`client/src/components/attendance/day-timeline/timelineSegments.ts`](client/src/components/attendance/day-timeline/timelineSegments.ts) + [`client/src/components/attendance/day-timeline/TimelineSegment.tsx`](client/src/components/attendance/day-timeline/TimelineSegment.tsx)

- `timelineSegments.ts` (שורה ~68): להפסיק לדלג על `rejected`. לנדחה - `tone: 'red'` (STATUS_CONFIG.absent.tone, לא בשימוש בפס-הזמן היום → נקי). `meta.onesStatus: 'rejected'` כבר קיים.
- `TimelineSegment.tsx`: `segmentLabel` יחזיר "אונס - נדחה (לא אושר)" ל-`onesStatus === 'rejected'`; `hatchFor` **לא** יחזיר hatch לנדחה (אדום מלא = מצב-סופי, להבדיל מ-pending המקווקו).
- מטרה: הפס לא יראה "פנוי" בזמן שהטופס חוסם.

## שלב 4 - תיעוד

- [`docs/attendance-ones-logic.md`](docs/attendance-ones-logic.md): להחליף את הכלל הישן ("נדחה מוחרג מחפיפה") - נדחה תופס טווח; להבהיר שנדחה עדיין = "חסר" ולא משנה `displayStatus`/סיכום/תזכורות.
- [`docs/features/ones-system.md`](docs/features/ones-system.md): עדכון האינווריאנטים + changelog קצר.
- [`docs/features/attendance-report-export.md`](docs/features/attendance-report-export.md): אזכור קצר - "נדחה + נוכחות" הוא רק נתון-ישן/תיעוד היסטורי, לא תרחיש תקין חדש.

## נתונים ישנים

בלי מיגרציה. אחרי הפריסה, חפיפה ישנה נדחה↔נוכחות מהכלל הישן עלולה לתת 409 בעריכה, ובטיימליין להיראות עקום (הסריקה הלינארית מניחה אי-חפיפה). צעד-פריסה: שאילתת-זיהוי ידנית ב-phpMyAdmin (אונס `rejected` שחופף ל-`attendance_events`) + תיקון ידני - מחוץ לקוד.

### שאילתת זיהוי ל-phpMyAdmin (read-only)

מריצים לפני/אחרי הפריסה כדי לאתר חפיפות ישנות של אונס `rejected` מול נוכחות מדווחת.
משקפת את כלל-החפיפה של השרת: זוג `[entry, exit-או-סוף-סדר]` חופף לאונס `[from, to]` כאשר
`entry <= to` וגם `exit_or_seder_end >= from` (inclusive). כניסה פתוחה (בלי exit) נתפסת עד `sedarim.end_time`.

```sql
SELECT
  o.id            AS ones_id,
  o.avreich_id,
  o.seder_id,
  o.ones_date,
  o.ones_type,
  o.absent_from,
  o.absent_to,
  ev_in.id        AS entry_event_id,
  TIME(ev_in.event_time) AS entry_time,
  COALESCE(
    (SELECT TIME(MIN(ev_out.event_time))
       FROM attendance_events ev_out
      WHERE ev_out.session_id = ev_in.session_id
        AND ev_out.event_type = 'exit'
        AND ev_out.event_time > ev_in.event_time),
    sd.end_time
  )               AS effective_exit_time
FROM attendance_ones o
JOIN attendance_sessions s
  ON s.avreich_id   = o.avreich_id
 AND s.seder_id     = o.seder_id
 AND s.session_date = o.ones_date
JOIN attendance_events ev_in
  ON ev_in.session_id = s.id
 AND ev_in.event_type = 'entry'
JOIN sedarim sd
  ON sd.id = o.seder_id
WHERE o.status = 'rejected'
  AND TIME(ev_in.event_time) <= o.absent_to
  AND COALESCE(
        (SELECT TIME(MIN(ev_out.event_time))
           FROM attendance_events ev_out
          WHERE ev_out.session_id = ev_in.session_id
            AND ev_out.event_type = 'exit'
            AND ev_out.event_time > ev_in.event_time),
        sd.end_time
      ) >= o.absent_from
ORDER BY o.ones_date, o.avreich_id, o.seder_id, entry_time;
```

**תיקון ידני (לפי המקרה - אין שאילתה גורפת):** לכל שורה שחוזרת מחליטים ידנית -
מוחקים את האונס הנדחה (`DELETE FROM attendance_ones WHERE id = <ones_id>`),
או מצמצמים את חלון האונס (`UPDATE attendance_ones SET absent_from=..., absent_to=... WHERE id = <ones_id>`)
כך שלא יחפוף לנוכחות, או מתקנים את זוג-הנוכחות. אין לבצע `DELETE`/`UPDATE` בלי לבדוק תחילה את פלט שאילתת-הזיהוי.

## מחוץ להיקף

- אכיפת "אישור דורש טופס" (`updateOnesPeriod`) - משימה נפרדת.
- אין שינוי DB / API / טיפוסים / `phone/` (הטלפון לא יוצר אונס ואין בו לוגיקת חפיפה).

## קריטריוני קבלה

1. דוחים אונס 10:00-11:00 → הוספת נוכחות/אונס על אותו טווח נחסמת ב-UI וב-409 מהשרת.
2. `pending`/`approved` ממשיכים לחסום כמו היום.
3. מחיקת האונס הנדחה משחררת את הטווח; עריכת הטווח שלו לפער פנוי מאפשרת דיווח במקום הישן.
4. שורת הטבלה עם אונס נדחה בלבד **לא** הופכת ל-`ones_*` (נשאר "חסר"); סיכום/משך/"דורש טיפול"/תזכורות ללא שינוי.
5. טיימליין מציג את טווח הנדחה באדום מלא עם טולטיפ "אונס - נדחה (לא אושר)".
6. build / lint / type-check ירוקים; אין שינוי phone.

## סדר ביצוע

שרת → לקוח (`dayReportSlots`) → טיימליין → תיעוד → בדיקה ידנית לפי הקריטריונים.