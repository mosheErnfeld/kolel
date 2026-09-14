export const ACTIVITY_DAYS_COPY = {
  row: {
    label: 'ימי פעילות',
    loadError: 'לא ניתן לטעון את ימי הפעילות',
    fallbackNotice: 'לא הוגדרו ימי פעילות - זו ברירת המחדל',
    allDaysOff: 'הסדר לא מתקיים באף יום',
    changeDays: 'שנה ימים',
    editPending: 'ערוך',
    cancelPending: 'בטל',
  },
  modal: {
    inactiveSeder: 'הסדר לא פעיל - ההגדרה תישמר ותחול כשיופעל מחדש',
    firstDefinition: 'טרם הוגדרו ימי פעילות לסדר. בחר מאיזה תאריך ההגדרה חלה.',
    allDaysOff:
      'לא נבחר אף יום. להפסקת הסדר עצמו - הגדר אותו כלא פעיל בעריכת הסדר.',
    returnsToCurrent:
      'הימים שנבחרו זהים למצב הנוכחי. הפעולה המתאימה היא ביטול השינוי המתוזמן.',
    earlierThanAnchor:
      'כדי שהשינוי יחול מוקדם יותר - בטל את השינוי המתוזמן וקבע מחדש.',
    lockedDateHint: 'לשינוי התאריך - בטל את השינוי וקבע מחדש.',
    oneOffRedirect: 'לשינוי ליום אחד בלבד - בלוח השנה',
    openCalendarLink: 'פתח את לוח השנה',
    customDateSection: 'החל מתאריך אחר',
    effectiveFromLabel: 'תאריך תחולה',
    customDateTooEarly: 'בחר תאריך של מחר או מאוחר יותר',
    firstDefinitionDateTooLate:
      'תאריך ההגדרה הראשונה יכול להיות היום או מוקדם יותר',
    save: 'שמור',
  },
  cancelPending: {
    title: 'ביטול שינוי מתוזמן',
    confirm: 'בטל את השינוי',
  },
  calendarPopoverCta: 'שינוי ימי פעילות בדף הסדר',
} as const
