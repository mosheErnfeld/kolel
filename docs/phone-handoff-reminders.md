> **הערה (היסטורי):** מסמך זה נכתב בזמנו כתדריך-דלתא ("מה השתנה") למפתח חיצוני שטיפל במערכת הטלפונית. המקור העדכני והמלא לתיאור המערכת הטלפונית הוא `docs/phone-system.md`. חלק מהעובדות כאן עדיין תקפות, אך למצב הנוכחי המלא - עיין במסמך החדש.

# מערכת תזכורות — מידע מבסיס הנתונים של Kolel

---

## 1. מה השתנה

**לפני:** טבלה אחת — `ones_reminder_schedule`. תזכורות **רק לאונס**. ה-endpoint `/api/ones-reminder-schedule` — **נמחק**.

**עכשיו:** שתי טבלאות — `reminder_streams` + `reminder_schedule`. תזכורות גם ל**בונוסים שבועיים וחודשיים**. ההגדרות מנוהלות באתר Kolel (טאב «תזכורות»).


| נושא                  | לפני                     | עכשיו                                    |
| --------------------- | ------------------------ | ---------------------------------------- |
| טבלאות                | `ones_reminder_schedule` | `reminder_streams` + `reminder_schedule` |
| סוגי תזכורת           | אונס בלבד                | אונס + בונוס שבועי + בונוס חודשי         |
| תחילת תוקף לוח        | `year` + `month`         | `effective_from` (DATE)                  |
| על איזו תקופה לבדוק   | —                        | `period_target` על **כל שורת לוח**       |
| מתי מתחיל חלון תזכורת | יום מדויק (`=`)          | מ-`reminder_day` ואילך (`<=`)            |


---

## 2. מבנה הנתונים

### 2.1 `reminder_streams` — זרם תזכורת

שורה אחת לכל: **אונס** (יחיד) / **בונוס שבועי** / **בונוס חודשי**.


| שדה             | משמעות                                               |
| --------------- | ---------------------------------------------------- |
| `stream_kind`   | `'ones'` או `'bonus'`                                |
| `bonus_type_id` | NULL לאונס; מזהה בונוס מ-`bonus_types`               |
| `enabled`       | 1 = פעיל, 0 = כבוי. כבוי → **לא לתזכר** גם אם יש לוח |


בונוס daily / one_time — **אין** stream. בונוס מושבת (`bonus_types.is_active=0`) — לא בזרמים הפעילים.

### 2.2 `reminder_schedule` — לוח (היסטוריה)

כל שורה = כלל מלא. UNIQUE על `(stream_id, effective_from)`.


| שדה              | משמעות                                                                         |
| ---------------- | ------------------------------------------------------------------------------ |
| `effective_from` | מתי הכלל נכנס לתוקף. monthly / ones → `YYYY-MM-01` weekly → ראשון של אותו שבוע |
| `reminder_day`   | **monthly / ones:** יום בחודש 1–31 **weekly:** יום בשבוע 0–6 (ראשון=0, שבת=6)  |
| `period_target`  | `current` = בודקים את התקופה הנוכחית `previous` = בודקים את הקודמת             |
| `note`           | הערה למנהל (לא חובה ל-IVR)                                                     |


---

## 3. איך יודעים מה הכלל היום?

לכל זרם — השורה האחרונה ש-`effective_from` שלה ≤ היום:

```
SELECT reminder_day, period_target, note
FROM reminder_schedule
WHERE stream_id = ?
  AND effective_from <= CURDATE()
ORDER BY effective_from DESC
LIMIT 1;
```


| תוצאה    | משמעות                                         |
| -------- | ---------------------------------------------- |
| יש שורה  | משתמשים ב-`reminder_day` + `period_target` שלה |
| אין שורה | **לא לתזכר** על הזרם — גם אם `enabled=1`       |


`period_target` על **השורה**, לא על הזרם — כך אפשר לשנות «על החודש הנוכחי / הקודם» לאורך זמן.

---

## 4. מתי לתזכר? — שני שלבים

לבדיקה צריך **שני דברים** מה-DB של Kolel:


| שלב   | שאלה                               | איפה                                                   |
| ----- | ---------------------------------- | ------------------------------------------------------ |
| **א** | האם הזרם **בחלון תזכורת** היום?    | סעיף 4.1 — לוח + `reminder_streams`                    |
| **ב** | האם **לאברך** חסר דיווח על התקופה? | סעיף 4.2 — `attendance_ones` / `avreich_bonus_reports` |


רק אם **שניהם** מתקיימים — יש תזכורת.

### 4.1 שלב א — הזרם בחלון היום

`reminder_day` = **תחילת החלון**, לא יום בודד.  
דוגמה: יום 25 → התזכורת רלוונטית מ-25 ועד סוף החודש (25, 26, 27…), לא רק ב-25.

תנאים:

- `reminder_streams.enabled = 1`
- יש שורת לוח אפקטיבית (סעיף 3)
- `reminder_day <=` היום בחודש (monthly/ones) או ביום בשבוע (weekly)

```
SELECT st.id AS stream_id, st.stream_kind, st.bonus_type_id,
       rs.period_target, rs.reminder_day,
       bt.code AS bonus_code, bt.frequency, bt.scope
FROM reminder_streams st
LEFT JOIN bonus_types bt ON bt.id = st.bonus_type_id
JOIN reminder_schedule rs ON rs.stream_id = st.id
WHERE st.enabled = 1
  AND (st.stream_kind = 'ones' OR bt.is_active = 1)
  AND rs.id = (
    SELECT id FROM reminder_schedule
    WHERE stream_id = st.id AND effective_from <= CURDATE()
    ORDER BY effective_from DESC LIMIT 1
  )
  AND rs.reminder_day <= CASE
    WHEN bt.frequency = 'weekly' THEN DAYOFWEEK(CURDATE()) - 1
    ELSE DAY(CURDATE())
  END;
```

**weekly:** `DAYOFWEEK` ב-MySQL — ראשון=1, מחסירים 1 → 0.  
**ones:** `bt.frequency` הוא NULL → `DAY(CURDATE())`.

> **מיושם ב-IVR (5.7.2026):** את שלב א' עבור **בונוסים** (weekly/monthly) מבצע `phone/phone_modules/presence.js` בזמן דיווח-יציאה — עם אותה לוגיקת חלון בדיוק, אבל `today`/`dow`/`dom` מחושבים ב-JS ומועברים כפרמטרים (לא `CURDATE()`), כדי לא להיות תלוי ב-`time_zone` של MySQL — עקבי עם `findEffectiveScheduleByStream` בשרת. את שלב ב' (חובת-דיווח) הוא מבצע כבדיקת-קיום פר-מועמד לפני השאלה. אונס עדיין לא מיושם בטלפון.

### 4.2 שלב ב — חובת דיווח לאברך

עבור כל זרם מסעיף 4.1 + `avreich_id` — בודקים לפי `period_target` מהשורה האפקטיבית:

**אונס** (`stream_kind='ones'`) — טבלה `attendance_ones`

- `period_target=current` → בודקים אונסים בתקופה/חודש **הנוכחי**
- `period_target=previous` → בודקים ב**קודם**
- תזכורת כשיש אונס **פתוח לטיפול** — שדות: `status`, `form_submitted` (הגדרה מדויקת — סעיף 6)

**בונוס** (`stream_kind='bonus'`) — טבלאות `bonus_types` + `avreich_bonus_reports`

**חשוב — scope של הבונוס:** ב-`bonus_types.scope` יש שני סוגים. **חובה** לבדוק דיווח לפי הסוג — לא מספיק «האם האברך דיווח על הבונוס» באופן כללי.


| scope                   | משמעות                                                                          | איך לבדוק חובת דיווח                                                                                                                                                                                                      |
| ----------------------- | ------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `per_avreich` (פר אברך) | דיווח **אחד** לאברך לתקופה — לא תלוי בסדר                                       | חיפוש ב-`avreich_bonus_reports`: `avreich_id` + `bonus_type_id` + תקופה + `seder_id IS NULL`. **אין רשומה** → לתזכר.                                                                                                      |
| `per_seder` (פר סדר)    | דיווח **נפרד לכל סדר** — אברך משויך ל-2 סדרים עם אותו בונוס = 2 דיווחים אפשריים | לכל סדר שהאברך **משויך אליו** בתקופה (`avreich_sedarim`) **וגם** הבונוס **משויך אליו** (`seder_bonus_types`) — בודקים רשומה עם `seder_id` של אותו סדר. **חסר דיווח לסדר אחד** → לתזכר על אותו סדר (גם אם דיווח בסדר אחר). |


שדות תקופה ב-`avreich_bonus_reports` (לפי `bonus_types.frequency`):


| תדירות | שדות תקופה                      |
| ------ | ------------------------------- |
| שבועי  | `period_week` (עוגן: יום חמישי) |
| חודשי  | `period_year` + `period_month`  |


- `period_target` מהלוח — `current` / `previous` (כמו באונס): על איזו תקופה לחפש את הדיווח.
- UNIQUE בדיווחים: `(avreich_id, bonus_type_id, seder_key, period_*)` — `seder_key = COALESCE(seder_id, 0)`.

---

## 5. דוגמאות


| הגדרה ב-Kolel                        | מתי יש תזכורת                                                                            |
| ------------------------------------ | ---------------------------------------------------------------------------------------- |
| אונס · יום 25 · `previous`           | מ-25 לחודש: אונס בחודש **הקודם** שלא טופל                                                |
| בונוס חודשי · `per_avreich` · יום 20 | מ-20: אין דיווח לאברך לחודש (בלי `seder_id`)                                             |
| בונוס שבועי · `per_seder` · חמישי    | מחמישי: אברך משויך לסדר א'+ב' עם הבונוס — דיווח בסדר א' בלבד → **עדיין לתזכר** על סדר ב' |
| `enabled=0`                          | אף פעם                                                                                   |
| אין שורת לוח                         | אף פעם                                                                                   |






