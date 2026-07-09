<div dir="rtl" style="text-align: right;">

> **הערה (היסטורי):** מסמך זה נכתב בזמנו כתדריך-דלתא ("מה השתנה") למפתח חיצוני שטיפל במערכת הטלפונית. המקור העדכני והמלא לתיאור המערכת הטלפונית הוא `docs/phone-system.md`. חלק מהעובדות כאן עדיין תקפות, אך למצב הנוכחי המלא - עיין במסמך החדש.

# השבתת אברכים — עדכון למערכת הטלפונית

**תאריך:** מאי 2026  
**קהל יעד:** מפתח/מנהל המערכת הטלפונית  
**מטרה:** להסביר מה השתנה בבסיס הנתונים ואיך לזהות אברך פעיל/לא פעיל

---

## 1. מה השתנה — בקצרה

**לפני:** כשמנהל "מחק" אברך מהמערכת, השורה נמחקה לגמרי מטבלת האברכים, וכל הנתונים הקשורים (נוכחות, אונסים, בונוסים, שיוכים לסדרים) נמחקו איתה.

**עכשיו:** אין יותר מחיקה פיזית. במקום זה יש **השבתה רכה** — האברך נשאר בבסיס הנתונים, כל ההיסטוריה נשמרת, אבל מיום ההשבתה והלאה הוא לא פעיל ולא יכול לדווח (לתאריכים שמחוץ לתקופות הפעילות שלו).

**השינוי הקריטי למערכת הטלפונית:** העמודה `is_active` בטבלת `avreichim` **אינה עוד מקור האמת** — הקוד וה-API משתמשים בטבלה חדשה `avreich_active_periods`. ⚠️ **העמודה עדיין קיימת ב-dump הנוכחי** (`kolel.sql`) ותוסר ב-`DROP COLUMN` (ממתין); **אל תסתמך עליה** — בדוק פעילות דרך `avreich_active_periods` בלבד.

---

## 2. שדה שיוסר (עדיין קיים ב-DB)

### טבלת `avreichim`

<table dir="rtl" align="right" style="width:100%; text-align:right; direction:rtl;">
<thead>
<tr>
<th align="right">שדה</th>
<th align="right">מה היה</th>
<th align="right">מה קורה עכשיו</th>
</tr>
</thead>
<tbody>
<tr>
<td align="right"><strong>is_active</strong></td>
<td align="right">עמודה (0/1) שסימנה אם האברך פעיל</td>
<td align="right"><strong>לא בשימוש.</strong> הקוד וה-API **לא קוראים** לה; מקור האמת = `avreich_active_periods`. העמודה **עדיין קיימת** ב-dump עד `DROP COLUMN is_active` (ממתין) — **אל תשתמש בה**</td>
</tr>
</tbody>
</table>

**כל שאר השדות ב-`avreichim` לא השתנו:** שם, טלפון, קוד אישי (`personal_code`), וכו' — נשארים כמו שהיו. זיהוי האברך בטלפון (לפי `personal_code`) לא משתנה.

---

## 3. טבלה חדשה — `avreich_active_periods`

טבלה זו מחליפה את `is_active`. לכל אברך יכולות להיות **מספר תקופות פעילות** לאורך זמן (כמו היסטוריית שיוך לסדר).

### שדות הטבלה

<table dir="rtl" align="right" style="width:100%; text-align:right; direction:rtl;">
<thead>
<tr>
<th align="right">שדה</th>
<th align="right">סוג</th>
<th align="right">משמעות</th>
</tr>
</thead>
<tbody>
<tr>
<td align="right"><strong>id</strong></td>
<td align="right">מזהה</td>
<td align="right">מספר ייחודי לשורת התקופה</td>
</tr>
<tr>
<td align="right"><strong>avreich_id</strong></td>
<td align="right">קישור לאברך</td>
<td align="right">מצביע ל-`avreichim.id`</td>
</tr>
<tr>
<td align="right"><strong>valid_from</strong></td>
<td align="right">תאריך</td>
<td align="right"><strong>תחילת</strong> תקופת הפעילות (כולל — היום הראשון נחשב פעיל)</td>
</tr>
<tr>
<td align="right"><strong>valid_to</strong></td>
<td align="right">תאריך (או ריק)</td>
<td align="right"><strong>סוף</strong> תקופת הפעילות (כולל — גם יום הסיום נחשב פעיל). <strong>אם ריק (NULL)</strong> — התקופה <strong>פתוחה</strong>, אין תאריך השבתה</td>
</tr>
<tr>
<td align="right"><strong>deactivated_by</strong></td>
<td align="right">קישור למשתמש (או ריק)</td>
<td align="right">מי ביצע את ההשבתה. מלא רק כשהתקופה <strong>נסגרה</strong> (יש `valid_to`)</td>
</tr>
<tr>
<td align="right"><strong>created_at</strong></td>
<td align="right">חותמת זמן</td>
<td align="right">מתי נוצרה שורת התקופה</td>
</tr>
</tbody>
</table>

### איך לקרוא שורה

- **אברך פעיל רגיל:** שורה אחת עם `valid_to` ריק — פעיל מאז `valid_from` ועד היום, ללא תאריך סיום.
- **אברך שהושבת:** התקופה הנוכחית נסגרה — `valid_to` = תאריך ההשבתה, `deactivated_by` = המנהל. אין שורה עם `valid_to` ריק.
- **אברך שהופעל מחדש:** נוספת **שורה חדשה** עם `valid_from` = תאריך ההפעלה ו-`valid_to` ריק. התקופה הישנה נשארת סגורה — לא נמחקת.

---

## 4. איך יודעים אם אברך פעיל?

### כלל הגבול (חשוב מאוד)

התאריכים **כוללים** את יום ההתחלה ואת יום הסיום:

- אברך **פעיל בתאריך X** אם קיימת תקופה ש-`valid_from` ≤ X **וגם** (`valid_to` ריק **או** `valid_to` ≥ X).
- **ביום ההשבתה עצמו** — האברך **עדיין פעיל** (יכול לדווח).
- **מיום למחרת אחרי ההשבתה** — האברך **לא פעיל**.

**דוגמה:** השבתה ב-15/06 → ב-15/06 עדיין פעיל, מ-16/06 לא פעיל.

**השבתה עתידית:** אם נקבע `valid_to` = 20/06 בעוד היום 10/06 — האברך פעיל עד 20/06 **כולל**, ורק מ-21/06 לא פעיל.

### שתי שאלות שונות — אל תערבב

<table dir="rtl" align="right" style="width:100%; text-align:right; direction:rtl;">
<thead>
<tr>
<th align="right">שאלה</th>
<th align="right">מתי רלוונטי</th>
</tr>
</thead>
<tbody>
<tr>
<td align="right"><strong>האם האברך פעיל בתאריך מסוים?</strong></td>
<td align="right">בדיקת דיווח טלפוני (נוכחות, אונס, בונוס) — לפי <strong>תאריך הדיווח</strong>, לא רק "היום"</td>
</tr>
<tr>
<td align="right"><strong>האם יש לו תקופה פתוחה (ללא valid_to)?</strong></td>
<td align="right">רק לוגיקת ניהול (השבתה/הפעלה מהאתר) — <strong>לא</strong> לבדיקה בטלפון</td>
</tr>
</tbody>
</table>

---

## 5. מה קורה כשמשביתים אברך (רלוונטי לטלפון)

כשמנהל משבית אברך דרך האתר:

1. **תקופת הפעילות** — נסגרת: `valid_to` = תאריך ההשבתה.
2. **שיוכים לסדרים** (`avreich_sedarim`) — כל שיוך פעיל נסגר באותו תאריך. שיוכים עתידיים (שטרם התחילו) **נמחקים**.
3. **נוכחות, אונסים, בונוסים קיימים** — **לא נמחקים**. דוחות עבר ממשיכים להציג את האברך לימים שבהם היה פעיל.

**הפעלה מחדש:** נפתחת תקופה חדשה. **שיוכים לסדרים לא חוזרים אוטומטית** — המנהל משייך ידנית.

---

## 6. שינוי נוסף — מחיקה פיזית חסומה

ארבע טבלאות שמקושרות לאברכים (`attendance_ones`, `attendance_sessions`, `avreich_bonus_reports`, `avreich_sedarim`) שונו כך שלא ניתן למחוק שורת אברך מהמערכת — רק להשבית. **מבנה השדות בטבלאות האלה לא השתנה.**

---

## 7. מה **לא** השתנה

<table dir="rtl" align="right" style="width:100%; text-align:right; direction:rtl;">
<thead>
<tr>
<th align="right">נושא</th>
<th align="right">סטטוס</th>
</tr>
</thead>
<tbody>
<tr>
<td align="right">זיהוי אברך לפי `personal_code`</td>
<td align="right">ללא שינוי</td>
</tr>
<tr>
<td align="right">טלפונים מורשים (`authorized_phones`, `phone_authorization_grants`)</td>
<td align="right">ללא שינוי</td>
</tr>
<tr>
<td align="right">חלון דיווח טלפוני לסדר (`seder_policies`)</td>
<td align="right">ללא שינוי</td>
</tr>
<tr>
<td align="right">מבנה נוכחות / אונסים / בונוסים</td>
<td align="right">ללא שינוי (רק אכיפה חדשה של פעילות)</td>
</tr>
<tr>
<td align="right">תזכורות (`reminder_streams`, `reminder_schedule`)</td>
<td align="right">שונה — ראו <a href="phone-handoff-reminders.md">מסמך handoff תזכורות</a></td>
</tr>
</tbody>
</table>

---

## 8. השפעה על פעולות טלפוניות

לכל דיווח (נוכחות, אונס, בונוס) נדרשים **שני תנאים** — שניהם חייבים להתקיים:

1. **פעילות בכולל** — האברך היה פעיל **בתאריך הדיווח** (לפי `avreich_active_periods`, לא לפי `is_active` הישן).
2. **שיוך לסדר** — האברך היה משויך לסדר הרלוונטי **באותו תאריך** (לפי `avreich_sedarim` — כמו קודם, נפרד מתקופת הפעילות).

### לפי סוג פעולה

<table dir="rtl" align="right" style="width:100%; text-align:right; direction:rtl;">
<thead>
<tr>
<th align="right">פעולה</th>
<th align="right">מה משתנה</th>
</tr>
</thead>
<tbody>
<tr>
<td align="right"><strong>זיהוי אברך</strong></td>
<td align="right">ללא שינוי</td>
</tr>
<tr>
<td align="right"><strong>בדיקת טלפון מורשה</strong></td>
<td align="right">ללא שינוי</td>
</tr>
<tr>
<td align="right"><strong>כניסה/יציאה (נוכחות)</strong></td>
<td align="right">במקום `is_active` — בדיקה לפי תקופת פעילות + שיוך לסדר + חלון טלפון</td>
</tr>
<tr>
<td align="right"><strong>דיווח אונס</strong></td>
<td align="right">אותו עיקרון — פעיל בתאריך + משויך לסדר</td>
</tr>
<tr>
<td align="right"><strong>בונוס יומי</strong></td>
<td align="right">פעיל <strong>בתאריך</strong> הבונוס</td>
</tr>
<tr>
<td align="right"><strong>בונוס שבועי/חודשי</strong></td>
<td align="right">חייבת להיות <strong>חפיפה</strong> בין תקופת הפעילות לטווח השבוע/חודש — לא מספיק "פעיל היום"</td>
</tr>
<tr>
<td align="right"><strong>בונוס חד-פעמי</strong></td>
<td align="right">פעיל <strong>היום</strong></td>
</tr>
<tr>
<td align="right"><strong>דיווח רטרואקטיבי (תאריך בעבר)</strong></td>
<td align="right">מותר רק אם התאריך <strong>בתוך</strong> תקופת פעילות — גם אם האברך כבר לא פעיל היום</td>
</tr>
<tr>
<td align="right"><strong>תזכורות</strong></td>
<td align="right">ללא שינוי ישיר; אברך לא פעיל בדרך כלל לא מתקשר</td>
</tr>
</tbody>
</table>

---

## 9. סיכום — מה המערכת הטלפונית צריכה לעדכן

1. **לא להסתמך** על `avreichim.is_active` — העמודה legacy (תוסר); **מקור האמת** = `avreich_active_periods`.
2. **לבדוק פעילות** דרך `avreich_active_periods` — לפי **תאריך הדיווח**, עם גבול **כולל** (יום ההשבתה = עדיין פעיל).
3. **להמשיך** לבדוק שיוך לסדר בנפרד (`avreich_sedarim`) — זה לא מתחלף.
4. **להבין** שאברך מושבת לא נמחק — ההיסטוריה שלו נשארת; רק דיווחים חדשים מחוץ לתקופות נחסמים.

### דוגמת SQL — האם האברך פעיל בתאריך X?

```sql
SELECT EXISTS (
  SELECT 1 FROM avreich_active_periods ap
  WHERE ap.avreich_id = ?
    AND ap.valid_from <= ?
    AND (ap.valid_to IS NULL OR ap.valid_to >= ?)
) AS is_active_on_date;
```

(פרמטרים: `avreich_id`, `report_date`, `report_date` — גבול inclusive.)

---

*מסמך זה מתאר את מצב בסיס הנתונים לאחר פיצ'ר "השבתת אברכים". לפרטים מלאים על ה-API והאתר — ראה `docs/features/avreich-deactivation.md`.*

</div>
