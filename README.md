# Kolel

אפליקציית ווב לניהול כולל: אברכים, סדרים, מסכי ניהול והתחברות. הפרויקט מחולק ל־**client** (React) ו־**server** (Express + MySQL).

## מבנה

```
kolel/
  client/     # Vite + React + TypeScript + Tailwind
  server/     # Express (ESM) + JWT + MySQL
  docs/       # PRODUCT.md — החלטות מוצר ועיצוב
  kolel.sql   # סכמת בסיס הנתונים
```

## דרישות

- Node.js 20+
- MySQL / MariaDB

## הקמת בסיס הנתונים

```bash
mysql -u root -p < kolel.sql
```

פקודה זו יוצרת את ה-DB `kolel` עם כל הטבלאות.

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
