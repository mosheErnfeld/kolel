# Kolel

אפליקציית ווב לניהול כולל: אברכים, סדרים, מסכי ניהול והתחברות. הפרויקט מחולק ל־**client** (React) ו־**server** (Express + MySQL).

## מבנה

```
kolel/
  client/            # Vite + React + TypeScript + Tailwind
  server/            # Express (ESM) + JWT + MySQL
  docs/              # PRODUCT.md - החלטות מוצר ועיצוב
  kolel.sql          # מבנה בסיס הנתונים - פרודקשן
  kolel-xampp.sql    # מבנה בסיס הנתונים - פיתוח מקומי
```

## דרישות

- Node.js 20+
- MySQL / MariaDB

## בסיס הנתונים

הפרויקט עובד מול **שתי סביבות נפרדות**, ולכל אחת קובץ מבנה משלה:

| קובץ | סביבה | מנוע |
|--------|--------|------|
| `kolel.sql` | פרודקשן (שרת מרוחק) | MySQL 8.0 |
| `kolel-xampp.sql` | פיתוח מקומי (XAMPP) | MariaDB 10.4 |

שני הקבצים הם ייצוא **מבנה בלבד** מ-phpMyAdmin - טבלאות, אינדקסים וקשרים, ללא נתונים.
הם מתעדים את הסכמה ומתעדכנים אחרי כל שינוי מבנה.

שינויי סכמה מבוצעים ידנית ב-phpMyAdmin. אין מנגנון מיגרציות בקוד, ואין לערוך את קבצי ה-SQL ביד.

### הקמה מאפס

הקבצים אינם כוללים `CREATE DATABASE`, ולכן יש ליצור את בסיס הנתונים תחילה.
השתמש בקובץ שתואם למנוע שלך:

```bash
mysql -u root -p -e "CREATE DATABASE kolel CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci;"
mysql -u root -p kolel < kolel-xampp.sql
```

הקידוד אינו שרירותי: הטבלה `attendance_ones` אינה מצהירה על קידוד משלה ויורשת את
ברירת המחדל של בסיס הנתונים.

## הגדרת שרת

מתוך תיקיית `server/`:

1. צור קובץ `.env`:

   ```env
   DB_HOST=localhost
   DB_USER=root
   DB_PASSWORD=
   DB_NAME=kolel
   JWT_SECRET=החלף_בסוד_אמיתי
   JWT_EXPIRES_IN=7d
   ```

2. התקנה והרצה:

   ```bash
   cd server
   npm install
   node server.js
   ```

   השרת מאזין על פורט **3000**.

## הגדרת לקוח

מתוך תיקיית `client/`:

```bash
cd client
npm install
npm run dev
```

בפיתוח, Vite מפנה בקשות מ־`/api` ל־`http://localhost:3000`, כך שהדפדפן משתמש ב־`baseURL` יחסי (`/api`) בלי CORS ידני.

## סקריפטים שימושיים

| מיקום | פקודה | תיאור |
|--------|--------|--------|
| `server/` | `node server.js` | הרצת שרת |
| `client/` | `npm run dev` | שרת פיתוח Vite |
| `client/` | `npm run build` | בנייה לפרודקשן |
| `client/` | `npm run lint` | ESLint |

## מוצר ועיצוב

רשימת דפים, זרימות והחלטות מוצר — **`docs/PRODUCT.md`**. כדאי לעדכן אותו אחרי סיכומים בצ'אט, כדי שסוכן ה-AI יבין במהירות מה האתר אמור לכלול.

## קונבנציות לפיתוח

כללי Cursor לפרויקט נמצאים ב־`.cursor/rules/` (סקירה כללית, client, server). טפסים בצד הלקוח: **react-hook-form** (מפורט בכללים).
