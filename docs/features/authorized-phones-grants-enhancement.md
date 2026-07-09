# הרחבת טלפונים מורשים - תזמון, validity ותיקוני UX

> עודכן לאחרונה: 2026-06-17 (Slice 6 הושלם - הפיצ'ר סגור)

## מטרה עסקית

מנהל הקולל צריך לנהל חלונות הרשאה לטלפונים מורשים בדיוק כמו תקופות פעילות של אברכים: התחלה מיידית או מתוזמנת, סיום מיידי או מתוזמן, חלון אחד פתוח, וסטטוס אמין בדקות (לא רק בימים). הפיצ'ר הקיים ([`temporary-authorized-phones.md`](./temporary-authorized-phones.md)) מספק הוספה מהירה וזמנית; הרחבה זו מתקנת באגים, מיישרת למודל ה-validity של האברכים, ומבטיחה התנהגות זהה בין שרת פרודקשן (UTC) ל-XAMPP מקומי (ישראל).

**מי נהנה:** מנהל ב-`/management` שמפעיל/מנתק מספרים בזמן עומס סדר.

**פיצ'ר קודם (הושלם):** [`temporary-authorized-phones.md`](./temporary-authorized-phones.md) - לא מוחלף, רק מורחב.

**מסמך תיכנון מקור:** שיחת אפיון יוני 2026 (תוכנית Cursor + החלטות בשיחה).

---

## התחלה מהירה לצ'אט חדש

**קרא את המסמך הזה לפני כל slice.** אל תחזור על אינטייק - ההחלטות כבר כאן.

| מה | סטטוס |
|----|--------|
| Slice 0 - חיסול `NOW()` ב-SQL | ✅ הושלם ואושר ("בוצע") |
| Slice 1 - עריכת שעת סיום (grant **פעיל**) | ✅ הושלם ואושר ("בוצע") |
| Slice 2 - `effective_grant_*` + סטטוס חי + גריד | ✅ הושלם ואושר ("בוצע") |
| Slice 3 - תזמון `valid_from` + חלון אחד + TZ חסין | ✅ הושלם ואושר ("בוצע") |
| Slice 4 - ביטול/עריכת grant מתוזמן | ✅ הושלם ואושר ("בוצע") |
| Slice 5 - עריכה/מחיקת מספר + cleanup | ✅ הושלם ואושר ("בוצע") |
| Slice 6 - תיקוני באגים (מסקירה + post-cleanup) | ✅ הושלם (2026-06-17) |

**טריגר מימוש:** "אפשר להתחיל" / "בוצע" (לפי slice) לפי [`feature-workflow.mdc`](../../.cursor/rules/feature-workflow.mdc).

**DB:** אין migration - `valid_from` / `expires_at` כבר קיימים ב-`phone_authorization_grants`.

### קבצים שכבר שונו (Slices 0-2)

| קובץ | מה נעשה |
|------|---------|
| `server/utils/grantValidity.js` | `NOT_ENDED_DT`, `ACTIVE_ON_DT` (ב-util בלבד; ב-repo בשימוש רק `NOT_ENDED` inline ב-`findAll`/`findOpenGrant`) |
| `server/repositories/authorizedPhone.repository.js` | `findAll` עם תת-שאילתה NOT_ENDED + `effective_grant_*`; `findOpenGrant` (Slice 3) |
| `server/services/authorizedPhone.service.js` | `nowIsrael`; `updateGrant`/`createGrant` עם `normalizeWallClockInput`; `findOpenGrant` + `OPEN_GRANT_EXISTS` |
| `client/src/types/authorizedPhone.type.ts` | `effective_grant_*` |
| `client/src/utils/grantUtils.ts` | helpers Slice 1 + `getGrantTemporalStatus`, `getPhoneStatusBadge*`, `getGrantBadge(grant,now)`, `getPhoneGrantStatus`; הוסרו `isGrantActive`/`isGrantFuture` |
| `client/src/hooks/useIsraelNowTick.ts` | tick מיושר-דקה + visibility refresh, פורמט `YYYY-MM-DDTHH:MM` |
| `client/src/components/authorized-phones/AuthorizedPhones.tsx` | `PhoneRow` עם `_grantStatus`/`_statusBadge`, סינון לפי סטטוס, `getRowId` |
| `client/src/components/authorized-phones/StatusBadge.tsx` | renderer קורא `data._statusBadge` |
| `client/src/constants/authorizedPhonesColumns.ts` | `ColDef<PhoneRow>` |
| `client/src/components/authorized-phones/AuthorizedPhoneDetailModal.tsx` | Slice 1 + rename + gating `future` + `useIsraelNowTick` |
| `client/src/components/authorized-phones/AuthorizedPhoneAddModal.tsx` | rename + `getPhoneStatusLabel`; Slice 3: מיד/מאוחר יותר, T-form; tick ל-previews |
| `client/src/pages/ManagementPage.tsx` | `handleExtendGrant → boolean`; `resetDetailErrors()`; `effective_grant_id` |

### קבצים שעודכנו ב-Slice 3

| קובץ | מה נעשה |
|------|---------|
| `server/utils/time.js` | `normalizeWallClockInput`, `israelDatetimeToMinute` |
| `server/services/authorizedPhone.service.js` | `createGrant`: `findOpenGrant`, `OPEN_GRANT_EXISTS`, ולידציות דקה; `updateGrant`: T-form |
| `client/src/utils/grantUtils.ts` | `addMinutesToWallClock`, `computeGrantDatetimeFromBase`, `formatLocalMinutePreview` |
| `AuthorizedPhoneAddModal.tsx` | מיד/מאוחר יותר, מטריצת min, T-form |
| `AuthorizedPhoneDetailModal.tsx` | שליחת T-form בעריכת סיום (יישור Slice 1) |
| `ManagementPage.tsx` | `valid_from` ב-create; ניתוק ב-T-form |

### קבצים שעודכנו ב-Slice 4

| קובץ | מה נעשה |
|------|---------|
| `server/repositories/authorizedPhone.repository.js` | `deleteGrant`; `updateGrant` עם `valid_from`+`expires_at` |
| `server/services/authorizedPhone.service.js` | `deleteGrant`; `updateGrant` מורחב (`GRANT_NOT_FUTURE`, `valid_from` לעתידי) |
| `server/controllers/authorizedPhone.controller.js` | `deleteGrant`; `valid_from` ב-PUT |
| `server/routes/authorizedPhone.router.js` | `DELETE .../grants/:grantId` |
| `client/src/types/authorizedPhone.type.ts` | `UpdateGrantPayload` עם `valid_from?` |
| `client/src/api/authorizedPhonesApi.ts` | `deleteGrant` |
| `client/src/react-query/authorizedPhones/` | `useDeleteGrantMutation` + export |
| `client/src/pages/ManagementPage.tsx` | handlers ביטול/עריכה מתוזמנת + `resetDetailErrors` |
| `client/src/components/authorized-phones/AuthorizedPhoneDetailModal.tsx` | ביטול/עריכה grant עתידי; הקפאת סטטוס בפאנל פתוח; טופס מבודד |

### קבצים שעודכנו ב-Slice 5

| קובץ | מה נעשה |
|------|---------|
| `attendance.repository.js` | `existsByAuthorizedPhone` |
| `attendance.service.js` | `existsByAuthorizedPhone` wrapper |
| `authorizedPhone.repository.js` | `deleteById` |
| `authorizedPhone.service.js` | `getUsage`, `deletePhone`, `update` עם guards + `PHONE_ALREADY_EXISTS` |
| `authorizedPhone.controller.js` | `getUsage`, `deletePhone` |
| `authorizedPhone.router.js` | `GET /:id/usage`, `DELETE /:id` |
| `authorizedPhone.type.ts` | `PhoneUsage`, `UpdateAuthorizedPhonePayload.phone?` |
| `authorizedPhonesApi.ts` | `getAuthorizedPhoneUsage`, `deleteAuthorizedPhone` |
| `authorizedPhones.keys/queries/mutations` | `usage` query + `useDeleteAuthorizedPhoneMutation` |
| `ManagementPage.tsx` | handlers עריכה/מחיקת מספר + error feedback לתיאור |
| `AuthorizedPhoneDetailModal.tsx` | banner שימוש פרואקטיבי, עריכת מספר (RHF+confirm), מחיקה |

### קבצים שעודכנו ב-Slice 6 (2026-06-17)

| קובץ | מה נעשה |
|------|---------|
| `authorizedPhone.service.js` | N2: `updateGrant` - `expires_at < valid_from` (מאפשר `==` ל-"נתק כעת") |
| `authorizedPhone.repository.js` | N4: מחיקת `findActiveGrant` + import `ACTIVE_ON_DT` |
| `authorizedPhones.mutations.ts` | 6.7+6.8: `useDeleteAuthorizedPhoneMutation` - `removeQueries` grants/usage; `invalidateQueries` רק `list()` |
| `AuthorizedPhoneDetailModal.tsx` | 6.1-6.5: `expiryMode` דינמי; מחיקת effect מת; שגיאות נפרדות; `effectiveStatus` בבאנר; מיון לקסיקוגרפי |

---

## שלבים רלוונטיים לפיצ'ר זה

מימוש ב-**slices** עם שערי אישור בין כל slice. בסיום - עדכון `docs/PRODUCT.md` ו-`project-overview.mdc`.

| Slice | תוכן | DB | Server | Client | UX |
|-------|------|----|--------|--------|-----|
| 0 | חיסול `NOW()` - תנאי סף | - | ✅ | - | - |
| 1 | עריכת שעת סיום (לא "הארכה") | - | ✅ | ✅ | ✅ |
| 2 | `effective_grant_*` + סטטוס חי + גריד | - | ✅ | ✅ | ✅ |
| 3 | תזמון `valid_from` + חלון אחד אטומי | - | ✅ | ✅ | ✅ |
| 4 | ביטול/עריכת grant מתוזמן | - | ✅ | ✅ | ✅ |
| 5 | עריכה/מחיקת מספר (ללא שימוש) | - | ✅ | ✅ | ✅ |
| 6 | תיקוני באגים (מסקירה + post-cleanup) | - | ✅ | ✅ | - |

- [x] Slice 0 - חיסול `NOW()`
- [x] Slice 1 - עריכת שעת סיום
- [x] Slice 2 - effective grant + סטטוס חי
- [x] Slice 3 - תזמון התחלה + חלון אחד
- [x] Slice 4 - ביטול/עריכה מתוזמנת
- [x] Slice 5 - עריכה/מחיקת מספר + cleanup
- [x] Slice 6 - תיקוני באגים

## In Scope / Out of Scope

**בפנים:**

- תזמון התחלה (`valid_from`) - ממשק ניהול בלבד
- תזמון/עריכת סיום (`expires_at`) - כולל קבוע עם "יפסיק ב-..."
- חלון הרשאה אחד לא-הסתיים (פעיל או מתוזמן) - אכיפה אטומית
- סטטוס בגריד: future / active / ending / ended (מודל validity כמו אברכים)
- סטטוס חי בלקוח (tick) - מעבר טאבים בלי refetch
- ביטול grant מתוזמן (מחיקה פיזית לפני התחלה)
- עריכת grant לפני התחלה: `valid_from` + `expires_at`
- עריכת grant אחרי התחלה: רק `expires_at`
- עריכת מספר + מחיקה מלאה - רק בלי דיווחי נוכחות
- חיסול `NOW()` / `CURDATE()` מדומיין grants - עקביות שרת פרודקשן ↔ XAMPP

**בחוץ:**

- אכיפת "מספר מורשה" בזמן שיחת טלפון (פיצ'ר/שלב נפרד)
- טאב נפרד "מתוזמנים" (מתוזמן תחת "פעילים" - NOT_ENDED)
- קישור הרשאה לסדר, התראות, יבוא מאקסל
- `grant_id` FK בטבלאות נוכחות

---

## שאלות פתוחות + החלטות שאושרו

| שאלה | החלטה | תאריך |
|------|--------|-------|
| presets "+X דק׳" בעריכת סיום | **מעכשיו + X** (זמן סיום מוחלט); datetime-local ממולא בפקיעה הנוכחית; **הערה רכה** (לא חסימה) אם מקצרים | 2026-06-02 |
| מסגרת UX עריכת סיום | **עריכה/שינוי** - לא "הארכה"; קיצור מותר ומכוון | 2026-06-02 |
| דיוק זמן grants | **דקות בלבד** - שניות `:00` בחישוב ובשמירה | 2026-06-02 |
| helpers לקוח (Slice 1) | **2 בלבד**: `serverDatetimeToInputValue`, `instantToIsraelLocal` | 2026-06-02 |
| **גבול תחתון בפאנל עריכת `expires_at` (grant פעיל)** | **`min = עכשיו`** (ישראל wall-clock); **לא** `valid_from`. סיום בעבר = רק **"נתק כעת"**, לא דרך פאנל העריכה | 2026-06-02 |
| **ניתוק מיידי vs עריכת סיום** | "נתק כעת" → `PUT` עם `expires_at = now` (T-form); `updateGrant` מאפשר `expires_at == valid_from` (ניתוק באותה דקה); `createGrant` דורש `expires_at > valid_from`; פאנל "שנה שעת סיום" → רק עתיד | 2026-06-02 / עודכן 2026-06-17 |
| ביטול grant מתוזמן (לפני התחלה) | **מחיקה פיזית** (hard delete) | 2026-06-02 |
| grant אחרי שהתחיל | רק עדכון `expires_at` (soft) | 2026-06-02 |
| סטטוס שמתיישן בגריד | **גזירה בלקוח** עם tick (`now` בישראל); לא invalidate על tick | 2026-06-02 |
| יישור למודל אברכים | כן: `effective_grant_*`, NOT_ENDED, future/active/ending/ended | 2026-06-02 |
| וריאנט זמן | **DATETIME** (דקות) - לא לייבא `validity.js` כמו שהוא (DATE) | 2026-06-02 |
| `NOW()` ב-SQL grants | **אסור** - "עכשיו בישראל" כפרמטר `?` מ-`toIsraelDatetime()` | 2026-06-02 |
| אטומיות "חלון אחד" | `findOpenGrant` בלבד (ללא טרנזקציה - מנהל יחיד) | 2026-06-04 |
| שליחת זמן ל-API | T-form שעון-קיר ישראל `YYYY-MM-DDTHH:MM` (אופציה ב', לא ISO) | 2026-06-04 |
| ולידציית `valid_from` | השוואה ברזולוציית דקה (מתיר דקה נוכחית) | 2026-06-04 |
| ביטול grant עתידי | Slice 4; gating Slice 2 מספיק עד אז | 2026-06-04 |
| מתוזמן בגריד | תחת טאב **"פעילים"** (NOT_ENDED), לא "פגי תוקף" | 2026-06-02 |
| `expires_at` ב-create | חייב `> valid_from` (לא רק `> now`) | 2026-06-02 |
| `valid_from` "מיד" | הלקוח **משמיט**; השרת מחשב `toIsraelDatetime(now)` | 2026-06-02 |
| `valid_from` בעבר | לא מותר (grace אופציונלי: עד דקה) | 2026-06-02 |
| פקיעה זמנית + התחלה מתוזמנת | משך פקיעה **יחסי ל-`valid_from`** | 2026-06-02 |
| קבוע פעיל | "יפסיק ב-..." + "נתק כעת" | 2026-06-02 |
| שם כפתור עריכת סיום | **"שנה שעת סיום"** (זמני) / **"הגדר שעת סיום"** (קבוע) - לא "הארך הרשאה" | 2026-06-02 |
| בדיקת שימוש למחיקת מספר | `attendance.service` (service-to-service), לא JOIN חוצה-repo | 2026-06-02 |
| `PUT` grant: `expires_at=null` אחרי זמני | **מותר** - הפיכה לקבוע (edge case מתועד) | 2026-06-02 |
| משלוח | slices עם שערי אישור; מסמך זה = מקור אמת יחיד | 2026-06-02 |
| **דפוס שגיאות mutations (ManagementPage)** | handler מחזיר `Promise<boolean>`; פאנל נסגר רק בהצלחה; `resetDetailErrors()` ב-close וב-row click; הצגת `fields?.expires_at ?? message` | 2026-06-02 |
| **פורמט השוואת זמן בלקוח (Slice 2)** | T-form אחיד `YYYY-MM-DDTHH:MM` - שדות שרת דרך `serverDatetimeToInputValue`, `now` דרך `instantToIsraelLocal`/`useIsraelNowTick` | 2026-06-03 |
| **רענון גריד ב-tick (Slice 2)** | חישוב `_statusBadge`/`_grantStatus` ב-`useMemo([data,now])` + `getRowId` - tick מיושר-דקה + visibility refresh; לא `invalidateQueries`, לא `refreshCells` | 2026-06-03 (עודכן 2026-06-17) |
| **`expires_at` בלקוח (Slice 2)** | exclusive: `ending` רק כש-`expires_at > now` (שונה מ-`valid_to` inclusive אצל אברך) | 2026-06-03 |

---

## מודל validity (DATETIME) - מקור אמת

### כלל "מורשה ברגע T"

```
valid_from <= T AND (expires_at IS NULL OR expires_at > T)
```

גבול **inclusive** ב-`valid_from`, **exclusive** ב-`expires_at` (פג בדיוק ב-`expires_at`).

### פרדיקטים SQL (פרמטר `?` = `nowIsrael` מ-`toIsraelDatetime(new Date())`)

| מושג (כמו אברכים) | SQL על alias `g` |
|-------------------|------------------|
| NOT_ENDED | `(g.expires_at IS NULL OR g.expires_at > ?)` |
| ACTIVE_ON | `(g.valid_from <= ? AND (g.expires_at IS NULL OR g.expires_at > ?))` - **שני** `?` זהים |
| OPEN_GRANT (חלון אחד) | NOT_ENDED **וגם** אין שורה אחרת עם NOT_ENDED לאותו `phone_id` |

**grant אפקטיבי** (לרשימה): השורה ה-NOT_ENDED עם `valid_from` **מוקדם ביותר** (`ORDER BY valid_from ASC LIMIT 1`) - מכסה פעיל-עכשיו וגם עתידי קרוב.

### סטטוס בלקוח (`getGrantTemporalStatus` - ✅ Slice 2)

מקביל ל-`getTemporalStatus` ב-`client/src/utils/validity.ts`, אבל:
- `now` ושדות grant בפורמט **`YYYY-MM-DDTHH:MM`** (T-form, דקות) - **לא** מחרוזת שרת גולמית ולא `new Date(serverString)`.
- `expires_at` **exclusive** (`>` ולא `>=` כמו `valid_to` אצל אברך).

| מצב | תנאי (לאחר המרה ל-T-form) |
|-----|---------------------------|
| `future` | `valid_from > now` |
| `active` | `valid_from <= now` ו-`expires_at == null` |
| `ending` | `valid_from <= now` ו-`expires_at > now` |
| `ended` | אחרת |

**מימוש:** `getGrantTemporalStatus(validFrom, expiresAt, now)` - interval-based; `getPhoneStatusBadge` / `getGrantBadge` / `getPhoneGrantStatus` קוראים לה.

**אוצר תצוגה:** `future` → "יופעל מ-DD/MM HH:MM"; `ending` → "יפוג ב-..."; `active` → "פעיל קבוע"; `ended` → "פג תוקף".

### כללי-זהב לקוח (חובה בכל slice עתידי)

1. **פורמט אחד:** השוואות סטטוס רק ב-`YYYY-MM-DDTHH:MM` - שדות שרת דרך `serverDatetimeToInputValue`, `now` דרך `instantToIsraelLocal` / `useIsraelNowTick`.
2. **גבול exclusive:** `ending` רק כש-`expires_at > now`.
3. **גריד + tick:** חישוב badge ב-`useMemo([data, now])` לתוך `PhoneRow._statusBadge`; `getRowId` חובה (מונע איפוס גלילה ב-tick).
4. **אל תשתמש** ב-`context`/`refreshCells` ל-ag-grid - pattern הנוכחי מספיק.

### זמן - חובה

- **שרת:** אין `NOW()` / `CURDATE()` ב-queries של grants. ראה `.cursor/rules/time-handling.mdc`.
- **לקוח:** השוואות סטטוס עם `now` מ-`Intl` + `Asia/Jerusalem` (helper משותף), לא `getHours()` על Date גולמי.
- **אחסון:** `valid_from` / `expires_at` כמחרוזות DATETIME wall-clock ישראל (`toIsraelDatetime`).

### מטריצת `min` ל-datetime-local (חובה לכל slice)

| הקשר | `min` ל-`valid_from` | `min` ל-`expires_at` | הערות |
|------|---------------------|----------------------|--------|
| **Slice 1** - עריכת grant **פעיל** | - | **עכשיו** | סיום מיידי = "נתק כעת" בלבד |
| **Slice 3** - יצירה "מיד" | (לא נשלח) | **עכשיו** | שרת מחשב `valid_from` |
| **Slice 3** - יצירה "מאוחר יותר" | **עכשיו** | **`valid_from`** | פקיעה יחסית להתחלה |
| **Slice 4** - עריכת grant **עתידי** | **עכשיו** | **`valid_from`** | שני השדות |
| **Slice 4** - עריכת grant **פעיל** | חסום | **עכשיו** | **אותו פאנל כ-Slice 1** |

> **אל תעתיק** את Slice 1 ל-AddModal בלי לשנות את ה-`min` - ביצירה מתוזמנת `expires_at` יכול להיות לפני "עכשיו" אם ההתחלה בעתיד.

### זמן - Slice 1 (עריכת `expires_at` על grant פעיל)

**לקוח (הצגה/השוואה):**
- מחרוזת שעון-קיר ישראל `YYYY-MM-DDTHH:MM` - בלי `new Date(serverString)`
- prefill `datetime-local`: `serverDatetimeToInputValue(expires_at)` או `instantToIsraelLocal(now+60min)` לקבוע
- השוואת קיצור: string compare על `YYYY-MM-DDTHH:MM`

**לקוח (שליחה ל-API):**
- ISO instant (`toISOString`) - כמו `AuthorizedPhoneAddModal`
- לפני שליחה: truncate לדקה (`seconds=0`)

**לקוח (ולידציה - 3 שכבות):**
1. `min={nowLocal}` על `datetime-local` (`nowLocal = instantToIsraelLocal(new Date())`)
2. reactive `isExpiryInPast` - חוסם submit + הודעה אדומה
3. re-submit guard ב-handler עם `instantToIsraelLocal` טרי + `submitPastError` (פאנל פתוח זמן רב)

**קדימות הודעות:** עבר (אדום) **או** קיצור (כתום) - לעולם לא שניהם. `isShorteningExpiry` רק כש-`newExpiry > now` **וגם** `< currentExpiry`.

**שרת:**
- `toIsraelDatetime(parseDate(iso))` - ממיר instant ל-wall-clock ישראל
- `updateGrant`: `expires_at >= valid_from` (מאפשר `==` ל-"נתק כעת"); UI חוסם עבר בפאנל עריכת סיום

---

## Slice 0 - חיסול `NOW()` (תנאי סף)

**מטרה:** יישור לדפוס `avreich`/`seder` ול-`time-handling.mdc` - `nowIsrael` כפרמטר `?`, בלי `NOW()` ב-SQL. **אין באג TZ פעיל** (אומת 2026-06-02: MySQL בפרודקשן IDT וב-XAMPP Asia/Jerusalem); השינוי = עקביות + הגנה אם `SYSTEM` timezone ישתנה. ללא שינוי UX גלוי.

### Server

| קובץ | שינוי |
|------|--------|
| `server/repositories/authorizedPhone.repository.js` | `findAll(nowIsrael)` עם NOT_ENDED inline; `insertGrant` בלי `COALESCE(?, NOW())`; `findOpenGrant` (Slice 3) |
| `server/services/authorizedPhone.service.js` | `nowIsrael` ב-`list` / `createGrant`; `valid_from` ברירת מחדל `nowIsrael`; ולידציית `expires_at` מול `nowIsrael` |
| `server/utils/grantValidity.js` | `NOT_ENDED_DT`, `ACTIVE_ON_DT` (הגדרות; ב-repo הישן שימש `findActiveGrant` - **נמחק ב-Slice 6**) |

**בדיקות (אושרו):** רגרסיה UI (הוספה זמנית, פעיל/פג), phpMyAdmin (`valid_from`/`expires_at`), אין `NOW()` ב-repo.

### סטטוס: ✅ הושלם ואושר ("בוצע") - 2026-06-02

---

## Slice 1 - עריכת שעת סיום (grant פעיל בלבד)

**מטרה:** מסגרת **עריכה/שינוי** (לא "הארכה"); presets מ-**עכשיו + X**; prefill; הערת קיצור; דיוק דקה; גבול תחתון = **עכשיו**.

### Server

- `updateGrant`: `expires_at > valid_from` ב-`createGrant`; ב-`updateGrant` - `expires_at >= valid_from` (מאפשר `==` לניתוק מיידי); `expires_at` בעבר מותר (ניתוק דרך "נתק כעת").

### Client

| קובץ | שינוי |
|------|--------|
| `AuthorizedPhoneDetailModal.tsx` | כפתורים "נתק כעת" / "שנה שעת סיום" / "הגדר שעת סיום"; פאנל "שינוי שעת סיום"; presets עכשיו+X; preview; ולידציה 3 שכבות; truncate שניות |
| `grantUtils.ts` | `serverDatetimeToInputValue`, `instantToIsraelLocal` |
| `ManagementPage.tsx` | `handleExtendGrant → Promise<boolean>`; `resetDetailErrors()` |

### UX/UI (מימוש בפועל)

- כפתורים: **"נתק כעת"** | **"שנה שעת סיום"** (זמני) / **"הגדר שעת סיום"** (קבוע)
- פאנל: כותרת **"שינוי שעת סיום"**; submit **"שמור"**
- מצבים: משך (presets = **עכשיו + X**) / datetime-local
- preview: **"סיום נוכחי: ... / סיום חדש: ..."** (לא "פעיל עד X → Y")
- `min` על datetime = **עכשיו** (ישראל)
- הודעת עבר: `שעת הסיום חייבת להיות בעתיד. לסיום מיידי השתמש ב"נתק כעת".`
- הודעת קיצור (כתום, רכה): `שעת הסיום החדשה מוקדמת מהנוכחית`
- פאנל **לא** נסגר על כשל API; שגיאות נמחקות ב-close וב-row click

### בדיקות ידניות

- [x] grant זמני פעיל: "שנה שעת סיום" → prefill = פקיעה נוכחית
- [x] grant קבוע פעיל: "הגדר שעת סיום" → prefill ≈ עכשיו+שעה
- [x] preset "+10 דק׳" → סיום = עכשיו+10; preview מציג סיום נוכחי/חדש
- [x] קיצור (עתידי אך לפני הנוכחי) → הערה כתומה; submit עובד
- [x] ניסיון סיום בעבר בפאנל → חסום + הודעה אדומה; "נתק כעת" עדיין עובד
- [x] כשל API → פאנל נשאר פתוח; שגיאה מוצגת; מעבר לטלפון אחר → שגיאה נמחקת

### סטטוס: ✅ הושלם ואושר ("בוצע") - 2026-06-02

---

## Slice 2 - `effective_grant_*` + סטטוס חי + גריד

**מטרה:** grant לא-הסתיים (כולל עתידי) לא "פג תוקף"; מעבר טאבים חי; תיקון helpers ישנים.

### Server (מימוש)

| שינוי | תיאור |
|-------|--------|
| `findAll` | תת-שאילתה correlated: grant NOT_ENDED עם `valid_from` מוקדם ביותר (`ORDER BY valid_from ASC LIMIT 1`) |
| שדות תגובה | `effective_grant_id`, `effective_grant_valid_from`, `effective_grant_expires_at` (**breaking** - החלפת `active_grant_*`) |
| `findOpenGrant` | בשימוש ב-`createGrant` (Slice 3) - NOT_ENDED לפי `expires_at` |
| ~~`findActiveGrant`~~ | הוסר ב-Slice 6 (N4) - לא היה בשימוש מאז Slice 3 |

### Client (מימוש)

| קובץ | שינוי |
|------|--------|
| `grantUtils.ts` | `getGrantTemporalStatus` interval-based; `getPhoneStatusBadge*`, `getGrantBadge(grant,now)`, `getPhoneGrantStatus`; הוסרו `isGrantActive`/`isGrantFuture` |
| `useIsraelNowTick.ts` | tick מיושר-דקה + visibility refresh, מחזיר `YYYY-MM-DDTHH:MM` |
| `AuthorizedPhones.tsx` | `PhoneRow` + `_grantStatus`/`_statusBadge`; סינון לפי סטטוס; `getRowId` |
| `StatusBadge.tsx` | `PhoneStatusCellRenderer` קורא `data._statusBadge` |
| מיגרציה rename | types, DetailModal, AddModal, ManagementPage, columns |

**התנהגות tick:** `now` מתעדכן במעבר הדקה (setTimeout מיושר + interval 60ש') וברענון visibility. כש-`now` עובר `expires_at` או `valid_from`, הסטטוס מתהפך **בלי** `invalidateQueries` - `useMemo` על `[data, now]` + `getRowId`. previews מבוססי "עכשיו" (DetailModal change-expiry, AddModal) משתמשים באותו `now`.

### Gating ב-DetailModal (מימוש - הכנה ל-Slice 3)

כש-`getPhoneGrantStatus === 'future'`:
- **אין** "נתק כעת" / "שנה שעת סיום"
- הודעה כחולה: "יופעל מ-..."
- כפתורי ביטול/עריכה grant עתידי - **רק Slice 4**

כש-`ending`: שעת הפקיעה מוצגת בתג העליון כ-"יפוג ב-..." (אין באנר כתום כפול).

`onExtendGrant` משתמש ב-`phone.effective_grant_id` (לא `isGrantActive` על היסטוריה).

### מה **לא** נכלל ב-Slice 2 (מכוון)

- אכיפת חלון-אחד ב-`createGrant` (Slice 3)
- יצירת grant עתידי מה-UI (Slice 3) - לכן תרחיש `future` בגריד נבדק במלואו רק אחרי Slice 3
- `handleDeactivate` guard ל-`future` (Slice 3 - אופציונלי; gating ב-UI מספיק כרגע)

### בדיקות ידניות

- [x] grant פעיל/זמני: סטטוס נכון בגריד ובמודאל
- [x] אחרי `expires_at` - מעבר ל"פגי תוקף" בלי רענון ידני (במעבר הדקה)
- [x] "נתק כעת" / "שנה שעת סיום" עובדים על grant פעיל
- [x] היסטוריה: badge נכון עם `getGrantBadge(grant, now)`
- [x] אין `isGrantActive` / `new Date(serverString)` ב-`grantUtils.ts`

### סטטוס: ✅ הושלם ואושר ("בוצע") - 2026-06-03

---

## Slice 3 - תזמון `valid_from` + חלון אחד + TZ חסין

**מטרה:** התחלה מתוזמנת; ולידציות; מניעת שני grants לא-הסתיימים; שליחת זמן כ-T-form שעון-קיר ישראל (אופציה ב').

### Server (מימוש)

| שינוי | תיאור |
|-------|--------|
| `normalizeWallClockInput` | [`server/utils/time.js`](../../server/utils/time.js) - בלי `new Date()` על קלט |
| `createGrant` | `findOpenGrant` + `OPEN_GRANT_EXISTS`; `valid_from` ברזולוציית דקה; `expires_at > valid_from` |
| `updateGrant` | `normalizeWallClockInput` על `expires_at` (יישור Slice 1) |
| טרנזקציה | **לא** - החלטה 2026-06-04 |

### Client (מימוש)

| קובץ | שינוי |
|------|--------|
| `grantUtils.ts` | `addMinutesToWallClock`, `computeGrantDatetimeFromBase` |
| `AuthorizedPhoneAddModal.tsx` | מיד/מאוחר יותר; מטריצת min; T-form; פקיעה יחסית ל-`valid_from` |
| `AuthorizedPhoneDetailModal.tsx` | עריכת סיום + ניתוק ב-T-form |
| `ManagementPage.tsx` | `valid_from` רק ב-"מאוחר יותר" |

### הגנות (החלטות)

- **לא** `handleDeactivate` guard ל-`future` - gating Slice 2 מספיק; ביטול grant ב-Slice 4.
- `OPEN_GRANT_EXISTS` - הודעת שרת ב-AddModal (`error.message`).

### סטטוס: ✅ הושלם ואושר ("בוצע") - 2026-06-07

---

## Slice 4 - ביטול/עריכת grant מתוזמן

**תלות:** Slice 3 (חייבים grants עתידיים ב-DB).

### Server (מימוש)

| Method | Path | תיאור |
|--------|------|-------|
| `DELETE` | `/api/authorized-phones/:id/grants/:grantId` | רק אם `valid_from > now` (עתידי) - hard delete; `GRANT_NOT_FUTURE` 409 |
| `PUT` | `/api/authorized-phones/:id/grants/:grantId` | Body: `{ valid_from?, expires_at? }` - לפני התחלה: שניהם; אחרי: רק `expires_at` |

### Client (מימוש)

- `DetailModal`: באנר עשיר + **"בטל הרשאה מתוזמנת"** + **"שנה תזמון"** ל-`future`.
- פאנל עריכה: `valid_from` datetime בלבד; `expires_at` משך/תאריך יחסי להתחלה; T-form.
- **הקפאת `effectiveStatus`** כל עוד פאנל פתוח (מונע קריסה בטיק).
- `deleteGrant` API + `useDeleteGrantMutation`; `UpdateGrantPayload` מורחב.
- **דפוס שגיאות:** `boolean` return, `resetDetailErrors`, בלוק שגיאות כולל `fields.valid_from`.

### סטטוס: ✅ הושלם ואושר ("בוצע")

---

## Slice 5 - עריכה/מחיקת מספר (ללא שימוש)

### Server (מימוש)

| Method | Path | תיאור |
|--------|------|-------|
| `GET` | `/api/authorized-phones/:id/usage` | `{ has_usage }` - ל-UX פרואקטיבי |
| `DELETE` | `/api/authorized-phones/:id` | רק בלי שימוש; CASCADE grants; `PHONE_HAS_USAGE` 409 |
| `PUT` | `/api/authorized-phones/:id` | `phone` חסום עם שימוש; `description` תמיד; `PHONE_ALREADY_EXISTS` על מספר כפול |

| קובץ | תפקיד |
|------|--------|
| `attendance.repository.js` | `existsByAuthorizedPhone` |
| `attendance.service.js` | wrapper service-to-service |
| `authorizedPhone.service.js` | `getUsage`, `deletePhone`, refactor `update` |

שגיאות: `PHONE_HAS_USAGE` 409 (ללא `details`).

### Client (מימוש)

- `GET /:id/usage` ב-DetailModal (enabled on open) - banner פרואקטיבי
- עריכת מספר (RHF + checkbox confirm); מחיקה (confirm inline)
- `deleteAuthorizedPhone` + `useDeleteAuthorizedPhoneMutation`
- feedback לשגיאת עדכון תיאור

### סטטוס: ✅ הושלם ואושר ("בוצע") - 2026-06-16

**Cleanup (2026-06-16):** `{ has_usage }` בלבד (EXISTS); שגיאות inline; בלוק ניהול-מספר בתחתית; `isSavingPhone` + `onClearPhoneErrors`; טיפול `usageError`.

---

## Slice 6 - תיקוני באגים (מסקירה + post-cleanup)

**תלות:** Slice 5 מאושר.

### באגים מ-Slice 6 (מסקירה מקורית)

| # | חומרה | תיאור | סטטוס |
|---|--------|--------|--------|
| 6.1 | Medium | grant עתידי **קבוע** (`expires_at=null`) - "ערוך מועדים" תקוע / שמור disabled | ✅ `expiryMode: 'duration'` כשאין `expires_at` |
| 6.2 | Medium | **State leak** במעבר שורות (`phone.id`) - פאנלים לא מתאפסים | ⚠️ חלקי: נמחק `useEffect` מת על `!isOpen`; דליפה על `phone.id` - **לא תוקן** |
| 6.3 | Low | הודעת שגיאה שגויה בפאנל grant מתוזמן | ✅ `scheduledStartPastError` + `scheduledExpiryInvalidError` |
| 6.4 | Low | banner "פעיל עד" משתמש ב-`grantStatus` חי במקום `effectiveStatus` | ✅ |
| 6.5 | Low | מיון היסטוריה: `new Date(b.created_at)` (סיכון TZ) | ✅ השוואת מחרוזות לקסיקוגרפית |
| 6.6 | Low | אין בדיקות אוטומטיות | ⬜ דחוי |

### באגים שנמצאו אחרי Slice 5 cleanup (2026-06-16)

| # | חומרה | תיאור | סטטוס |
|---|--------|--------|--------|
| 6.7 | **Medium** | Race אחרי מחיקת מספר - 4×404 על grants/usage | ✅ `removeQueries` + `invalidateQueries(list())` בלבד |
| 6.8 | Low | `liveDetailPhone` fallback עד `close()` | ✅ נפתר עם 6.7 |
| 6.9 | Low | `console.error` על כל `AppError` כולל 404 תפעולי | ⬜ דחוי |
| 6.10 | Low | preview "משך זמן" לא מתעדכן עם tick | ✅ `now` ב-`newExpiryLocal` memo; tick מיושר-דקה |

### סדר מימוש (בוצע 2026-06-17)

1. N2 + N4 (שרת)
2. 6.7+6.8 (React Query)
3. 6.1-6.5 (DetailModal)
4. תיעוד

### סטטוס: ✅ הושלם (6.1-6.5, 6.7-6.8, 6.10, N2, N4). דחויים: 6.2 (phone.id leak), 6.6, 6.9. N1/N3/N5/N6 מחוץ לסקופ.

---

## שלב 1 - DB

אין שינוי סכימה.

```sql
-- אין להריץ SQL לפיצ'ר זה.
```

### סטטוס: ✅ אין צורך ב migration

---

## שלב 2 - Server (סיכום endpoints לאחר כל ה-slices)

| Method | Path | Auth | תיאור |
|--------|------|------|-------|
| `GET` | `/api/authorized-phones` | JWT | רשימה + grant אפקטיבי (`effective_grant_*`) - **מימוש Slice 2** |
| `POST` | `/api/authorized-phones` | JWT | יצירת מספר (ללא grant) |
| `PUT` | `/api/authorized-phones/:id` | JWT | Body: `{ phone?, description? }`; מספר חסום עם שימוש |
| `DELETE` | `/api/authorized-phones/:id` | JWT | מחיקה מלאה רק בלי שימוש; `PHONE_HAS_USAGE` 409 |
| `GET` | `/api/authorized-phones/:id/usage` | JWT | `{ has_usage }` |
| `GET` | `/api/authorized-phones/:id/grants` | JWT | היסטוריה |
| `POST` | `/api/authorized-phones/:id/grants` | JWT | Body: `{ expires_at?, valid_from? }` - חלון אחד, ולידציות |
| `PUT` | `/api/authorized-phones/:id/grants/:grantId` | JWT | Body: `{ valid_from?, expires_at? }` - T-form; grant עתידי: שני השדות; grant פעיל: רק `expires_at`; `updateGrant`: מותר `expires_at == valid_from` ל-"נתק כעת" |
| `DELETE` | `/api/authorized-phones/:id/grants/:grantId` | JWT | hard delete - רק grant עתידי |

> עודכן ב-`.cursor/rules/project-overview.mdc` ו-`server.mdc` (Slice 5); `updateGrant` validation עודכן ב-Slice 6 (N2).

### סטטוס: ✅ הושלם (Slices 0-6)

---

## שלב 3 - Client (סיכום קבצים)

| קובץ | Slice 2 | נשאר ל-Slices 3-5 |
|------|---------|-------------------|
| `types/authorizedPhone.type.ts` | ✅ `effective_grant_*` | `valid_from?` ב-AddPhonePayload |
| `utils/grantUtils.ts` | ✅ temporal + badges | - |
| `hooks/useIsraelNowTick.ts` | ✅ | - |
| `components/authorized-phones/AuthorizedPhones.tsx` | ✅ | - |
| `components/authorized-phones/StatusBadge.tsx` | ✅ | - |
| `constants/authorizedPhonesColumns.ts` | ✅ | - |
| `components/authorized-phones/AuthorizedPhoneDetailModal.tsx` | ✅ כל ה-slices + Slice 6 bugfixes |
| `components/authorized-phones/AuthorizedPhoneAddModal.tsx` | ✅ Slice 3 מלא |
| `pages/ManagementPage.tsx` | ✅ כל mutations + handlers |
| `api/authorizedPhonesApi.ts` | ✅ DELETE phone/grant + usage |
| `react-query/authorizedPhones/` | ✅ כל mutations (כולל delete phone fix Slice 6) |

### סטטוס: ✅ הושלם (Slices 0-6)

---

## שלב 4 - UX/UI (סיכום)

- **AddModal:** מיד / מאוחר יותר; תקצירי זמן; פקיעה יחסית להתחלה בזמני מתוזמן.
- **DetailModal:** "פעיל עד" בולט (מוקפא ב-`effectiveStatus` כשפאנל פתוח); שנה שעת סיום (grant פעיל); נתק; grant עתידי - gating + ביטול/עריכה (Slice 4); ניהול מספר (Slice 5).
- **גריד:** NOT_ENDED ב"פעילים" (כולל עתידי); סטטוס מתעדכן חי; עתידי כחול.
- **datetime-local:** `min` לפי **מטריצת הזמן** (לא תמיד "עכשיו").

### Edge cases

| מקרה | התנהגות |
|------|---------|
| שני POST grants במקביל | אחד מצליח, השני `OPEN_GRANT_EXISTS` |
| grant עתידי + ניסיון grant נוסף | 409 |
| **עריכת סיום לעבר (פאנל "שנה שעת סיום")** | **חסום ב-UI** (3 שכבות); לסיום מיידי: **"נתק כעת"** |
| **"נתק כעת"** | `PUT` עם `expires_at = now` (T-form) - מותר גם כש-`now == valid_from` (Slice 6 / N2) |
| grant עתידי ב-DetailModal | **אין** "נתק"/"שנה שעת סיום"; ביטול/עריכה מתוזמנת (Slice 4) |
| מחיקת מספר ללא דיווחים | מודאל נסגר; אין refetch ל-grants/usage (Slice 6 / 6.7) |
| tick בגריד | מעבר סטטוס במעבר הדקה בלי refetch; visibility refresh; `getRowId` מונע איפוס גלילה |
| מחיקת מספר עם דיווחים | 409 + הודעה ברורה |
| שעון דפדפן לא ישראל | סטטוס לפי `Asia/Jerusalem` ב-helper |

### סטטוס: ✅ הושלם (Slices 0-6)

---

## קריטריוני קבלה

### Slice 0
- [x] אין `NOW()` / `CURDATE()` ב-SQL של `authorizedPhone.repository`
- [x] רגרסיה ידנית: הוספה זמנית, פעיל לפני פקיעה / פג אחרי
- [x] phpMyAdmin: `valid_from` / `expires_at` תואמים שעון ישראל

### Slice 1
- [x] כפתור "שנה שעת סיום" (זמני) / "הגדר שעת סיום" (קבוע)
- [x] datetime-local ממולא בפקיעה הנוכחית (או עכשיו+שעה לקבוע)
- [x] "+10 דק׳" קובע סיום ל-**עכשיו+10**; preview: **"סיום נוכחי / סיום חדש"**
- [x] קיצור (עתידי אך לפני הנוכחי) מותר; הערה כתומה
- [x] סיום **בעבר** חסום בפאנל; "נתק כעת" עובד
- [x] כשל API: פאנל נשאר; שגיאות נמחקות ב-close/row click
- [x] expires_at נשמר עם שניות :00

### Slice 2
- [x] אחרי `expires_at` השורה עוברת ל"פגי תוקף" **בלי** רענון ידני (tick מיושר-דקה + `getRowId`)
- [x] סטטוס פעיל/זמני/פג נכון בגריד ובמודאל
- [x] gating `future` ב-DetailModal (מוכן - ייבדק עם נתונים אחרי Slice 3)
- [x] `isGrantActive`/`isGrantFuture` הוסרו; אין `new Date(serverString)` ב-`grantUtils.ts`
- [x] grant עתידי בגריד "יפעל ב-..." - נבדק ב-Slice 3

### Slice 3
- [x] "מאוחר יותר" שולח `valid_from`; "מיד" לא שולח `valid_from`
- [x] זמני מתוזמן: `expires_at` = `valid_from` + משך
- [x] לא ניתן ליצור שני grants לא-הסתיימים (כולל שני עתידיים)
- [x] AddModal משתמש ב-helpers + מטריצת min + T-form (אופציה ב')
- [x] דקה נוכחית כ-`valid_from` לא נדחית
- [x] רגרסיה Slice 1 (שנה שעת סיום / נתק כעת) אחרי T-form

### Slice 4
- [x] ביטול grant עתידי - נעלם מההיסטוריה (hard delete)
- [x] עריכת `valid_from` לפני התחלה; חסום אחרי התחלה
- [x] grant פעיל: reuse פאנל Slice 1 (ללא רגרסיה)
- [x] באג-הטיק: פאנל עריכה נשאר פתוח כשהדקה עוברת

### Slice 5
- [x] פתיחת מודאל → banner נעילה כשיש שימוש (בלי מספרים); כפתורי ערוך/מחק כשאין
- [x] עריכת מספר ללא דיווחים - עובד (+ confirm)
- [x] מחיקת מספר ללא דיווחים - עובד
- [x] עם דיווחים - רק תיאור; banner מידע
- [x] מספר כפול → `PHONE_ALREADY_EXISTS`
- [x] cleanup: שגיאות inline; ביטול מנקה שגיאות; Enter+trim; כשל GET /usage

### Slice 6
- [x] N2: "נתק כעת" עובד גם כש-`now == valid_from`
- [x] N4: `findActiveGrant` נמחק
- [x] 6.7+6.8: מחיקת מספר בלי 404 על grants/usage
- [x] 6.1: `expiryMode` דינמי ב"ערוך מועדים"
- [x] 6.3: הודעות שגיאה נפרדות (התחלה vs סיום)
- [x] 6.4: באנר "פעיל עד" מוקפא עם `effectiveStatus`
- [x] 6.5: מיון היסטוריה לקסיקוגרפי
- [ ] 6.2 (phone.id leak) - לא תוקן
- [ ] 6.6, 6.9 - דחויים
- [x] 6.10 - preview משך זמן + tick מיושר-דקה

### כללי
- [x] כל טפסים חדשים/מעודכנים ב-react-hook-form
- [x] `docs/PRODUCT.md` + `project-overview.mdc` מעודכנים בסיום

---

## יומן שינויים

| תאריך | שלב | תיאור |
|-------|-----|-------|
| 2026-06-02 | תכנון | מסמך פיצ'ר נוצר מאינטייק + ניתוח קוד + החלטות TZ/validity |
| 2026-06-02 | Slice 0 | `grantValidity.js`; repo/service בלי `NOW()`; אומת MySQL IDT - מטרה עקביות |
| 2026-06-02 | Slice 0 | אישור "בוצע" - רגרסיה UI + phpMyAdmin |
| 2026-06-02 | Slice 1 | עריכת שעת סיום; helpers; ולידציית שרת; DetailModal UX |
| 2026-06-02 | Slice 1 bugfix | פאנל לא נסגר על כשל; `resetDetailErrors`; preview חדש; `handleExtendGrant → boolean` |
| 2026-06-02 | Slice 1 bugfix | גבול תחתון = **עכשיו** (לא valid_from); 3 שכבות ולידציה; קדימות הודעות עבר/קיצור |
| 2026-06-02 | תיעוד | עדכון מסמך: מטריצת min, gating Slice 2, edge cases, קריטריונים - לצ'אט חדש |
| 2026-06-02 | Slice 1 | אישור "בוצע" - בדיקה ידנית עברה |
| 2026-06-03 | Slice 2 | `effective_grant_*`; `findAll` NOT_ENDED; `getGrantTemporalStatus`; `useIsraelNowTick`; גריד עם `PhoneRow`/`getRowId`; gating future |
| 2026-06-03 | Slice 2 | אישור "בוצע" - בדיקה ידנית עברה |
| 2026-06-03 | תיעוד | עדכון מסמך: מימוש Slice 2, כללי-זהב לקוח, הכנות Slice 3-5 |
| 2026-06-04 | Slice 3 | `findOpenGrant`, `OPEN_GRANT_EXISTS`, T-form wall-clock, AddModal מיד/מאוחר, יישור Slice 1 |
| 2026-06-04 | החלטות | ללא טרנזקציה; TZ אופציה ב'; ולידציית דקה; ביטול עתידי ב-Slice 4 |
| 2026-06-07 | Slice 3 | אישור "בוצע" - בדיקה ידנית עברה |
| 2026-06-07 | Slice 4 | `deleteGrant`; `updateGrant` עם `valid_from`; DetailModal ביטול/עריכה; הקפאת סטטוס |
| 2026-06-12 | Slice 4 | אישור "בוצע" - בדיקה ידנית עברה |
| 2026-06-12 | Slice 5 | `existsByAuthorizedPhone`; `GET /:id/usage`; `DELETE /:id`; guards ב-`update`; DetailModal ניהול מספר |
| 2026-06-16 | Slice 5 cleanup | `{ has_usage }` בלבד (EXISTS); inline errors; בלוק ניהול-מספר בתחתית; `isSavingPhone` + `onClearPhoneErrors` |
| 2026-06-16 | Slice 5 | אישור "בוצע" - בדיקה ידנית + cleanup |
| 2026-06-17 | Slice 6 | תיקוני באגים: N2 (`updateGrant` `<`), N4 (מחיקת `findActiveGrant`), 6.7+6.8 (race מחיקה), 6.1-6.5 (DetailModal). 6.6/6.9 דחויים מתועדים; N1 מחוץ לסקופ |
| 2026-06-17 | תיעוד | עדכון `PRODUCT.md`, `project-overview.mdc`, `server.mdc`, `temporary-authorized-phones.md` - יישור למצב נוכחי; `PRODUCT.md` - סטטוס חי מיושר-דקה |
| 2026-06-17 | tick fix | `useIsraelNowTick`: tick מיושר-דקה + visibility refresh (במקום interval 30ש'). DetailModal: `now` ב-`newExpiryLocal` memo. AddModal: `useIsraelNowTick` ל-previews/ולידציות. 6.10 ✅ |

---

## המשך עבודה

1. ~~Slices 0-6~~ - הושלמו. הפיצ'ר **סגור**.
2. עבודה עתידית אופציונלית (לא חוסמת): 6.2 phone.id leak, 6.6 בדיקות, 6.9 לוגים.
3. מערכת טלפונית (אכיפת מספר מורשה בזמן שיחה) - פיצ'ר נפרד.
