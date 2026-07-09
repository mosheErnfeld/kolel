import { queryOptions } from '@tanstack/react-query'
import { listStreams, listSchedule } from '../../api/remindersApi'
import { remindersKeys } from './reminders.keys'

export const remindersQueries = {
  list: () =>
    queryOptions({
      queryKey: remindersKeys.list(),
      queryFn: listStreams,
    }),
  schedule: (streamId: number) =>
    queryOptions({
      queryKey: remindersKeys.schedule(streamId),
      queryFn: () => listSchedule(streamId),
    }),
}
