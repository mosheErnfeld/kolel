> הוראה ל-agent: זהו הקשר-המשך מתוך שיחה קודמת. קרא את הקובץ במלואו, הפנם אותו כהקשר חי לכל אורך השיחה, והמשך מ"הצעד הבא" שמופיע למטה - בלי לשאול את המשתמש על מה דיברנו ובלי לחזור על דיונים שכבר הוכרעו. אם משהו מתנגש עם המצב הנוכחי של הקוד - ציין זאת לפני שתמשיך.

## נושא

מימוש ואימות שלב 2a (Server) של לוח השנה M1 - CRUD תקופות + תבניות שבועיות - ואז code-review על התוצאה.

## סוג

פיצ'ר (מימוש) + חידוד/שער-אישור אחרי code-review.

## מצב נוכחי

- **2-pre** (תשתית server-principles) ו-**2a** (CRUD תקופות/תבניות) - **הושלמו ואומתו** (15.7).
- `npm test` 23/23 ירוק; הרצה חיה של כל 7 ה-endpoints עברה (כולל 409/404/401/400); DB נקי אחרי הבדיקות.
- תכנית האב [`.cursor/plans/takanon_m1_server_stage2_9f3a71c4.plan.md`](.cursor/plans/takanon_m1_server_stage2_9f3a71c4.plan.md): יחידות 2a מסומנות `completed`; 2b (resolver + `/days`) עדיין `pending`.
- בסוף השיחה רץ `/code-review` על קוד 2a - ממצאים דווחו, **עדיין לא הוחלט** מה לתקן לפני 2b ומה לדחות.
- **עצירה בשער אישור לפני 2b** (לפי מבנה התכנית). אין מימוש של 2b עדיין.

### הצעד הבא המיידי

1. להחליט עם המשתמש על ממצאי ה-code-review (מה לתקן עכשיו / מה לדחות / מה לקבל כ-trade-off מתועד).
2. אחרי אישור מפורש - להתחיל **stage-kickoff** ל-2b (resolver + עריכת יום), לפי `stage-kickoff.mdc` + `server-principles.mdc` - טרום-תכנון מילולי, שער אישור, ואז תכנית.

## החלטות שהתקבלו (ולמה)

### מהפיצ'ר / תכנית האב (נעולות)

- מבנה מדורג: **2-pre ← 2a ← 2b**, שער אישור בסוף כל תת-יחידה.
- `calendar` = דוגמה קנונית ראשונה ל-`server-principles` (ממחישה, לא מחייבת).
- גישת נתוני סדרים: **service-to-service** - wrapper דק `listActiveSedarimBasic()` ב-`seder.service`; `calendar.repository` נוגע רק בטבלאות הלוח.
- mapper ב-2a: רק `uq_seder_pattern_from → PATTERN_EXISTS`. race codes של overrides נדחים ל-2b.
- `PERIOD_OVERLAP` = pre-check ב-`withTransaction` (אין constraint ב-DB) - לפי מסמך הפיצ'ר.
- `GET /patterns` מחזיר מערך פר-סדר פעיל: `{ seder_id, name, effective, source: "pattern"|"fallback", history }`. `effective` = שורה עם `effective_from <= today` המאוחרת; בלי שורה (או כולן עתידיות) → `effective: null` + `source: "fallback"`.
- `updated_by` מ-`req.user.userId`; ראוטר `calendar.router.js` עם `router.use(verifyToken)` פעם אחת.
- Phone: אין השפעה - הטלפון לא קורא/כותב לטבלאות הלוח.
- קובץ תכנית-ביצוע של 2a: `c:\Users\User\.cursor\plans\calendar_server_stage_2a_8be33a8a.plan.md` (לא לערוך אותו אלא אם מתבקש).

### ממימוש 2a

- `buildSederPattern` נשאר פונקציה פרטית ב-`calendar.service.js` (קורא אחד - לפי עץ-החלטת helpers ב-principles §13), לא קובץ נפרד.
- פונקציה חדשה ב-`seder.service` נכתבה בסגנון החדש (בלי `try/catch` + `rethrowAsAppError`); פונקציות קיימות לא נגעו.
- תיעוד endpoints ב-`project-overview.mdc` (הבית הקנוני) - בוצע ב-2a-verify.

## התלבטויות ומה שנדחה

- **פיצול 2a:** נשאר 2a-foundation → 2a-http → 2a-verify (לא דק יותר) - validate+repo קודם כדי לאמת טהור לפני HTTP.
- **constraints ב-mapper:** לא לרשום ב-2a את `uq_day_override_date` / `uq_seder_override_date` - רק מה שהקוד יכול לזרוק עכשיו.
- **fallback:** לא ב-`seder.service` - סמנטיקה חיה ב-`calendar` בלבד; הסדר לא "יודע" על הלוח.
- **שאלות חידוד לפני תכנית 2a:** המשתמש בחר קודם "יש לי לחדד", ואז ביקש "תעשה את התכנית" - התכנית נוצרה עם ההחלטות למעלה (כולל צורת JSON של `/patterns`).

## שאלות פתוחות (ממצאי code-review - טרם הוכרע)

ממצאים מסודרים לפי חומרה (מהשיחה האחרונה). **אין תיקון בקוד עדיין** - צריך הכרעת משתמש:

1. **PERIOD_OVERLAP TOCTOU:** `SELECT` רגיל בטרנזקציה ב-REPEATABLE READ לא חוסם race של שני POST חופפים. אין unique ב-DB (בחירה מודעת). אופציות: `SELECT ... FOR UPDATE` / לקבל כ-trade-off מתועד / אחר.
2. **`:id` לא-מספרי → 500:** `Number(req.params.id)` → `NaN` → mysql `ER_BAD_FIELD_ERROR`. דפוס מערכתי גם בקונטרולרים אחרים; calendar כדוגמה קנונית - האם לתקן רק כאן או לא לגעת עכשיו.
3. **תבנית לסדר לא-פעיל:** `getById` בודק קיום בלבד, לא `is_active`; `listPatterns` מציג רק פעילים → שורה יתומה בלתי-נראית. האם לחסום יצירה לסדר לא-פעיל.
4. **חסרות בדיקות ל-`buildSederPattern`:** פונקציה טהורה פרטית - לייצא ולבדוק / להשאיר כפי שהוא עד 2b.
5. (נמוך) `seder_id: true` עובר ולידציה; אורך `name`/`note` לא נבדק לפני DB; אין בדיקת role מעבר ל-`verifyToken` (עקבי עם כל המערכת).

## קבצים / אזורי-קוד רלוונטיים

### חדשים (2a)
- `server/repositories/calendar.repository.js`
- `server/services/calendar.validate.js` + `calendar.validate.test.js`
- `server/services/calendar.service.js`
- `server/controllers/calendar.controller.js`
- `server/routes/calendar.router.js`

### נערכו ב-2a
- `server/app.js` - mount `/api/calendar`
- `server/repositories/seder.repository.js` - `findActiveBasic`
- `server/services/seder.service.js` - `listActiveSedarimBasic`
- `server/utils/dbError.mapper.js` - case `uq_seder_pattern_from`
- `.cursor/rules/project-overview.mdc` - endpoints של periods/patterns

### תשתית מ-2-pre (כבר קיימת)
- `.cursor/rules/server-principles.mdc`, `docs/server-principles.md`
- `server/utils/withTransaction.js`, `isMysqlError` ב-mapper, `npm test`

### מסמכי אמת
- `docs/features/takanon-m1-calendar.md` - סקופ פיצ'ר (שלב 2 עדיין מסומן ממתין במסמך - יעודכן בסגירת שלב 2 כולו ב-2b-close)
- `.cursor/plans/takanon_m1_server_stage2_9f3a71c4.plan.md` - תכנית האב
- `docs/takanon-roadmap.md`

### עדיין לא קיימים (2b)
- `server/services/calendar.resolver.js` + בדיקות
- endpoints `GET/PUT/DELETE /api/calendar/days`
- רישום constraints של day/seder overrides ב-mapper

## הכיוון להמשך

1. **קודם:** לדון בממצאי ה-review ולהחליט מה נכנס לתיקון מיידי (אם בכלל) לפני 2b.
2. **אחר כך:** stage-kickoff ל-2b - הסבר מילולי, trade-offs, שער "כן אשר תכנית / לא לחדד", ואז CreatePlan ל-2b.
3. **2b כולל:** resolver טהור (הכרעת יום/סדר/שעות/מקור) + `GET /days` (תקרה 366) + `PUT /days/:date` replace-מלא ב-`withTransaction` + `DELETE /days/:date` + סגירת שלב (עדכון מסמך פיצ'ר, project-overview ל-`/days`).
4. **לא לעשות בלי בקשה מפורשת:** commit; התחלת 2b; עריכת מסמך הפיצ'ר (מתוכנן ל-2b-close); ריפקטור של קונטרולרים קיימים לתיקון NaN/:id.

## הקשר פרסונות / rules

- עבודת שרת: `[server-principles פעיל]` + פרסונת מתכנת שרת סניור מ-`stage-kickoff`.
- כל קוד חדש לפי principles; מגע בקוד קיים = תוספת בלבד (כמו ב-2a).
- סימן-אימות stage-kickoff רק כשעובדים על שלב מתוך `*.plan.md`.
