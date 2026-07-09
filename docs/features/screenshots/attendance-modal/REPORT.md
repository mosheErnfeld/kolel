# דוח צילומי מסך - מודל פירוט נוכחות (drawer)

תיעוד read-only של מודל פירוט-הנוכחות הקיים, לקראת עיצוב-מחדש.  
**לא בוצעו שינויי קוד או נתונים** (מלבד נתוני בדיקה שהמשתמש הוסיף לצורך פריט 01).

## סביבה

| פרמטר | ערך |
|--------|-----|
| Client | `http://localhost:5173` |
| Server | פורט 3000 |
| Viewport | 1440×900, מצב בהיר, zoom 100% |
| טאב | יומי |
| משתמש | משה ארנפלד |
| תיקייה | `docs/features/screenshots/attendance-modal/` |

---

## טבלת צילומים

| # | קובץ | נתיב | ממצא |
|---|------|------|------|
| 01 | `01-drawer-11-now-line.png` | `docs/features/screenshots/attendance-modal/01-drawer-11-now-line.png` | קו "עכשיו" (`bg-gray-800`) על timeline: חלק מלא ירוק (כניסה→עכשיו), חלק מקווקו (עכשיו→סוף סדר), אזור אפור לפני הכניסה. **שמואל ברוין (11), סדר דוגמא, 2026-07-02, כניסה 10:15→עדיין בפנים**, צולם ~14:04 שעון ישראל |
| 02 | `02-table-overview.png` | `docs/features/screenshots/attendance-modal/02-table-overview.png` | טבלת סדר א׳ ל-**2026-07-01**: שורה 1 כתומה (986, חלקי 0:05:00), שורה 2 אדמדמה (11, תג 2 ח), שורה 3 (16, חלקי 3:20:00), שאר השורות חסר |
| 03 | `03-table-986-auto-exit.png` | `docs/features/screenshots/attendance-modal/03-table-986-auto-exit.png` | זום על שורת "בדיקה בדיקה" (986): רקע צהבהב, תג "חלקי", משך 0:05:00, פס הדגשה כתום בקצה |
| 04 | `04-table-11-ones-pending.png` | `docs/features/screenshots/attendance-modal/04-table-11-ones-pending.png` | זום על שורת "שמואל ברוין" (11): רקע אדמדם, תג "2 ח", משך 1:45:00, כפתור אונס עם V |
| 05 | `05-drawer-11-busy.png` | `docs/features/screenshots/attendance-modal/05-drawer-11-busy.png` | drawer מלא של שמואל ברוין (01/07, סדר א׳): timeline, סיכום, הערה, 2 כרטיסי אונס, 2 זוגות כניסה/יציאה |
| 06 | `06-drawer-11-ones-card-pending.png` | `docs/features/screenshots/attendance-modal/06-drawer-11-ones-card-pending.png` | **חריגה** - crop מציג שורות טבלה ולא כרטיס אונס; הכרטיס הממתין (11:30-12:00) נראה ב-05 |
| 07 | `07-drawer-986-auto-exit.png` | `docs/features/screenshots/attendance-modal/07-drawer-986-auto-exit.png` | drawer 986 (01/07): timeline עם קטע ירוק קצר (12:00-12:05) וטיק כתום ב-12:00, כניסה 12:00→12:05 |
| 08 | `08-drawer-16-open-entry.png` | `docs/features/screenshots/attendance-modal/08-drawer-16-open-entry.png` | drawer ברוך וייס (16): "עדיין בפנים - חסרה יציאה", כניסה 09:40→עדיין בפנים, ללא קו "עכשיו" (תאריך עבר) |
| 09 | `09-time-input-seconds.png` | `docs/features/screenshots/attendance-modal/09-time-input-seconds.png` | טופס "הוסף כניסה": שדה "שעת כניסה" עם `09:00:00 AM` (HH:MM:SS); בוטל בלי שמירה |
| 10 | `10-drawer-empty.png` | `docs/features/screenshots/attendance-modal/10-drawer-empty.png` | drawer אליעזר כץ ריק: "לא נכח", "אין תקופות אונס...", "אין כניסות/יציאות..." |

---

## פריט 01 - הערת תרחיש

**תרחיש מקורי (לא צולם):** avreich 986 ("בדיקה בדיקה"), סדר א׳, 2026-07-02, כניסה 09:00 ללא יציאה.  
**סיבת דילוג ראשוני:** הצילום הראשון בוצע אחרי 13:00 (סיום סדר א׳) - קו "עכשיו" לא מוצג כש-`now >= endSec`.

**תרחיש בפועל (צולם):** avreich 11 ("שמואל ברוין"), **סדר דוגמא** (09:15-18:00), 2026-07-02, כניסה **10:15:00 → עדיין בפנים**.  
הסדר פעיל בזמן הצילום; קו "עכשיו" ב-~55% מה-timeline (inset-inline-start ~55%).

---

## צילומים

### 01 - קו "עכשיו" (drawer, timeline)

![קו עכשיו - שמואל ברוין, סדר דוגמא, 2026-07-02](01-drawer-11-now-line.png)

### 02 - סקירת טבלה (סדר א׳, 01/07)

![טבלת סדר א׳ 01/07/2026](02-table-overview.png)

### 03 - שורת auto-exit (986)

![שורת בדיקה בדיקה - auto-exit](03-table-986-auto-exit.png)

### 04 - שורת ones-pending (11)

![שורת שמואל ברוין - ones pending](04-table-11-ones-pending.png)

### 05 - drawer מלא (11, 01/07)

![drawer שמואל ברוין - מלא](05-drawer-11-busy.png)

### 06 - כרטיס אונס ממתין (crop שגוי)

![כרטיס אונס ממתין - crop](06-drawer-11-ones-card-pending.png)

### 07 - drawer auto-exit (986)

![drawer בדיקה בדיקה - auto-exit](07-drawer-986-auto-exit.png)

### 08 - drawer כניסה פתוחה (16)

![drawer ברוך וייס - עדיין בפנים](08-drawer-16-open-entry.png)

### 09 - שדה שעה עם שניות

![שדה HH:MM:SS בטופס הוספת כניסה](09-time-input-seconds.png)

### 10 - drawer ריק

![drawer ריק - אליעזר כץ](10-drawer-empty.png)

---

## פריטים שדולגו

| פריט | סיבה |
|------|------|
| `01` (תרחיב מקורי 986 + סדר א׳) | דולג בניסיון הראשון (~13:00 שעון ישראל, אחרי סיום סדר א׳). **הוחלף** בצילום 01 בפועל (11 + דוגמא) - ראה למעלה |

---

## תקלות / חריגות (תיעוד עובדתי)

1. **קו "עכשיו" תלוי-זמן:** מוצג רק כשהתאריך = היום, יש כניסה פתוחה חיה, ו-`now < endSec` של הסדר (`DayTimeline.tsx` + `toDisplaySegments`).
2. **פריט 06 - crop שגוי:** הקובץ מציג שורות טבלה במקום zoom על כרטיס האונס. התוכן הנדרש (אשר/דחה/ערוך/מחק, סיבה, "טופס נמסר", 11:30-12:00) **כן** נראה ב-`05-drawer-11-busy.png`.
3. **פתיחת drawer:** לחיצה על `gridcell` לא תמיד פותחת drawer; workaround: `document.querySelector('.ag-row[row-id="..."]').click()`.
4. **צילום שורות טבלה:** `browser_take_screenshot` עם ref על שורה מחזיר רק עמודת pinned (~120px); נדרש CDP `Page.captureScreenshot` עם clip לרוחב הטבלה.
5. **טופס "הוסף כניסה":** ברירת מחדל 09:00:00 / 13:00:00; בוטל בלי שמירה.

---

## נתוני בדיקה רלוונטיים

### 2026-07-01, סדר א׳

| avreich_id | שם | מצב |
|------------|-----|-----|
| 986 | בדיקה בדיקה | auto-exit, חלקי, 0:05:00 |
| 11 | שמואל ברוין | ones-pending, 2 אונסים (ממתין 11:30-12:00) |
| 16 | ברוך וייס | חלקי, עדיין בפנים, 3:20:00 |
| - | אליעזר כץ | שורה ריקה (לצילומים 09-10) |

### 2026-07-02, סדר דוגמא (פריט 01)

| avreich_id | שם | מצב |
|------------|-----|-----|
| 11 | שמואל ברוין | כניסה 10:15:00 → עדיין בפנים, קו "עכשיו" פעיל |

---

*נוצר: 2026-07-02. לשימוש כקונטקסט לשיחות עיצוב-מחדש.*
