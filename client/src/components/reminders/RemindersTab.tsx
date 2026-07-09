import { useCallback, useMemo, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { remindersQueries } from '../../react-query/reminders'
import { SectionHeader } from '../ui/SectionHeader'
import { ErrorPanel } from '../ui/ErrorPanel'
import { ReminderCard } from './ReminderCard'
import { ScheduleDrawer } from './ScheduleDrawer'
import type { ReminderStream } from '../../types/reminder.type'

type StreamGroups = {
  ones: ReminderStream[]
  weekly: ReminderStream[]
  monthly: ReminderStream[]
}

function groupStreams(streams: ReminderStream[]): StreamGroups {
  const groups: StreamGroups = { ones: [], weekly: [], monthly: [] }
  for (const stream of streams) {
    if (stream.stream_kind === 'ones') {
      groups.ones.push(stream)
      continue
    }
    if (stream.bonus?.frequency === 'weekly') {
      groups.weekly.push(stream)
      continue
    }
    if (stream.bonus?.frequency === 'monthly') {
      groups.monthly.push(stream)
      continue
    }
    console.warn('[RemindersTab] unrecognized stream — not displayed', stream)
  }
  return groups
}

type ReminderSectionProps = {
  title: string
  description?: string
  streams: ReminderStream[]
  emptyMessage: string
  onOpenDrawer: (streamId: number) => void
}

function ReminderSection({
  title,
  description,
  streams,
  emptyMessage,
  onOpenDrawer,
}: ReminderSectionProps) {
  return (
    <section className="flex flex-col gap-3">
      <SectionHeader title={title} description={description} />
      {streams.length === 0 ? (
        <p className="rounded-xl border border-dashed border-(--color-border) bg-(--color-bg-surface) px-4 py-6 text-center text-sm text-(--color-text-muted)">
          {emptyMessage}
        </p>
      ) : (
        <div className="flex flex-col gap-3">
          {streams.map((stream) => (
            <ReminderCard
              key={stream.id}
              stream={stream}
              onOpenDrawer={() => onOpenDrawer(stream.id)}
            />
          ))}
        </div>
      )}
    </section>
  )
}

export function RemindersTab() {
  const remindersQ = useQuery(remindersQueries.list())

  // openStreamId — null = drawer closed; non-null = drawer open on this stream
  // lastStreamId — last stream that was ever opened; not reset on close so the
  //   drawer keeps a stable streamId during the 300ms exit animation (option C
  //   per docs/features/reminders-system.md Backlog #4).
  const [openStreamId, setOpenStreamId] = useState<number | null>(null)
  const [lastStreamId, setLastStreamId] = useState<number | null>(null)

  const handleOpenDrawer = useCallback((id: number) => {
    setLastStreamId(id)
    setOpenStreamId(id)
  }, [])

  const handleCloseDrawer = useCallback(() => {
    setOpenStreamId(null)
  }, [])

  const streams = useMemo(() => remindersQ.data ?? [], [remindersQ.data])
  const groups = useMemo(() => groupStreams(streams), [streams])

  if (remindersQ.isLoading) {
    return (
      <div className="py-12 text-center text-sm text-(--color-text-muted)">טוען תזכורות...</div>
    )
  }

  if (remindersQ.isError) {
    return (
      <ErrorPanel
        variant="compact"
        message={`שגיאה בטעינת תזכורות: ${remindersQ.error?.message ?? 'שגיאה לא ידועה'}`}
      />
    )
  }

  return (
    <>
      <section className="flex flex-1 flex-col gap-6 rounded-xl border border-(--color-border) bg-(--color-bg-surface) p-7 shadow-sm">
        <header>
          <h2 className="text-xl font-semibold text-(--color-text-primary)">תזכורות</h2>
          <p className="mt-1 text-sm text-(--color-text-secondary)">
            הגדרת מועדי תזכורות למערכת הטלפונית: אונס, בונוסים שבועיים ובונוסים חודשיים.
          </p>
        </header>

        <ReminderSection
          title="אונס"
          streams={groups.ones}
          emptyMessage="לא נמצאה הגדרת תזכורת לאונס."
          onOpenDrawer={handleOpenDrawer}
        />

        <ReminderSection
          title="בונוסים שבועיים"
          streams={groups.weekly}
          emptyMessage="אין תזכורות בקטגוריה זו."
          onOpenDrawer={handleOpenDrawer}
        />

        <ReminderSection
          title="בונוסים חודשיים"
          streams={groups.monthly}
          emptyMessage="אין תזכורות בקטגוריה זו."
          onOpenDrawer={handleOpenDrawer}
        />
      </section>

      {lastStreamId !== null && (
        <ScheduleDrawer
          streamId={lastStreamId}
          isOpen={openStreamId !== null}
          onClose={handleCloseDrawer}
        />
      )}
    </>
  )
}
