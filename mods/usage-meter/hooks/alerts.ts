// Decides which toasts to raise. Pure: the hook raises them and keeps `alerted`.

import { limitLabel, resetIn, type Measure } from './format'

export type Alert = { key: string; text: string }

const THRESHOLD = 90

type Reading = { key: string; percent: number; alert: () => Alert }

const readings = (m: Measure, now: number): Reading[] => {
  const found: Reading[] = []
  const percent = m.context.percent

  if (percent !== undefined) {
    found.push({
      key: 'context',
      percent,
      alert: () => ({
        key: 'context',
        text: `▲ context ${Math.round(percent)}% full · auto-compact soon`,
      }),
    })
  }

  for (const limit of m.rateLimits) {
    const key = `limit:${limit.kind}`

    found.push({
      key,
      percent: limit.percentUsed,
      alert: () => {
        const left = resetIn(limit, now)
        const reset = left === undefined ? '' : ` · resets in ${left}`

        return {
          key,
          text: `▲ ${limitLabel(limit.kind, 'short')} limit at ${Math.round(limit.percentUsed)}%${reset}`,
        }
      },
    })
  }

  return found
}

export const detect = (
  m: Measure,
  alerted: string[],
  now: number,
): { alerts: Alert[]; alerted: string[] } => {
  const alerts: Alert[] = []
  const next = new Set(alerted)

  for (const reading of readings(m, now)) {
    if (reading.percent >= THRESHOLD) {
      if (!next.has(reading.key)) {
        alerts.push(reading.alert())
        next.add(reading.key)
      }
    } else {
      next.delete(reading.key)
    }
  }

  return { alerts, alerted: [...next] }
}
