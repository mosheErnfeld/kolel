# ניהול סוגי בונוסים — עבודה שנשארה (Chunks 5 + 6)

> עודכן לאחרונה: 2026-05-13

## איך לקרוא את המסמך הזה

הפיצ׳ר הזה גדול ונחלק ל-chunks קטנים. **לפני** שמתחילים את ה-implementation של כל phase, יש לקרוא את `docs/features/bonus-types-management.md` כדי להבין את ה-state הנוכחי, את כל ההחלטות שכבר אושרו, ואת מה שכבר בוצע.

המסמך הזה מכסה **שני phases עצמאיים** (A ו-B). ניתן לבצע אותם בנפרד בשיחות נפרדות, או ברצף. **שניהם דורשים intake** (שאלות הכוונה למשתמש) לפני implementation — אסור לדלג.

---

## Status Snapshot (נכון ל-13.5.2026)

### מה בוצע ועובד

- **DB**: 4 עמודות `period_year/month/day/week` + `seder_id` (nullable, `SET NULL`) + `seder_key` generated column + UNIQUE טבעי. `session_id` הופך `SET NULL`. הוסר `once_per_day`.
- **Server CRUD** של `/api/bonus-types/*` (list, get-with-reports-count, create-with-relations, update, delete-hard-or-soft, replace-options, replace-sedarim-with-soft-deactivate). חישוב period מהתאריך לפי frequency. חסימת שינוי frequency/scope/value_type עם דיווחים.
- **Server reporting** של `/api/bonus-reports`: POST upsert, DELETE — שניהם מקבלים `seder_id?` ומחשבים period מתאריך.
- **Server attendance integration**: `getAvailableForSeder` מוחזר רק עם `{frequency: 'daily'}` כיום (הגבלה זמנית — Phase B תסיר אותה). `getDailyReportsForAvreichim` מסנן ב-WHERE על `frequency='daily'`. ב-`attendance.service` יש filter של `meta.scope === 'per_seder' && r.seder_id !== sederId` לפני שמוסיפים ל-`reported`.
- **Client data layer**: `bonusType.type.ts`, `bonusTypeApi.ts`, `react-query/bonusTypes/{keys,queries,mutations,index}.ts`, invalidation על `bonusTypesKeys.all` + `attendanceKeys.all`.
- **Client UI — קטלוג**: טאב "סוגי בונוסים" ב-`/management` עם `BonusTypesList` (self-contained), `BonusTypeAddModal` (single submit, options inline), `BonusTypeEditModal` (Accordion: basics-merged-options + sedarim, soft-deactivate confirm, unsaved changes guard). 5 קומפוננטות domain + reusables ב-`components/ui/` (Accordion, AccordionItem, ConfirmDialog, SectionHeader, FilterPills, ErrorPanel).
- **Client UI — נוכחות (Cells)**: `BooleanBonusCell` ו-`SelectBonusCell` מעבירים `seder_id` ב-DELETE. הם מציגים רק בונוסים daily כי השרת מסנן.

### מה לא בוצע — 2 phases נשארו

**Phase A — Chunk 5: `BonusTestPanel`**
- בתוכנית המקורית של הפיצ׳ר (in scope מההתחלה).
- מטרה: UI מינימלי לדיווח weekly/monthly/one_time לבדיקת המעגל המלא (DB → server → client). יומי כבר נבדק דרך טבלת הנוכחות הקיימת.
- מיקום מתוכנן: טאב חדש "בדיקת בונוסים" ב-`/management`.

**Phase B — Chunk 6: הצגת weekly/monthly/one_time בטבלת הנוכחות**
- **נוסף ל-scope** לאחר feedback ב-Chunk 4.2 (תוכנן out-of-scope במקור).
- מטרה: שהמשתמש יראה ויוכל לסמן/לבטל בונוסים מכל התדירויות מתוך טבלת הנוכחות, לא רק daily.
- דורש שינויים בשרת + לקוח + החלטות UX לא-טריוויאליות (איזה תאריך מייצג שבוע/חודש בקונטקסט "תאריך נבחר"?).

---

## Phase A — `BonusTestPanel`

### מטרה

UI מינימלי לדיווח של בונוסים בכל התדירויות (במיוחד weekly/monthly/one_time שאין להן UI אחר עדיין), כדי לבדוק את המעגל המלא end-to-end ולאמת את לוגיקת ה-period computation בשרת.

### Intake — שאלות הכוונה שיש לשאול את המשתמש לפני התחלת implementation

חובה לשאול את אלה ולקבל תשובה מפורשת, **לפני** כתיבת קוד:

1. **מיקום בממשק**:
   - אפשרות א: טאב חדש "בדיקת בונוסים" ב-`/management` (לצד "טלפונים מורשים", "לוח זמני הזכרה", "סוגי בונוסים").
   - אפשרות ב: section נוסף בתוך טאב "סוגי בונוסים" קיים (collapsible).
   - אפשרות ג: עמוד נפרד `/management/bonus-test`.
   - **המלצה**: אפשרות א (עקבי עם המבנה הקיים).

2. **התנהגות לאחר submit**:
   - לסגור את הפורם? לאפס שדות? להציג success state inline?
   - **המלצה**: form נשאר פתוח, רק `bonus_code` מאופס; success banner ירוק קצר.

3. **הצגת רשימת דיווחים אחרונים** (אופציונלי):
   - **המלצה**: לא להציג בשלב הזה (מינימליסטי).

4. **שדה תאריך לכל ה-frequencies**:
   - אפשרות א (פשוטה): שדה תאריך אחד; השרת מחשב period_* לפי frequency הבונוס שנבחר.
   - אפשרות ב (מדויקת): שדה שונה לכל frequency (date picker / month+year picker / week-of-month dropdown).
   - **המלצה**: אפשרות א — פשוט יותר, השרת ממילא מחשב אוטומטית. ניתן להוסיף הסבר קטן ("יסומן כשבוע ה-X של חודש Y") כדי שיהיה ברור.

5. **בחירת אברך**: searchable dropdown (כמו `SearchableSelect` ב-`AuthorizedPhoneAddModal`).

6. **בחירת bonus_type**: רק active (`is_active=1`).

7. **בחירת seder** (כש-`scope='per_seder'`):
   - **המלצה**: רק סדרים ששייכים ל-bonus הנבחר (`seder_bonus_types` עם `is_active=1`).

8. **`value` ל-`value_type='select'`**: dropdown מה-`bonusType.options`; לבונוס boolean השדה לא מוצג.

### תכנון מימוש (ימולא לאחר intake)

#### קבצים שייווצרו
- `client/src/components/bonus-types/BonusTestPanel.tsx` — orchestrator + RHF form.

#### קבצים שיתעדכנו
- `client/src/pages/ManagementPage.tsx` — הוספת tab "בדיקת בונוסים".

#### react-query
- לבדוק אם קיים `useReportBonusMutation` ב-`react-query/bonus/`; אם כן — להשתמש בו ישירות (הוא משמש גם את ה-cells בנוכחות).
- invalidation: `attendanceKeys.all` + `bonusTypesKeys.all`.

#### UI sketch (RHF)

```tsx
const { register, control, watch, handleSubmit, formState: { errors } } = useForm<BonusTestFormValues>()
const bonusCode = watch('bonus_code')
const selectedBonus = useMemo(
  () => bonusTypes.find((b) => b.code === bonusCode),
  [bonusTypes, bonusCode],
)
// dynamic fields: scope=='per_seder' → seder selector
//                 value_type=='select' → value dropdown
```

#### Validation
- client רק בודק שכל שדות החובה מולאו לפני submit.
- הצגת `ApiError.fields` per-field; `ApiError.message` כ-banner כללי.

### Acceptance criteria

- [ ] ניתן לדווח בונוס `daily/per_seder` עם תאריך + סדר → 201, מופיע ב-DB.
- [ ] ניתן לדווח בונוס `daily/per_avreich` עם תאריך → 201.
- [ ] ניתן לדווח בונוס `weekly/per_seder` עם תאריך כלשהו בשבוע → 201, `period_week` מחושב נכון.
- [ ] ניתן לדווח בונוס `monthly/per_avreich` עם תאריך → 201, `period_month/year` נכונים.
- [ ] ניתן לדווח בונוס `one_time/*` → 201, כל ה-`period_*` = 0.
- [ ] דיווח כפול לאותה תקופה → upsert (201, value מתעדכן), לא שגיאה.
- [ ] בונוס `select` חייב value → שגיאת `VALIDATION_ERROR` ברורה.
- [ ] בונוס `per_seder` חייב seder_id → שגיאת `VALIDATION_ERROR` ברורה.

---

## Phase B — הצגת weekly/monthly/one_time בטבלת הנוכחות

### מטרה

טבלת הנוכחות (`/`) כיום מציגה רק בונוסים `daily`. המטרה: שהמשתמש יראה ויוכל לסמן/לבטל **גם** weekly/monthly/one_time מאותה טבלה.

### Intake — שאלות UX קריטיות לפני implementation

חובה לשאול את אלה ולקבל תשובות מפורשות. אלה החלטות שמשפיעות על כל ה-implementation.

1. **איזה תאריך מייצג שבוע/חודש בטבלה?**
   - הטבלה מציגה תאריך יחיד. המשתמש בוחר 14/05/2026 (שבוע 2 במאי).
   - אפשרות א: חיווי לכל השבוע — אותו ערך נראה זהה אם בוחרים 11/05 או 14/05.
   - אפשרות ב: רק ביום ספציפי (למשל רק בחמישי).
   - **המלצה**: אפשרות א.

2. **אותה שאלה לחודשי**:
   - **המלצה**: חיווי לכל החודש (זהה ב-1/5 וב-31/5).

3. **`one_time` — איפה מוצג?**
   - **המלצה**: בכל תאריך — הוא גלובלי (period_* כולם 0).

4. **תלות ב-`hasSession` ל-weekly/monthly/one_time?**
   - **המלצה**: **לא** — לא תלויים ב-session. ניתן לסמן גם בלי נוכחות באותו יום. tooltip: "לא דורש נוכחות באותו יום".

5. **`per_seder` ל-weekly/monthly**: מוצג רק לסדר הנוכחי (כמו daily)?
   - **המלצה**: כן — אותה לוגיקה.

6. **כותרת עמודה**: להוסיף suffix קטן לפי frequency (למשל `מבחן (שבועי)`)?
   - **המלצה**: כן, ב-headerName או tooltip של העמודה.

7. **סדר עמודות**: לפי `display_order` בלבד (המנהל קובע דרך position picker).

8. **`report_date` vs. תאריך מייצג**: השרת שומר `report_date` = "מתי דיווחו"; `period_*` = התקופה. זה ב-OK.

### תכנון מימוש (ימולא לאחר intake)

#### Server changes

1. **`server/services/bonus.service.js`**:
   - `getAvailableForSeder(sederId, { frequency })`: הסרת הסינון ל-daily — להחזיר כל ה-frequencies.
   - הוספת `getReportsForAvreichim(date, avreichIds, sederId)` חדשה — לכל frequencies:
     - `daily`: `report_date = date`
     - `weekly`: `period_year/month/week` מחושב מ-date
     - `monthly`: `period_year/month` מחושב מ-date
     - `one_time`: `period_year=0, period_month=0`

2. **`server/repositories/bonus.repository.js`**:
   - `findReportsForAvreichim(date, avreichIds)` חדשה:
     ```sql
     SELECT r.avreich_id, r.seder_id, r.value, bt.code AS bonus_code,
            bt.frequency, bt.scope
     FROM avreich_bonus_reports r
     INNER JOIN bonus_types bt ON bt.id = r.bonus_type_id
     WHERE r.avreich_id IN (?) AND (
       (bt.frequency = 'daily' AND r.report_date = ?) OR
       (bt.frequency = 'weekly'  AND r.period_year = ? AND r.period_month = ? AND r.period_week = ?) OR
       (bt.frequency = 'monthly' AND r.period_year = ? AND r.period_month = ?) OR
       (bt.frequency = 'one_time')
     )
     ```

3. **`server/services/attendance.service.js`**:
   - שינוי הקריאה ל-`getAvailableForSeder(sederId)` (בלי `{frequency:'daily'}`).
   - שינוי הקריאה ל-`getDailyReportsForAvreichim` → `getReportsForAvreichim` (העברת `date`+`avreichIds`).
   - הסינון של `reported` נשמר (`per_seder` רק לסדר הנוכחי).

#### Client changes

1. **`BooleanBonusCell.tsx`**:
   - `disabled` רק אם `bonus.frequency === 'daily' && !hasSession && !checked`.
   - `weekly/monthly/one_time`: תמיד enabled.
   - tooltip: ל-non-daily — "בונוס [תדירות] - לא דורש נוכחות".

2. **`SelectBonusCell.tsx`**: אותו טיפול.

3. **`attendanceColumns.tsx`**: הוספת suffix/badge לפי frequency ב-`headerName`.

4. **`bonus.type.ts`**: לוודא ש-`BonusAvailable` כולל `frequency` (כבר נעשה ב-Chunk 1 — רק לבדוק).

5. **`bonusLabels.ts`** (אופציונלי): הוספת `frequencyShortLabel`.

### Acceptance criteria

- [ ] עמודת בונוס `weekly` מוצגת בטבלת הנוכחות לסדרים שאליהם הבונוס משויך.
- [ ] סימון/ביטול עובד; החלפת תאריך באותו שבוע → נשאר מסומן.
- [ ] החלפה לשבוע אחר → לא מסומן.
- [ ] עמודת `monthly` — אותו דבר ברמת חודש.
- [ ] עמודת `one_time` — מוצגת זהה בכל יום; אם דווח פעם — מסומן לתמיד עד שמבטלים.
- [ ] `weekly/monthly/one_time` ללא session — checkbox enabled (tooltip מציין שלא דורש נוכחות).
- [ ] `daily/per_avreich` לא נשבר — cross-seder display נשמר.
- [ ] `daily/per_seder` לא נשבר — מוצג רק בסדר הרלוונטי.

---

## Documentation Closure (לאחר שניהם מושלמים)

1. **`docs/features/bonus-types-management.md`**:
   - לעדכן "סטטוס כללי" — כל השלבים ✅.
   - לסמן את כל קריטריוני הקבלה ב-✅.
   - להוסיף רשומות changelog ל-Chunks 5+6.

2. **`docs/PRODUCT.md`** — סקציית "תוספות (Bonuses)":
   - להסיר את ההערה "כיום השרת מסנן ל-`frequency='daily'` בלבד".
   - להוסיף הערה ב-"הערות מהשיחות איתי" על השלמת הפיצ׳ר.

3. **`.cursor/rules/project-overview.mdc`**: אין צורך בעדכון API contract.

---

## File Tree Summary (תחזית)

**Phase A — יצירה**:
- `client/src/components/bonus-types/BonusTestPanel.tsx`

**Phase A — עריכה**:
- `client/src/pages/ManagementPage.tsx`

**Phase B — עריכה**:
- `server/repositories/bonus.repository.js`
- `server/services/bonus.service.js`
- `server/services/attendance.service.js`
- `client/src/components/attendance/table/BooleanBonusCell.tsx`
- `client/src/components/attendance/table/SelectBonusCell.tsx`
- `client/src/constants/attendanceColumns.tsx`
- (אופציונלי) `client/src/utils/bonusLabels.ts`
- (אופציונלי) `client/src/types/bonus.type.ts`

**ללא שינוי**: DB schema, `/api/bonus-types/*`, `/api/bonus-reports` (POST/DELETE), client CRUD modals.

---

## הערות חשובות לסוכן

- **לפני implementation של כל phase** — חובה לבצע intake. אל תכתוב קוד עד שהמשתמש אישר את התשובות.
- ה-master plan של הפיצ׳ר ב-`docs/features/bonus-types-management.md` הוא **the source of truth** להחלטות שכבר אושרו.
- ארכיטקטורת ה-client: קובץ-אחד-לקומפוננטה, domain folders, reusables ב-`components/ui/`.
- כל הטפסים על **react-hook-form** (חובה לפי `.cursor/rules/project-overview.mdc`).
- אם משהו דורש שינוי DB — לעצור ולבצע migration דרך phpMyAdmin כמו ב-Chunk 1 המקורי.
