---
name: takanon m1 server stage2
overview: "שלב 2 (Server) של לוח השנה M1 במבנה 2-pre/2a/2b: יחידת תשתית שמקימה את הסטנדרט החדש (server-principles, גבול שגיאות מרכזי, withTransaction, node:test, תיקוני מטא), ואז CRUD תקופות ותבניות, ואז resolver טהור ועריכת-יום - הכל בקבצים חדשים, אפס שינוי התנהגות בקוד קיים."
todos:
  - id: pre-infra
    content: "2-pre: גבול שגיאות ב-app.js (fallback מדוסקרמן + headersSent guard) + utils/withTransaction.js + סקריפט npm test + בדיקת דסקרימינטור"
    status: completed
  - id: pre-rule
    content: "2-pre: יצירת .cursor/rules/server-principles.mdc (אופרטיבי) + docs/server-principles.md (rationale)"
    status: completed
  - id: pre-meta
    content: "2-pre: תיקוני מטא - feature-workflow, stage-kickoff, excel-import, time-handling, client.mdc, server.mdc"
    status: completed
  - id: pre-verify
    content: "אימות 2-pre: npm test ירוק (8/8) + עליית האפליקציה המעודכנת + smoke מעטפת שגיאות זהה; בוצע 14.7"
    status: completed
  - id: 2a-foundation
    content: "2a: calendar.repository (תקופות+תבניות) + calendar.validate טהור + בדיקות"
    status: completed
  - id: 2a-http
    content: "2a: calendar.service + controller + router + mount ב-app.js + wrapper ב-seder.service + רישום constraints ב-dbError.mapper"
    status: completed
  - id: 2a-verify
    content: "אימות 2a: בדיקות + הרצת CRUD חי; עדכון תיעוד endpoints; שער אישור; בוצע 15.7"
    status: completed
  - id: 2b-resolver
    content: "2b: calendar.resolver.js טהור (הכרעת יום/סדר/שעות/מקור) + בדיקות יחידה מלאות"
    status: completed
  - id: 2b-days
    content: "2b: GET /days (טווח, batch) + PUT /days/:date (replace-מלא בטרנזקציה, קלט יחסי/מוחלט) + DELETE /days/:date"
    status: completed
  - id: 2b-close
    content: אימות 2b + עדכון מסמך הפיצ'ר (סטטוס, החלטות, יומן) + project-overview; סגירת שלב
    status: completed
isProject: true
---

## שלב 2 - Server: לוח שנה / ימי פעילות (M1, חלק א')

הפניות: [docs/features/takanon-m1-calendar.md](docs/features/takanon-m1-calendar.md) (מקור-האמת לסקופ) ·
[docs/takanon-roadmap.md](docs/takanon-roadmap.md) · שלב 1 (DB) בוצע ואומת - 4 הטבלאות קיימות.

### החלטות נעולות (מהדיון, 14.7)

- **מבנה מדורג:** 2-pre (תשתית סטנדרט) ← 2a (CRUD תצורה) ← 2b (resolver + עריכת יום). שער אישור בסוף כל תת-יחידה.
- **גישת נתוני סדרים:** service-to-service - wrapper דק ב-`seder.service`; `calendar.repository` נוגע רק בטבלאות הלוח.
- **`PUT /days/:date`:** replace-מלא, delete-then-insert בטרנזקציה אחת.
- **תקרת טווח `GET /days`:** 366 יום (כמו export; המסמך יעודכן - כתוב שם "כמו summary").
- **`updated_by`:** מ-`req.user.userId` בכל כתיבה.
- **קובץ ראוטר:** `calendar.router.js` (תיקון typo במסמך הפיצ'ר: `calendar.routes.js`).
- **סטנדרט חדש:** כל הקוד לפי server-principles שנוצר ב-2-pre; calendar = הדוגמה הקנונית הראשונה.
- **Phone checkpoint:** אין השפעה - הטלפון לא קורא/כותב לטבלאות הלוח, לא עובר דרך `app.js` של השרת, ואף טבלה קיימת לא משתנה.

---

### 2-pre - תשתית הסטנדרט

הכל אדיטיבי; אפס שינוי התנהגות לקוד קיים (השירותים הקיימים ממפים שגיאות בעצמם - ה-fallback לא נגיש עבורם).

**1. `server/utils/dbError.mapper.js`** - הוספת export חדש `isMysqlError(err)`: מזהה שגיאת mysql2 לפי `sqlMessage !== undefined || sqlState !== undefined || /^(ER_|WARN_|PROTOCOL_)/.test(err.code)`. בלי לשנות שום פונקציה קיימת.

**2. `server/app.js`** - ב-error middleware המרכזי, שתי תוספות בראשו:
   - guard: אם `res.headersSent` - האצלה ל-`next(err)` (ה-`_next` הקיים הופך ל-`next`).
   - fallback: אם `err` אינו `AppError` ו-`isMysqlError(err)` - החלפתו ב-`mapDbError(err)` לפני בניית ה-payload.

**3. `server/utils/withTransaction.js`** - חדש: `withTransaction(fn)` - getConnection ← beginTransaction ← `await fn(conn)` ← commit והחזרת התוצאה; ב-catch rollback ו-rethrow; ב-finally release. JSDoc קצר. הקוד הישן (5 קבצים עם הטקס הידני) לא נוגעים בו.

**4. `server/package.json`** - `"test": "node --test"`.

**5. `server/utils/dbError.mapper.test.js`** - בדיקת `node:test` לדסקרימינטור: שגיאת ER_DUP_ENTRY עם sqlMessage ← true; AppError ← false; TypeError ← false; שגיאה עם code שאינו mysql (למשל ENOENT בלי sqlState) ← false; PROTOCOL_CONNECTION_LOST ← true.

**6. `.cursor/rules/server-principles.mdc`** - חדש. frontmatter: description + globs `server/**` + alwaysApply: false. יעד ~150-200 שורות, שפה אופרטיבית, נימוק של שורה לכל היותר. סדר הסעיפים (הפעלת-סוכן קודם):
   1. שימוש ב-rule + סימן-אימות (`[server-principles פעיל]`) + **היררכיית הכרעה**: הנחיית משתמש ← מסמך פיצ'ר (ה-מה) ← principles (ה-איך לקוד חדש) ← server.mdc והקוד הקיים (מצאי; לומדים מה, לא איך) ← best practice כללי. סתירה חוצת-ציר - עצירה והצפה.
   2. **בעלות ושינוי:** שינוי בקובץ = החלטה ארכיטקטונית; סוכן לא עורך אותו במסגרת משימת פיתוח; מסלול: הצעה מנומקת ← אישור מפורש ← משימה ייעודית + שורת יומן.
   3. **מנגנון חריגה:** עצירה לפני מימוש, הצפת הסתירה, נימוק + trade-offs, סיווג חד-פעמית/שינוי-rule; חריגה מאושרת מתועדת ביומן מסמך הפיצ'ר.
   4. **פרוטוקול מגע בקוד קיים:** שלושת השלבים; איסורים (שינוי exports/קודי שגיאה/הזזת קבצים/קומיטי ניקוי); "הסטנדרט נצמד לקוד, לא לקבצים".
   5. **מפת שכבות ותלויות:** הפניה ל-server.mdc לשכבות; היררכיה דומיינית ליבה (user/avreich/seder/calendar) מול תפעולי (attendance/bonus/reminder/authorizedPhone); ליבה←תפעולי אסור; מעגלים חדשים אסורים; חוזה פנימי = פונקציית service מיוצאת עם JSDoc; טרנזקציה משותפת = העברת `conn`.
   6. **אנטומיית דומיין חדש:** router / controller / service / validate / מודול-לוגיקה-טהור / repository / בדיקות צמודות; naming `<domain>.<purpose>.js`.
   7. **Controllers:** async דק בלי try/catch (Express 5), פרסור ← service ← תגובה.
   8. **Services:** נרטיב use-case; מבחן הלקמוס (בדיק בלי mocks = מודול טהור); פרוטוקול צמיחה (אשכול חדש = קובץ נושא חדש); בלי עטיפת rethrow גורפת.
   9. **Repositories:** SQL פרמטרי, `conn = db` אחרון, בעלות מוטציות, JOIN קריאה מתועד, הזרקת `today`.
   10. **Error handling:** זריקת `AppError`; הגבול המרכזי ממפה; רישום constraints חדשים ב-mapper; pre-check ל-409 ידידותי.
   11. **טרנזקציות:** כל ריבוי-כתיבות דרך `withTransaction`; ה-service מחזיק את הגבול.
   12. **ולידציה:** מודול `<domain>.validate.js` טהור ל-payload לא-טריוויאלי; מחזיר מנורמל או זורק `AppError` עם fields.
   13. **Helpers/Utils - עץ החלטה:** 4 המדרגות; utils = עלים נושאיים; איסור קבצי-סל; קידום מכוון ב-PR הצורך.
   14. **פירוק פונקציות:** 3 טריגרים מחייבים + 3 איסורי-פיצול (שם עצמאי, 6+ פרמטרים, שרשרת-לא-קריאה).
   15. **בדיקות:** `node:test` חובה למודולים טהורים עסקיים; צמוד-קובץ; אין HTTP/DB/coverage/framework.
   16. **API evolution:** אסור שינוי-שובר בלי מסמך פיצ'ר + אישור; אדיטיבי מותר + תיעוד; endpoint חדש לפי הקונבנציות; אין versioning; תיעוד = חלק מהגדרת-גמר.
   17. **זמן:** הפניה ל-time-handling.mdc + כלל הזרקת `today` מה-service.
   18. **תלויות חיצוניות:** אין חבילה חדשה בלי אישור מפורש.
   19. **דוגמה קנונית:** `calendar` נכון לסיום שלב 2 - ממחישה ולא מחייבת; בסתירה העקרונות גוברים והסתירה מדווחת; העתקה עוברת את מבחני-הלקמוס.
   20. **הוחלט לא עכשיו:** TS לשרת, ORM, pino, zod, OpenAPI/DI/versioning, ריפקטור services קיימים, charset ה-pool.
   21. שורת "עודכן לאחרונה" + יומן מיני.

**7. `docs/server-principles.md`** - חדש: ה-rationale המלא - הראיות (services של 1,478/889 שורות, פונקציות 334/318, מעגל `attendance↔bonus`, דליפת `ER_DUP_ENTRY` בגבול), הנימוק המלא פר-עקרון, נשקל-ונדחה עם סיבות, וה-trade-offs. לא rule - לא נטען אוטומטית.

**8. תיקוני מטא (שורה-שתיים כל אחד):**
   - `feature-workflow.mdc`: יחידת Server במסמך פיצ'ר כפופה ל-server-principles ומצהירה התאמה.
   - `stage-kickoff.mdc`: פרסונת "מתכנת שרת סניור" (לוגיקת צד-שרת ← server-principles) + עדכון שורת סימן-האימות.
   - `excel-import.mdc`: הערה שתבניות הקוד קודמות ל-principles - ה-מה מחייב, ה-איך לפי principles.
   - `time-handling.mdc`: הוספת description + globs (`server/**/*.js`, `client/src/**/*.ts`, `client/src/**/*.tsx`).
   - `client.mdc`: הוספת description + globs `client/**`.
   - `server.mdc`: שורת "לקוד חדש server-principles גובר על הדוגמאות כאן" + הערה שטבלת ה-endpoints הקנונית היא project-overview (endpoints חדשים מתועדים רק שם).

**אימות 2-pre:** `npm test` ירוק; עליית שרת; smoke ידני על login + רשימת אברכים + שגיאת כפילות (למשל יצירת סדר בשם קיים) - לוודא מעטפת שגיאה זהה לקודם. דיווח ועצירה לשער אישור.

---

### 2a - CRUD תצורה (תקופות + תבניות שבועיות)

קבצים חדשים: `routes/calendar.router.js` (עם `router.use(verifyToken)`), `controllers/calendar.controller.js`, `services/calendar.service.js`, `services/calendar.validate.js` (+ בדיקות), `repositories/calendar.repository.js`. עריכות: mount ב-`app.js`; wrapper `listActiveSedarimBasic()` ב-`seder.service` (id, name, start_time, end_time של `is_active=1`); רישום 3 ה-constraints של הלוח ב-`dbError.mapper` (`uq_seder_pattern_from` ← `PATTERN_EXISTS`, `uq_day_override_date`/`uq_seder_override_date` ← קודים ייעודיים ל-race).

Endpoints (לפי מסמך הפיצ'ר):

| Method | Path | עיקר |
|---|---|---|
| GET | `/api/calendar/periods` | ממוין לפי `start_date` |
| POST | `/api/calendar/periods` | ולידציה + בדיקת חפיפה בטרנזקציה; `PERIOD_OVERLAP` 409 |
| PUT | `/api/calendar/periods/:id` | אותה ולידציה; 404 אם לא קיים |
| DELETE | `/api/calendar/periods/:id` | overrides נשארים (עצמאיים) |
| GET | `/api/calendar/patterns` | תבנית אפקטיבית (לפי `effective_from <= today` המאוחרת) + היסטוריה לכל סדר פעיל; סדר בלי שורה ← `source: "fallback"` א'-ה' |
| POST | `/api/calendar/patterns` | `{ seder_id, effective_from, days }`; pre-check ← `PATTERN_EXISTS` 409 |
| DELETE | `/api/calendar/patterns/:id` | תיקון טעות |

`calendar.validate.js`: תאריכי `YYYY-MM-DD`, `start_date <= end_date`, `name` חובה, `period_type` enum; תבנית - `seder_id` מספרי, `effective_from` תקין, 7 דגלי ימים בוליאניים. מחזיר payload מנורמל או זורק `AppError` עם fields.

**אימות 2a:** בדיקות validate ירוקות; הרצה חיה של כל ה-CRUD (כולל 409-ים); עדכון project-overview (הבית הקנוני) בשורות ה-endpoints; דיווח ושער אישור.

---

### 2b - resolver + עריכת יום

**`services/calendar.resolver.js`** - טהור לחלוטין, אפס I/O: קלט `{ from, to, periods, patternRows, dayOverrides, sederOverrides, sedarim, today }` ← פלט `days[]` לפי חוזה התגובה במסמך. מכסה: הכרעת מצב-יום (override ← סוג תקופה ← `undefined` ללא תקופה); מצב-סדר (תבנית אפקטיבית / fallback / override-שעות / canceled / off_pattern); שעות אפקטיביות ומקורן. בדיקות `node:test` מקיפות - כולל מקרי הקצה מהמסמך (יום לימוד בתוך בין-הזמנים, סדר מחוץ לתבנית עם override, יום ללא תקופה).

**Endpoints:**

| Method | Path | עיקר |
|---|---|---|
| GET | `/api/calendar/days?from=&to=` | `MISSING_PARAMS`/`INVALID_RANGE`/`RANGE_TOO_LARGE` (366); שליפה אחת לכל טבלה לטווח + הרכבה ב-resolver |
| PUT | `/api/calendar/days/:date` | replace-מלא ב-`withTransaction`: מחיקת override-יום + seder-overrides של התאריך והכנסת הנשלח; קלט שעות מוחלט (`start_time`) או יחסי (`start_offset_minutes` מול שעות הבסיס) - נשמר תמיד מוחלט; `start<end` אחרי פתרון; סדר חוצה-חצות: override-שעות נחסם בשגיאה ברורה, `is_canceled` מותר |
| DELETE | `/api/calendar/days/:date` | ניקוי כל ה-overrides של היום |

**סגירת השלב:** בדיקות + אימות חי מול הנתונים; עדכון מסמך הפיצ'ר - סטטוס שלב 2 ✅, טבלת החלטות (תקרת 366, `calendar.router.js`, אימוץ principles, מבנה 2-pre/2a/2b), יומן שינויים; project-overview - שורות `/api/calendar/*`; בדיקת השפעה על שלבים 3-4 ודיווח (מפרט ה-UX לא מושפע; חוזה ה-API נשמר כמתוכנן).

### קריטריון סיום השלב כולו

`GET /api/calendar/days` משיב לכל תאריך בטווח: מצב-יום, תקופה, ולכל סדר פעיל/מבוטל + שעות אפקטיביות ומקורן - כולל fallback גלוי; כל ה-CRUD חי; `npm test` ירוק; אפס שינוי התנהגות בנוכחות/טלפון/auto-exit (אף קובץ שלהם לא השתנה).
