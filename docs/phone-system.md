# המערכת הטלפונית (IVR) - מקור אמת

> **מסמך חי.** מתאר את מצב המערכת הטלפונית בפועל, בלשון הווה. כל שינוי בקוד הטלפון או בלוגיקת השרת שמשפיעה עליו - מתעדכן כאן.
> פערים/חוסרים/דברים-לתיקון **אינם** נכתבים כאן - הם ב-`docs/backlog.md`.

## מפה - מה לקרוא ומתי

- רוצה להבין **מה זו המערכת ואיך היא בנויה** - קרא סעיף 1 (סקירה) + סעיף 2 (מבנה קבצים).
- רוצה לדעת **מה בדיוק קורה בשיחה** - קרא סעיף 3 (flow של `presence`).
- רוצה לדעת **באילו טבלאות המערכת נוגעת** - קרא סעיף 4.
- **הכי חשוב לפני שינוי בקוד השרת** (attendance / bonus / reminders / validity / schema) - קרא סעיף 5 (כללי-תאימות עם השרת). זה הסעיף שה-rule `phone.mdc` מפנה אליו.

---

## 1. סקירה

המערכת הטלפונית היא **אפליקציית Node עצמאית ונפרדת** מ-`server/` ו-`client/`, שנותנת לאברכים לדווח נוכחות (כניסה/יציאה) ובונוסים דרך שלוחת טלפון (IVR).

- **טכנולוגיה:** `yemot-router2` (שלוחת "ימות המשיח") מעל Express.
- **ריצה:** תהליך PM2 בשם `kolel_phone-3008`, מאזין על **פורט 3008**, נתיב בסיס `/kolel/phone` (ראה `phone/index.js` + `phone/ecosystem.config.cjs`).
- **חיבור לנתונים:** מדברת **ישירות מול אותו בסיס נתונים MySQL** של הכולל, עם connection pool **משלה** (`phone/db.js`). היא **לא** קוראת ל-API של השרת (`/api`) - כל לוגיקה עסקית מבוצעת ב-SQL גולמי בתוך הטלפון. זו נקודת-המפתח: הטלפון מחזיק **עותק שני** של חלק מהחוקים העסקיים, ולכן קיים סעיף 5.
- **נקודת-כניסה יחידה:** route אחד - `GET /kolel/phone/presence`.

---

## 2. מבנה הקבצים

| קובץ | תפקיד |
|---|---|
| `phone/index.js` | מרים את Express, מחבר את ה-router תחת `/kolel/phone`, מאזין על פורט 3008 |
| `phone/router.js` | יוצר `YemotRouter`, רושם `router.get('/presence', presence)`, ומגדיר `uncaughtErrorHandler` שמחזיר הודעת "אירעה שגיאה" |
| `phone/db.js` | connection pool ל-MySQL (`mysql2/promise`), `connectionLimit: 50`. משתמש ב-`DB_USER`/`DB_PASS`/`DB_NAME` מ-`.env` |
| `phone/functions.js` | תשתית משותפת. **הרלוונטי היחיד למערכת הזו: `runsql(sql, params)`** - עוטף שאילתות (כולל bulk-insert, retry על lock-timeout, ולוג שגיאות לטבלת `errors`). ראה אזהרה למטה |
| `phone/phone_modules/presence.js` | כל הלוגיקה של השיחה - זיהוי, בחירת סדר, כניסה/יציאה, בונוסים |

> **אזהרה - `functions.js`:** מלבד `runsql`, הקובץ מכיל helpers שהועתקו מפרויקט אחר (המרת טקסט-לדיבור TTS, זיהוי-דיבור STT, שליחת מייל, העלאת קבצים לימות המשיח). **הם אינם בשימוש** ב-`presence.js` ואינם קשורים לממשק הכולל. **אין לגעת בהם, ואין צורך לקרוא או לסרוק אותם.**

---

## 3. ה-flow של `presence`

נקודת-הכניסה: `GET /kolel/phone/presence`. השלבים לפי הסדר בקוד:

### 3.1 בדיקת טלפון מורשה
מזהה את מספר המתקשר (`call.phone`) ובודק ב-`authorized_phones` שקיים לו **grant פעיל כרגע** ב-`phone_authorization_grants` (`valid_from <= now` וגם `expires_at IS NULL OR expires_at > now`). אם אין - השיחה נעצרת עם "טלפון זה אינו מאושר לכניסה לשלוחה".

### 3.2 זיהוי האברך
מבקש מהמתקשר להקיש מספר אישי (2-11 ספרות). מחפש ב-`avreichim` לפי `personal_code = ?` **או** `id_number = ?`. אם לא נמצא - הודעה וחזרה על הבקשה (לולאה). בזיהוי מחשב גם `is_active_now` (ראה 3.3).

### 3.3 בדיקת פעילות בכולל
`is_active_now` נגזר מ-`avreich_active_periods` לפי **תאריך היום**, בגבול **inclusive**: קיימת תקופה עם `valid_from <= today` וגם (`valid_to IS NULL OR valid_to >= today`). אם האברך לא פעיל היום - "אינך פעיל במערכת בתאריך זה, לא ניתן לדווח". אחרת - מברך בשמו וממשיך.

### 3.4 בחירת הסדר + חלון-הזמן
שולף את הסדרים שהאברך **משויך אליהם היום** (`avreich_sedarim`, גבול inclusive מול `CURDATE()`), שהם `is_active=1`, ושהשעה הנוכחית נופלת בתוך **חלון הדיווח הטלפוני**: מ-`start_time` פחות `phone_window_before_minutes` ועד `end_time` פלוס `phone_window_after_minutes` (מ-`seder_policies`, מצטבר ב-`MAX(...)` על שורות `is_active=1`). אם אין סדר מתאים - "אין לך סדר פעיל כרגע". **המערכת לוקחת את הסדר הראשון בתוצאה** (`check_seder[0]`).

### 3.5 האם כניסה או יציאה
שולף את **האירוע האחרון** של ה-session של האברך לאותו סדר ותאריך (`attendance_sessions` + `attendance_events`, האחרון לפי `id`).
- **אין session, או שהאירוע האחרון הוא `exit`** - מסלול **כניסה** (3.6).
- **האירוע האחרון הוא `entry`** (session פתוח) - מסלול **יציאה** (3.7).

### 3.6 מסלול כניסה
- אם השעה כבר אחרי `end_time` - "הסדר כבר הסתיים, לא ניתן לדווח כניסה".
- מבקש אישור (1=אישור, 2=ביטול). באישור: יוצר `attendance_sessions` אם אין, ומכניס אירוע `entry` ל-`attendance_events` עם `source_method='phone'` ו-`authorized_phone_id`. **זמן הכניסה מוצמד:** אם הגיע לפני `start_time` - נרשם `start_time`; אחרת הזמן בפועל. הודעה: "הכניסה דווחה בהצלחה".

### 3.7 מסלול יציאה
- מבקש אישור (1/2). באישור: מכניס אירוע `exit`. **זמן היציאה מוצמד:** אם אחרי `end_time` - נרשם `end_time`; אחרת הזמן בפועל.
- לאחר היציאה - **דיווח בונוסים** בשני שלבים:

**שלב א - מועמדים (SQL).** שולף בונוסים פעילים (`bonus_types.is_active=1`) שמשויכים לסדר הנוכחי (`seder_bonus_types`, `is_active=1`), עם LEFT JOIN ל-`reminder_streams` (bonus, `enabled=1`) ולשורת ה-`reminder_schedule` **האפקטיבית** (האחרונה עם `effective_from <= today`). כלולים:
- `daily` ו-`one_time` - **תמיד**.
- `weekly` - רק אם יש לוח אפקטיבי ו-`reminder_day <= todayDow` (יום בשבוע 0-6).
- `monthly` - רק אם יש לוח אפקטיבי ו-`reminder_day <= todayDom` (יום בחודש 1-31).
ממוין לפי `display_order`. **הערכים `today`/`dow`/`dom` ותקופת-הבונוס מחושבים ב-JS ומועברים כפרמטרים - לא `CURDATE()`** (ראה סעיף 5).

**שלב ב - סינון לפי קיום דיווח.** לכל מועמד מחושבת התקופה (`periodForBonus`, לפי `frequency` ו-`period_target` של הלוח) ו-`seder_key` (`per_seder` → `seder_id`, אחרת `0`). אם כבר קיים דיווח תואם ב-`avreich_bonus_reports` (אותם `bonus_type_id`+`avreich_id`+`seder_key`+`period_*`) - מדלגים. אם אין מה לשאול - "היציאה דווחה בהצלחה".

**השאלות עצמן.** לכל בונוס שנותר:
- `value_type='boolean'` - שאלת כן/לא (1/2). בכן - `INSERT IGNORE` ל-`avreich_bonus_reports`.
- `value_type='select'` - טוען אפשרויות מ-`bonus_type_options` (לפי `display_order`), מקריא אותן + "לדילוג הַקֶש 0". בבחירה - `INSERT IGNORE` עם ה-`value` הנבחר.
בסיום - "דיווח היציאה הושלמה בהצלחה".

---

## 4. טבלאות שהמערכת נוגעת בהן

| טבלה | קריאה / כתיבה | לשם מה |
|---|---|---|
| `authorized_phones` | קריאה | זיהוי טלפון מורשה |
| `phone_authorization_grants` | קריאה | האם יש הרשאה פעילה כרגע לטלפון |
| `avreichim` | קריאה | זיהוי אברך לפי `personal_code` / `id_number` |
| `avreich_active_periods` | קריאה | פעילות בכולל בתאריך (inclusive) |
| `avreich_sedarim` | קריאה | שיוך אברך לסדר בתאריך (inclusive) |
| `sedarim` | קריאה | שם, `start_time`, `end_time`, `is_active` |
| `seder_policies` | קריאה | חלון טלפון (`phone_window_before/after_minutes`) |
| `attendance_sessions` | קריאה + כתיבה | session יומי לאברך/סדר (נוצר בעת דיווח ראשון) |
| `attendance_events` | קריאה + כתיבה | אירועי `entry`/`exit` (`source_method='phone'`) |
| `bonus_types` | קריאה | קטלוג הבונוסים לשאלה |
| `seder_bonus_types` | קריאה | אילו בונוסים משויכים לסדר |
| `bonus_type_options` | קריאה | אפשרויות לבונוס מסוג `select` |
| `reminder_streams` | קריאה | האם הבונוס בזרם תזכורת מאופשר |
| `reminder_schedule` | קריאה | הלוח האפקטיבי (`reminder_day`, `period_target`) |
| `avreich_bonus_reports` | קריאה + כתיבה | דיווחי בונוס (בדיקת-קיום + `INSERT IGNORE`) |
| `errors` | כתיבה | לוג שגיאות SQL (דרך `runsql`) |

---

## 5. כללי-תאימות עם השרת

הטלפון מחזיק עותק-שני של חלק מהלוגיקה העסקית, בשאילתות SQL/JS משלו. כדי שהדיווחים ייפלו **בדיוק** על אותן תקופות/רשומות כמו השרת, הלוגיקה הבאה **חייבת להישאר תואמת** למקור-האמת בשרת. שינוי באחד הצדדים בלי לעדכן את השני יגרום לסטייה שקטה.

| נושא בטלפון | מקור-האמת בשרת | הכלל |
|---|---|---|
| פעילות אברך + שיוך לסדר | `server/utils/validity.js` (`ACTIVE_ON_DATE` / `NOT_ENDED`) | גבול **inclusive**: `valid_from <= date AND (valid_to IS NULL OR valid_to >= date)`. הטלפון מ-inline את אותו תנאי |
| חישוב תקופה שבועית (`computeWeeklyPeriod` ב-`presence.js`) | `server/utils/time.js` (`normalizeToWeekThursday`) + `server/services/bonus.service.js` (`computePeriodFields`) | עוגן ליום חמישי של שבוע הלוח; `week = ceil(day-של-חמישי / 7)` → 1..5. שישי/שבת שייכים לשבוע הקודם |
| חלון-תזכורת לבונוס (שלב א') | `server/repositories/reminder.repository.js` (`findEffectiveScheduleByStream`) + לוגיקת התזכורות | השורה האחרונה עם `effective_from <= today`; חלון פתוח מ-`reminder_day` ואילך (`<=`); `period_target` על שורת-הלוח קובע current/previous |
| קידוד תקופה + `seder_key` בדיווח בונוס | `server/services/bonus.service.js` (`computePeriodFields`) + UNIQUE של `avreich_bonus_reports` | אותם `period_year/month/week/day`; `seder_key = COALESCE(seder_id, 0)` (`per_seder` → `seder_id`, `per_avreich` → NULL) |
| תלות ב-timezone | `todayInIsrael()` / חישובי-תאריך ב-application layer בשרת | הטלפון מחשב `today`/`dow`/`dom`/תקופות **ב-JS** ומעביר כפרמטרים, **לא** `CURDATE()`, כדי לא להיות תלוי ב-`time_zone` של MySQL. ה-flow היומי (בחירת סדר) עדיין משתמש ב-`CURDATE()` |
| ייחוס אירוע נוכחות | סכמת `attendance_events` | הטלפון כותב `source_method='phone'` ו-`authorized_phone_id` בכל אירוע כניסה/יציאה |

**שינויי סכמה:** כל שינוי במבנה של אחת הטבלאות בסעיף 4 (הוספה/שינוי/מחיקה של עמודה, enum, או אילוץ UNIQUE) עלול לשבור את הטלפון בשקט - צריך לבדוק את `presence.js` מולו.

---

## 6. מסמכים קשורים

- `docs/phone-handoff-avreich-deactivation.md`, `docs/phone-handoff-reminders.md` - תדריכי-דלתא היסטוריים (ראה הערה בראשם).
- `docs/backlog.md` - פערים ידועים במערכת הטלפונית.
- `.cursor/rules/phone.mdc` - ה-rule הקצר שמצביע על מסמך זה.
