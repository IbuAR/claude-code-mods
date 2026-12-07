import { expect, test } from 'claude-code/testing'

import type { Measure } from './format'
import { detect } from './alerts'

const NOW = Date.parse('2026-12-07T12:00:00Z')

const measure = (over: Partial<Measure> = {}): Measure => ({
  model: 'claude-opus-5-5',
  context: { percent: 50, window: 200_000 },
  rateLimits: [{ kind: 'five_hour', percentUsed: 40, resetsAt: '2026-12-07T12:48:00Z' }],
  ...over,
})

test('nothing below 90% raises an alert', () => {
  const result = detect(measure(), [], NOW)

  expect(result.alerts).toEqual([])
  expect(result.alerted).toEqual([])
})

test('a limit crossing 90% raises one error alert with its reset time', () => {
  const m = measure({
    rateLimits: [{ kind: 'five_hour', percentUsed: 94, resetsAt: '2026-12-07T12:48:00Z' }],
  })

  const result = detect(m, [], NOW)

  expect(result.alerts).toEqual([
    { key: 'limit:five_hour', text: '▲ 5h limit at 94% · resets in 48m' },
  ])
})

test('exactly 90% counts as a crossing, 89.9% does not', () => {
  const at = (pct: number) =>
    detect(measure({ rateLimits: [{ kind: 'seven_day', percentUsed: pct }] }), [], NOW).alerts

  expect(at(90)).toHaveLength(1)
  expect(at(89.9)).toHaveLength(0)
})

test('the context window crossing 90% raises a warning alert', () => {
  const result = detect(measure({ context: { percent: 91.4, window: 200_000 } }), [], NOW)

  expect(result.alerts).toEqual([
    { key: 'context', text: '▲ context 91% full · auto-compact soon' },
  ])
})

test('a window that stays above 90% alerts only once', () => {
  const m = measure({ context: { percent: 93, window: 200_000 } })
  const first = detect(m, [], NOW)
  const second = detect(m, first.alerted, NOW)

  expect(first.alerts).toHaveLength(1)
  expect(second.alerts).toEqual([])
  expect(second.alerted).toEqual(['context'])
})

test('dropping below 90% re-arms the alert for the next crossing', () => {
  const high = measure({ context: { percent: 95, window: 200_000 } })
  const low = measure({ context: { percent: 12, window: 200_000 } })

  const first = detect(high, [], NOW)
  const afterReset = detect(low, first.alerted, NOW)
  const again = detect(high, afterReset.alerted, NOW)

  expect(afterReset.alerted).toEqual([])
  expect(again.alerts).toHaveLength(1)
})

test('two windows crossing together raise two alerts', () => {
  const m = measure({
    context: { percent: 92, window: 200_000 },
    rateLimits: [{ kind: 'five_hour', percentUsed: 91 }],
  })

  const result = detect(m, [], NOW)

  expect(result.alerts.map(a => a.key)).toEqual(['context', 'limit:five_hour'])
})

test('a limit with no reset time leaves the reset out of the text', () => {
  const m = measure({ rateLimits: [{ kind: 'spend_limit', percentUsed: 97 }] })

  expect(detect(m, [], NOW).alerts[0]?.text).toBe('▲ spend limit at 97%')
})

test('an unknown context percent is ignored', () => {
  const result = detect(measure({ context: { window: 200_000 } }), [], NOW)

  expect(result.alerts).toEqual([])
})
