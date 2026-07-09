export const remindersKeys = {
  all: ['reminders'] as const,
  list: () => [...remindersKeys.all, 'list'] as const,
  schedule: (streamId: number) => [...remindersKeys.all, 'schedule', streamId] as const,
}
