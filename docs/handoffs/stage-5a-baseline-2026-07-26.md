# Baseline לפני שלב 5א (2026-07-26)

נוצר אוטומטית כחלק מהכנת סעיף 0 בתכנית `stage-5a-columns-execution`.

## Commit-בסיס

- Hash: `60221c0`
- הודעה: Sync attendance export UI, calendar DayPanel work, and related docs.
- עץ העבודה אחרי הקומיט: נקי (למעט קבצי baseline אלה אם לא מקומטים).

## Build

- פקודה: `npm run build` ב-`client/`
- תוצאה: הצלחה (`✓ built in ~20s`)
- אזהרות שאינן רגרסיה: גודל chunk / plugin timings של Vite
- פלט מלא: `baseline-build-2026-07-26.txt`

## Lint

- פקודה: `npm run lint` ב-`client/`
- תוצאה: 0 errors, 8 warnings של `react-hooks/incompatible-library` על `watch()` מ-react-hook-form
- כולל את האזהרה הידועה מ-4א ב-`CustomExportPanel.tsx` (שורה 38) - חלק מה-baseline, לא רגרסיה של 5א
- פלט מלא: `baseline-lint-2026-07-26.txt`

## קובץ Excel ייחוס (ייצוא מהיר)

- קובץ: `reference-quick-export-baseline-2026-07-26.xlsx`
- מקור: הורדת `ייצוא מהיר` מהיום (2026-07-26 ~12:50), טווח 2026-07-01 עד 2026-07-26
- שימוש: השוואת "קובץ מהיר זהה לפני ואחרי" אחרי 5א-1 ו-5א-2

## הצעד הבא

הרצת סוכן זול על תת-שלב 5א-1 לפי סעיף 3 בתכנית הביצוע.
