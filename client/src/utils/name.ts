type NameParts = {
  first_name?: string | null
  last_name?: string | null
}

/**
 * מקור-האמת היחיד לפורמט "שם מלא" בכל האפליקציה: שם משפחה לפני שם פרטי.
 * יש להשתמש בזה בכל מקום שמציג שם של אברך/משתמש/יוצר-גרנט וכו' — במקום שרשור ידני.
 */
export function formatFullName(person: NameParts | null | undefined): string {
  if (!person) return ''
  return [person.last_name, person.first_name]
    .filter((part): part is string => Boolean(part && part.trim()))
    .join(' ')
}
