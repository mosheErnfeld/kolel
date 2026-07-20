# Dev setup - התחברות ובדיקות חיות

## משתמש-בדיקות (dev בלבד)

מקור-האמת לערכי-ההתחברות הוא הקובץ `client/src/config/devCredentials.ts`.
ערכיו גם ממלאים אוטומטית את טופס הלוגין (`client/src/components/login/LoginForm.tsx`
מייבא אותם - אין ערכים קשיחים בקומפוננטה).

**לשינוי:** ערוך את `client/src/config/devCredentials.ts` בלבד; הלוגין יתעדכן אוטומטית.

הערכים כרגע (dev בלבד, לא סודות פרודקשן):
- אימייל: `ernfeld@gmail.com`
- סיסמה: `123456`

## מתכון אימות ל-endpoint (בדיקה חיה ידנית)

1. שלח `POST /api/auth/login` עם גוף JSON:
   `{ "email": "ernfeld@gmail.com", "password": "123456" }`
2. התגובה מכילה JWT (token).
3. בממשק: ה-token נשמר בעוגיית `token`, ו-`client/src/api/axiosClient.ts`
   מצרף אוטומטית header `Authorization: Bearer <token>` לכל קריאה.
4. בבדיקה חיצונית (curl/סקריפט): קח את ה-token מהתגובה, וצרף לכל קריאה
   מוגנת את ה-header `Authorization: Bearer <token>`.

סקריפטי אימות-חי הם ארעיים - אינם נכנסים ל-git.
