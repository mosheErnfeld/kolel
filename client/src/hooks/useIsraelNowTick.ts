import { useState, useEffect } from 'react'
import { instantToIsraelLocal } from '../utils/grantUtils'

const ALIGN_BUFFER_MS = 250

/**
 * מחזיר את "עכשיו בישראל" בפורמט T-form (YYYY-MM-DDTHH:MM).
 * מתעדכן במעבר הדקה (tick מיושר) וברענון visibility.
 */
export function useIsraelNowTick(): string {
  const [now, setNow] = useState(() => instantToIsraelLocal(new Date()))

  useEffect(() => {
    let timeoutId: ReturnType<typeof setTimeout>
    let intervalId: ReturnType<typeof setInterval> | undefined

    const update = () => setNow(instantToIsraelLocal(new Date()))

    const scheduleAligned = () => {
      const msToNextMinute = 60_000 - (Date.now() % 60_000)
      timeoutId = setTimeout(() => {
        update()
        intervalId = setInterval(update, 60_000)
      }, msToNextMinute + ALIGN_BUFFER_MS)
    }

    const onVisible = () => {
      if (document.visibilityState !== 'visible') return
      update()
      clearTimeout(timeoutId)
      if (intervalId) {
        clearInterval(intervalId)
        intervalId = undefined
      }
      scheduleAligned()
    }

    scheduleAligned()
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      clearTimeout(timeoutId)
      if (intervalId) clearInterval(intervalId)
      document.removeEventListener('visibilitychange', onVisible)
    }
  }, [])

  return now
}
