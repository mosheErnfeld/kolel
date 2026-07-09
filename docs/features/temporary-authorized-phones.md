# טלפונים מורשים זמניים

> עודכן לאחרונה: 2026-05-10. **הוחלף והורחב** ב-[`authorized-phones-grants-enhancement.md`](./authorized-phones-grants-enhancement.md) (Slices 0-6, יוני 2026) - מסמך זה נשאר כהיסטוריית המימוש הראשוני.

## מטרה עסקית

בשעות עומס (בעיקר יציאה מסדר), הרבה אברכים רוצים לדווח במקביל ואין מספיק טלפונים מורשים. המנהל צריך להוסיף במהירות מספר טלפון זמני (של מישהו שנמצא שם) שיפוג אוטומטית תוך דקות ספורות — בלי לדאוג להסיר אותו ידנית.

כל דיווח טלפוני נשמר עם מזהה הטלפון שממנו הגיע, ולכן נדרש תיעוד מדויק: מספרים לא נמחקים לעולם, גם אחרי שפג תוקפם. אותו מספר יכול לקבל הרשאה זמנית פעמים רבות לאורך הזמן.

## החלטת ארכיטקטורה — מודל שתי טבלאות

**מאפייני הדרישות שהובילו למודל:**
1. אותו מספר טלפון יכול להיות מורשה זמנית כמה פעמים (בטל + מוסיף מחדש)
2. צריך לדעת: "האם מספר X היה מורשה בנקודת זמן T?" — דורש שמירת חלונות זמן מלאים
3. `is_active` הוא מיותר — כיבוי = `UPDATE expires_at = NOW()` בחלון הפעיל; הפעלה מחדש = חלון חדש

### מבנה:

**`authorized_phones`** — זהות הטלפון, שורה אחת לכל מספר, לעולם לא נמחקת
- `id`, `phone` (UNIQUE), `description`, `created_at`, `created_by`
- FK מ-`attendance_ones.authorized_phone_id` ו-`attendance_events.authorized_phone_id` נשאר מצביע לטבלה זו (זהות הטלפון)

**`phone_authorization_grants`** — חלונות הרשאה, כמה שרוצים לאותו טלפון
- `id`, `phone_id` FK→authorized_phones, `valid_from` (DEFAULT NOW()), `expires_at` (NULL = קבוע), `created_at`, `created_by`

### כלל "מורשה בפועל" ברגע T:
```sql
EXISTS (
  SELECT 1 FROM phone_authorization_grants
  WHERE phone_id = ?
    AND valid_from <= T
    AND (expires_at IS NULL OR expires_at > T)
)
```

### פעולות נפוצות:

| פעולה | מה קורה |
|-------|---------|
| הוספת מספר חדש קבוע | INSERT ל-`authorized_phones` + INSERT ל-`grants` עם `expires_at=NULL` |
| הוספת מספר חדש זמני | INSERT ל-`authorized_phones` + INSERT ל-`grants` עם `expires_at=now+Xmin` |
| אותו מספר שפג — מוסיפים שוב | INSERT ל-`grants` בלבד (phone קיים, `phone_id` ידוע) |
| כיבוי ידני מיידי | `UPDATE grants SET expires_at = NOW()` בחלון הפעיל |

## שלבים רלוונטיים לפיצ׳ר זה

- [x] שלב 1 — DB
- [x] שלב 2 — Server
- [x] שלב 3 — Client
- [x] שלב 4 — UX/UI

## In Scope / Out of Scope

**בפנים:**
- יצירת טבלת `phone_authorization_grants`
- עדכון `authorized_phones`: הסרת `is_active`, `updated_by` (מעבר ל-`created_by`), הוספת `created_by`
- ממשק "הוסף מספר זמני" מהיר עם ברירת מחדל 10 דקות
- אפשרות לקבוע משך מותאם (דקות) או תאריך+שעה מסוימים
- מספר שחלון ההרשאה שלו פג נשאר ב-`authorized_phones` (לתיעוד FK)
- הצגת כל חלוני ההרשאה של כל מספר בגריד

**בחוץ (לא בפיצ׳ר זה):**
- קשירת טלפון לסדר מסוים (תוקף לפי פעילות סדר)
- התראה למנהל כשפג תוקף
- `grant_id` FK בטבלות הנוכחות (כרגע מספיק `authorized_phone_id`)

## שאלות פתוחות + החלטות שאושרו

| שאלה | החלטה | תאריך |
|------|--------|-------|
| למחוק מספר זמני אחרי פקיעה? | לא — נשאר ב-`authorized_phones` לצורך FK + תיעוד | 2026-05-07 |
| איך מגדירים תוקף? | שניהם: משך זמן מעכשיו (ברירת מחדל 10 ד׳) + תאריך/שעה מדויקים | 2026-05-07 |
| ממשק מהיר vs. ממשק מלא? | כפתור ייעודי "הוסף מספר זמני" עם מודאל מינימלי | 2026-05-07 |
| האם לכלול היסטוריה? | כן — כל חלוני `grants` מוצגים בגריד | 2026-05-07 |
| קשר לסדר מסוים? | מחוץ לסקופ — פיצ׳ר עתידי נפרד | 2026-05-07 |
| טבלה אחת או שתיים? | שתיים — `authorized_phones` (זהות) + `phone_authorization_grants` (חלונות) | 2026-05-07 |
| האם `is_active` נחוץ? | לא — כיבוי = `expires_at=NOW()`, הפעלה מחדש = חלון חדש | 2026-05-07 |

---

## שלב 1 — DB

### שינויים (SQL להריץ ב-phpMyAdmin)

```sql
-- 1. הסרת is_active מ-authorized_phones (מיותר במודל החדש)
--    + הוספת created_by (מי יצר את המספר)
--    הערה: updated_by נשאר כי FK קיים עליו — מאפסים אותו רק אם רוצים
ALTER TABLE authorized_phones
  DROP COLUMN is_active,
  ADD COLUMN created_by INT(11) NULL DEFAULT NULL AFTER description,
  ADD CONSTRAINT fk_authorized_phones_created_by
    FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL;

-- 2. טבלת חלונות הרשאה חדשה
CREATE TABLE phone_authorization_grants (
  id            INT(11)     NOT NULL AUTO_INCREMENT,
  phone_id      INT(11)     NOT NULL,
  valid_from    DATETIME    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  expires_at    DATETIME    NULL DEFAULT NULL,
  created_at    TIMESTAMP   NOT NULL DEFAULT CURRENT_TIMESTAMP,
  created_by    INT(11)     NULL DEFAULT NULL,
  PRIMARY KEY (id),
  KEY idx_grants_phone_id (phone_id),
  KEY idx_grants_expires_at (expires_at),
  CONSTRAINT fk_grants_phone
    FOREIGN KEY (phone_id) REFERENCES authorized_phones(id) ON DELETE CASCADE,
  CONSTRAINT fk_grants_created_by
    FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 3. מיגרציה: המספרים הקיימים (שהיו is_active=1) מקבלים חלון פתוח
INSERT INTO phone_authorization_grants (phone_id, valid_from, expires_at)
SELECT id, created_at, NULL FROM authorized_phones;
```

> אם `is_active=0` על מספרים קיימים — אל תכניסו אותם ב-INSERT. בדקו תחילה.

### סטטוס: ✅ בוצע — 2026-05-07

---

## שלב 2 — Server

### Endpoints חדשים / משתנים

| Method | Path | Auth | תיאור |
|--------|------|------|-------|
| `GET` | `/api/authorized-phones` | JWT | מחזיר רשימת מספרים + לכל מספר החלון הפעיל הנוכחי (אם קיים) |
| `POST` | `/api/authorized-phones` | JWT | יוצר מספר חדש + חלון הרשאה ראשון |
| `PUT` | `/api/authorized-phones/:id` | JWT | עדכון תיאור המספר בלבד |
| `POST` | `/api/authorized-phones/:id/grants` | JWT | פותח חלון הרשאה חדש (זמני או קבוע) |
| `PUT` | `/api/authorized-phones/:id/grants/:grantId` | JWT | עדכון `expires_at` (הארכה / כיבוי ידני) |

> לעדכן גם ב-`.cursor/rules/project-overview.mdc` אחרי מימוש.

### קבצים שמשתנים / חדשים

- `server/repositories/authorizedPhone.repository.js` — עדכון: כולל כעת גם את כל פונקציות ה-grants (קובץ אחד לכל הדומיין)
- `server/services/authorizedPhone.service.js` — עדכון: import אחד, לוגיקת phones + grants
- `server/controllers/authorizedPhone.controller.js` — עדכון: handlers לphones + grants
- `server/routes/authorizedPhone.router.js` — עדכון: 6 routes

### לוגיקה / כללי עסק

- `findAll`: מחזיר `authorized_phones` + JOIN ל-grant אפקטיבי (NOT_ENDED, `valid_from` מוקדם ביותר) - ראה enhancement doc לפרטים עדכניים
- ~~`ACTIVE_GRANT_CONDITION` / `findActiveGrant`~~: הוחלף ב-Slice 0-2 ב-`effective_grant_*` + `findOpenGrant`; `findActiveGrant` **נמחק** ב-Slice 6
- `create`: אם המספר קיים → `409 PHONE_ALREADY_EXISTS` עם `details.phone_id` (הלקוח פותח גרנט חדש)
- `createGrant`: בודק אין גרנט פעיל, מאמת `expires_at` עתידי
- כיבוי ידני: `PUT /grants/:grantId` עם `expires_at` בעבר או `NOW()` — מותר
- `updateGrant`: `expires_at=undefined` → שמור ערך קיים; `null` → הסר תוקף; תאריך → עדכן

### סטטוס: ✅ בוצע — 2026-05-07

---

## שלב 3 — Client

### קבצים שמשתנים

| קובץ | סוג שינוי |
|------|-----------|
| `src/api/authorizedPhonesApi.ts` | עדכון טיפוסים + הוספת grant API calls |
| `src/react-query/authorizedPhones/` | עדכון queries/mutations + mutations לגרנטס |
| `src/constants/authorizedPhonesColumns.ts` | עמודת "סטטוס תוקף" + "נוסף ע״י" |
| `src/components/authorized-phones/AuthorizedPhoneFormModal.tsx` | עדכון (ללא `is_active`) |
| `src/components/authorized-phones/AuthorizedPhones.tsx` | כפתור "הוסף מספר זמני" |
| `src/components/authorized-phones/AuthorizedPhoneQuickModal.tsx` | **חדש** — מודאל מהיר |

### הערות מימוש

- מודאל מהיר: שדה מספר + בחירת משך זמן. אפשרויות: `10 ד׳` / `20 ד׳` / `30 ד׳` / `שעה` / `מותאם` (X דקות) + חלופה: עד תאריך/שעה
- בעת שמירה: הקומפוננטה מחשבת `expires_at = now + duration` ושולחת ל-`POST /grants`
- אם המספר כבר קיים (מספר שפג) — הלקוח שולח `POST /grants` לאותו `phone_id` ישירות
- גריד: עמודת "סטטוס" — ירוק "פעיל קבוע" / כתום "פעיל עד DD/MM HH:MM" / אדום "פג תוקף" / אפור "אין הרשאה פעילה"
- כל form עושה שימוש ב-`useForm` + `Controller` לשדות שאינם native input

### סטטוס: ✅ בוצע — 2026-05-07

---

## שלב 4 — UX/UI

### תיאור הממשק הסופי (v3)

**`AuthorizedPhoneAddModal` — מודל הוספה מאוחד:**
- טאב **קבוע** / **זמני** בראש המודל.
- שדה הטלפון: Creatable `SearchableSelect` — מציג מספרים קיימים עם badge סטטוס. הקלדת מספר לא קיים מציגה "הוסף: X". בחירת מספר חדש מסתירה את ה-select ומציגה "מספר חדש: X" עם כפתור "שנה". ה-select עטוף ב-`min-h-[200px]` למניעת קפיצות גובה.
- שדה תיאור — מוצג רק למספרים חדשים.
- טאב זמני: בחירת פקיעה — "משך זמן" (presets 10/20/30/שעה + מותאם) או "עד תאריך ושעה". תצוגת "יפוג ב-HH:MM".
- אם המספר כבר קיים (`PHONE_ALREADY_EXISTS`) — grant נפתח על הזהות הקיימת.
- אם המספר הנבחר כבר פעיל — אזהרה ברורה + submit מושבת.

**`AuthorizedPhoneDetailModal` — מודל פרטים (נפתח בלחיצת שורה):**
- הדר: מספר + סטטוס כנקודה צבעונית + תיאור עם עיפרון לעריכה inline (`PUT /api/authorized-phones/:id`).
- פעולות לפי מצב:
  - פעיל קבוע/זמני → "נתק כעת" (confirm panel) + "שנה שעת סיום" / "הגדר שעת סיום".
  - "שנה שעת סיום" → panel עם טאבים "משך זמן"/"עד תאריך ושעה" + presets + אשר/ביטול (קורא ל-`PUT grants/:grantId`).
  - לא פעיל → "הוסף הרשאה חדשה" (פותח AddModal עם preselect על המספר).
- היסטוריית הרשאות: scroll `max-h-52`, כל שורה: `valid_from עד expires_at` + יוצר + נקודת סטטוס.

**גריד הטלפונים:**
- עמודה "סטטוס": נקודה 7px + טקסט (ירוק/כתום/אפור).
- עמודה "נוסף ע״י": שם יוצר ה-grant הפעיל.
- טאבי סינון: **פעילים / פגי תוקף / הכל** בסגנון SederSelector (`px-3 py-1.5 text-sm`), ספירה בתוך הכפתור.

### Edge cases ומצבי שגיאה

- ניסיון להוסיף מספר שכבר קיים — fallback אוטומטי ל-grant על הזהות הקיימת.
- מספר שנבחר כבר פעיל — אזהרה ברורה, submit מושבת.
- `expires_at` בעבר — ולידציה בשרת ובלקוח (datetime-local).
- שני חלונות פעילים — נמנע בשרת (`GRANT_ALREADY_ACTIVE`).

### קומפוננטות ומבנה הקוד

| קובץ | תפקיד |
|------|--------|
| `components/authorized-phones/AuthorizedPhones.tsx` | section שלם — loading/error + sticky header + טאבי סינון + גריד (מוזג; `AuthorizedPhonesList.tsx` נמחק) |
| `components/authorized-phones/AuthorizedPhoneAddModal.tsx` | מודל הוספה מאוחד (קבוע/זמני + creatable combobox) |
| `components/authorized-phones/AuthorizedPhoneDetailModal.tsx` | מודל פרטים + עריכת תיאור (RHF) + ניתוק + הארכה (RHF) + היסטוריה |
| `components/authorized-phones/StatusBadge.tsx` | קומפוננטת badge משותפת (נקודה + טקסט); כולל `PhoneStatusCellRenderer` כ-adapter ל-ag-grid |
| `constants/authorizedPhonesColumns.ts` | column defs בלבד — `.ts` ללא JSX; משתמש ב-`PhoneStatusCellRenderer` |
| `utils/grantUtils.ts` | לוגיקת סטטוס/badge/תאריך משותפת: `getPhoneStatusBadge`, `getGrantBadge`, `formatGrantTime`, `isGrantActive`, `DURATION_PRESETS` |
| `types/authorizedPhone.type.ts` | כל הטיפוסים כולל `AddPhonePayload` (מועבר מה-modal לכאן) |
| `pages/ManagementPage.tsx` | orchestrator — queries, mutations, modal state, liveDetailPhone |

### סטטוס: ✅ הושלם (v3 — visual polish + full features + client refactor)

---

## קריטריוני קבלה

- [x] מנהל יכול להוסיף מספר זמני תוך פחות מ-10 שניות (מודאל מהיר)
- [x] המספר הזמני מופיע בגריד עם תאריך פקיעה ברור
- [x] אחרי פקיעה, ניתן להוסיף הרשאה חדשה לאותו מספר
- [x] שאלה "האם מספר X היה מורשה ב-T?" ניתנת למענה מה-DB
- [x] רשומות attendance ישנות שמפנות למספר לא מושפעות
- [x] לא ניתן להגדיר `expires_at` בעבר

---

## יומן שינויים

| תאריך | שלב | תיאור |
|-------|-----|-------|
| 2026-05-07 | Intake | Phase 0 הושלם, החלטות ראשוניות התקבלו |
| 2026-05-07 | תכנון | קובץ פיצ׳ר נוצר |
| 2026-05-07 | תכנון | עדכון ארכיטקטורה: מודל שתי טבלאות, הסרת `is_active`, הוספת `phone_authorization_grants` |
| 2026-05-07 | DB | שלב 1 בוצע ב-phpMyAdmin ✅ |
| 2026-05-07 | Server | שלב 2 בוצע ✅ — repository/service/controller/router מאוחדים לדומיין אחד |
| 2026-05-07 | Client | שלב 3 בוצע ✅ — types, API, mutations, columns, QuickModal, FormModal, ManagementPage |
| 2026-05-07 | UX/UI | שלב 4 בוצע ✅ — סטטוס עמודה, כפתור "נתק כעת", מודל זמני |
| 2026-05-07 | תיקוני באגים | תוקנו: `repo` undefined בשרת, reset מודל, error handling עם local state, datetime format ל-MySQL, timezone עם `toIsraelDatetime` |
| 2026-05-07 | UX/UI redesign | עיצוב מחדש: מודאל הוספה מאוחד (טאבים קבוע/זמני + Creatable combobox), מודאל פירוט/היסטוריה בלחיצת שורה, טאבי פילטר בגריד (פעילים/פגי תוקף/הכל), badges צבעוניים. נמחקו FormModal/QuickModal/ListTopContent, נוצרו AddModal/DetailModal. |
| 2026-05-08 | תיקוני באגים + polish | תיקון: stale phone state ב-DetailModal (liveDetailPhone מ-cache), כפתורי confirm גלויים, גלילת היסטוריה בלבד, "הוסף הרשאה" disabled כשפעיל, reset confirmDeactivate בסגירה. AddModal: min-h-[200px] למניעת קפיצות, SearchableSelect נסגר אחרי בחירת מספר חדש. |
| 2026-05-08 | visual polish | עמודת סטטוס: נקודה צבעונית + טקסט (ללא pill). טאבי סינון: סגנון SederSelector px-3 py-1.5. DetailModal: הארכת grant עברה לאזור הפעולות (panel מחוץ ל-scroll), כיוון חץ → "עד", כרטיסי היסטוריה נקיים. |
| 2026-05-08 | features | עריכת תיאור inline ב-DetailModal (עיפרון → input → שמור/ביטול). הארכת grant: אפשרויות מלאות — משך זמן (presets + מותאם) + עד תאריך ושעה. |
| 2026-05-10 | Client refactor | ריפקטורינג ארכיטקטורה: יצירת `utils/grantUtils.ts` ו-`StatusBadge.tsx` משותפים; מחיקת `AuthorizedPhonesList.tsx` (מוזג ל-`AuthorizedPhones.tsx`); `authorizedPhonesColumns.tsx` → `.ts`; `AddPhonePayload` הועבר ל-types; כל הטפסים ב-`DetailModal` ו-`AddModal` הומרו ל-react-hook-form; מיזוג קוד כפול; memoization ב-`AuthorizedPhones`, `DetailModal`, `AddModal`. |
