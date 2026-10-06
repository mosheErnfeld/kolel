export const ACTIVITY_DAYS_COPY = {
  row: {
    label: 'ימי פעילות',
    loadError: 'לא ניתן לטעון את ימי הפעילות',
    edit: 'עריכה',
  },
  modal: {
    allDaysOff:
      'לא נבחר אף יום - הסדר לא יתקיים כלל. להפסקת הסדר, ערוך את הסדר וכבה "סדר פעיל".',
    oneOffRedirect: 'לשינוי ליום אחד בלבד -',
    openCalendarLink: 'פתח את לוח השנה',
    save: 'שמור',
  },
  confirm: {
    title: 'אישור שינוי ימי פעילות',
    attendanceNote: 'לא משפיע על נוכחות שכבר דווחה.',
    confirm: 'שמור את השינוי',
    back: 'חזרה',
  },
  calendarPopoverCta: 'שינוי ימי פעילות בדף הסדר',
  form: {
    label: 'ימי פעילות',
    saveDaysFailed: 'הסדר נוצר, אך ימי הפעילות לא נשמרו - ניתן לקבוע אותם בדף הסדר.',
  },
} as const
