> הוראה ל-agent: זהו הקשר-המשך מתוך שיחה קודמת. קרא את הקובץ במלואו, הפנם אותו כהקשר חי לכל אורך השיחה, והמשך מ"הצעד הבא" שמופיע למטה - בלי לשאול את המשתמש על מה דיברנו ובלי לחזור על דיונים שכבר הוכרעו. אם משהו מתנגש עם המצב הנוכחי של הקוד - ציין זאת לפני שתמשיך.

# Handoff: רשת ביטחון סטטית ל-server (ESLint + checkJs)

## נושא

הוספת ESLint + checkJs על כל `server/` כדי לתפוס שגיאות (קריאות לפונקציות שלא קיימות, משתנים לא מוגדרים, dead code) **לפני runtime** - בלי המרה ל-TypeScript, בלי tests, ובלי refactor של imports.

## מצב נוכחי

- **תכנון הושלם; הקוד עדיין לא הוטמע.**
- המשתמש ביקש לבצע **צעד-צעד לבד** לפי ההוראות שניתנו בשיחה.
- בקוד קיים (לבדיקה) פונקציית dead code ב-`server/services/attendance.service.js` שורות 684-686:

```js
function formatDateLocala(date) {
  return attendanceRepo.hi(data);
}
```

  - `attendanceRepo.hi` לא קיים ב-`attendance.repository.js`
  - `data` לא מוגדר (הפרמטר הוא `date`)
  - הפונקציה לא export-ed ולא נקראת - לכן `node --watch` לא מראה שגיאה

**הצעד הבא המיידי:** המשתמש מתחיל צעד 1 - התקנת חבילות ב-`server/` (`eslint`, `typescript`, `@eslint/js`, `globals`).

## רקע - למה אין שגיאות היום

| סיבה | הסבר |
|------|------|
| JS דינמי | שגיאות כמו `repo.hi()` מתגלות רק **ב-runtime** כשהשורה רצה |
| Dead code | קוד שלא נקרא לא נכשל בכלל |
| אין כלים ב-server | ב-client יש TypeScript + ESLint; ב-`server/package.json` אין `lint`/`typecheck` |
| `import * as` | ESLint רגיל **לא** תופס `attendanceRepo.hi()` - רק checkJs/type analysis |

`node --watch` מראה רק שגיאות **runtime** ו**טעינה** (import שבור, syntax) - לא ESLint/checkJs.

## החלטות שהתקבלו

| החלטה | Rationale |
|-------|-----------|
| **ESLint + checkJs על כל `server/**/*.js`** | כיסוי routes, controllers, services, repositories, utils, middleware, jobs |
| **קבצים נשארים `.js`** | המשתמש לא רוצה המרה ל-TypeScript |
| **`import * as` נשאר** | לא רוצה refactor; checkJs מזהה exports מהמודול המיובא ותופס `repo.hi()` |
| **בלי tests כרגע** | לא בשלב הזה |
| **`strict: false` ב-jsconfig** | פחות רעש בהתחלה; אפשר להקשיח אחר כך |
| **המשתמש מיישם לבד** | agent נותן הוראות; לא בוצע setup בשיחה זו |
| **IDE ליום-יום, טרמינל לפני commit** | קווים אדומים ב-Cursor אוטומטית; `npm run lint` + `typecheck` לפני commit |

## התלבטויות ומה שנדחה

| אלטרנטיבה | למה נדחה |
|-----------|----------|
| המרת server ל-TypeScript | המשתמש לא רוצה |
| Named imports ב-services | refactor גדול; נוח יותר עם `import * as` |
| Tests / integration tests | לא עכשיו |
| JSDoc רק על repositories | המשתמש ביקש פתרון **כולל** לכל ה-server - checkJs על כל הקבצים מספיק; JSDoc אופציונלי לדיוק נוסף |
| הסתמכות על `node --watch` בלבד | לא תופס dead code ולא `repo.hi()` עם namespace import |

## מה כל כלי תופס (על כל ה-server)

### ESLint
- משתנה לא מוגדר (`data`)
- dead code / unused vars (`formatDateLocala`)
- typos במשתנים מקומיים
- **לא** תופס `attendanceRepo.hi()`

### checkJs (`jsconfig.json` + `tsc --noEmit`)
- `attendanceRepo.hi()` - property שלא קיים על namespace import
- `attendanceService.xxx()` - typos בין שכבות
- import מקובץ שלא קיים
- משתנה לא מוגדר
- **לא** תופס: SQL, באגים לוגיים, `req.body` בלי JSDoc (ב-`strict: false` - בדרך כלל שקט)

## תוכנית יישום - צעדים (לביצוע עצמי)

### צעד 1: התקנה
```powershell
cd c:\Users\User\Desktop\kolel\server
npm install -D eslint typescript @eslint/js globals
```

### צעד 2: `server/jsconfig.json`
```json
{
  "compilerOptions": {
    "module": "NodeNext",
    "moduleResolution": "NodeNext",
    "target": "ES2022",
    "checkJs": true,
    "strict": false,
    "noEmit": true
  },
  "include": ["**/*.js"],
  "exclude": ["node_modules"]
}
```

### צעד 3: `server/eslint.config.js`
```js
import js from "@eslint/js";
import globals from "globals";

export default [
  {
    ignores: ["node_modules/**"],
  },
  {
    files: ["**/*.js"],
    ...js.configs.recommended,
    languageOptions: {
      ecmaVersion: 2022,
      sourceType: "module",
      globals: {
        ...globals.node,
      },
    },
    rules: {
      "no-unused-vars": ["warn", { argsIgnorePattern: "^_" }],
      "no-undef": "error",
    },
  },
];
```

### צעד 4: scripts ב-`server/package.json`
```json
"lint": "eslint .",
"typecheck": "tsc --noEmit"
```

### צעד 5: Cursor
- ESLint extension פעיל
- ב-monorepo: `eslint.workingDirectories` = `"auto"` אם ESLint לא רץ על `server/`

### צעד 6: הרצה ראשונה
```powershell
npm run typecheck
npm run lint
```
**צפוי:** הרבה שגיאות/אזהרות בקוד קיים - זה לא שובר את השרver.

### צעד 7: תיקון הדרגתי
- קודם errors בקבצים שעורכים
- `@ts-nocheck` בראש קובץ - בריחה **זמנית** לקובץ בודד בלבד
- למחוק את `formatDateLocala` (dead code לבדיקה)

### צעד 8: שגרה
- יום-יום: IDE (קווים אדומים + Problems)
- לפני commit: `npm run lint && npm run typecheck`
- `node --watch`: ללא שינוי

## סיכונים צפויים (לא שוברים runtime)

- Flood של diagnostics בהרצה ראשונה - תקן בהדרגה
- ESLint לא מופיע על server ב-monorepo - הגדר workingDirectories
- checkJs רועש על controllers עם Express - `@ts-nocheck` נקודתי אם צריך
- **סיכון אמיתי:** `@ts-nocheck` / disable בכל מקום - חוזרים ל"עיוור"

## שאלות פתוחות

- אין שאלות פתוחות על הכיוון - רק ביצוע.
- אם `typecheck` מחזיר המון שגיאות - לפרק מה לתקן קודם vs מה להתעלם (לפי בקשת המשתמש).

## קבצים / אזורי-קוד רלוונטיים

| נתיב | הקשר |
|------|------|
| `server/services/attendance.service.js` | דוגמת הבאג (684-686); `import * as attendanceRepo` |
| `server/repositories/attendance.repository.js` | אין `hi` - exports אמיתיים |
| `server/package.json` | אין עדיין lint/typecheck scripts |
| `client/eslint.config.js` | reference ל-flat config (client only) |
| `client/package.json` | reference - `lint`, `build` עם `tsc` |

## הכיוון להמשך

1. המשתמש מבצע צעדים 1-6 לבד.
2. אם נתקע - agent עוזר לפי פלט `typecheck`/`lint`.
3. אחרי setup - למחוק `formatDateLocala` ולוודא ש-IDE מראה שגיאות על דוגמאות דומות.
4. אופציונלי עתידי: CI, `strict: true` הדרגתי, tests - **לא** בשלב הנוכחי.
