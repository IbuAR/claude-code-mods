import { expect, test } from 'claude-code/testing'

import type { Measure } from './format'
import { buildPane, paneLines } from './pane'

const NOW = Date.parse('2026-12-07T12:00:00Z')

const measure = (over: Partial<Measure> = {}): Measure => ({
  model: 'claude-opus-5-5',
  effort: 'high',
  context: { percent: 58, tokens: 116_000, window: 200_000 },
  rateLimits: [
    { kind: 'five_hour', percentUsed: 23, resetsAt: '2026-12-07T14:14:00Z' },
    { kind: 'seven_day', percentUsed: 41, resetsAt: '2026-12-10T14:00:00Z' },
  ],
  cost: { usd: 1.42 },
  ...over,
})

test('on a plan the pane lists model, context, plan limits and session', () => {
  const titles = buildPane(measure(), NOW).map(s => s.title)

  expect(titles).toEqual(['Model', 'Context window', 'Plan limits', 'Session'])
})

test('on a plan the cost row says it is priced at list rates', () => {
  const lines = paneLines(buildPane(measure(), NOW))

  expect(lines).toContain('cost (list)   ~$1.42')
})

test('showCost off leaves the session section out', () => {
  const titles = buildPane(measure(), NOW, false).map(s => s.title)

  expect(titles).toEqual(['Model', 'Context window', 'Plan limits'])
})

test('on an API key the pane lists model, context and session, with no limits', () => {
  const titles = buildPane(measure({ rateLimits: [] }), NOW).map(s => s.title)

  expect(titles).toEqual(['Model', 'Context window', 'Session'])
})

test('the model section shows name, effort and window size', () => {
  const lines = paneLines(buildPane(measure(), NOW))

  expect(lines).toContain('Model')
  expect(lines).toContain('model         Opus 5.5')
  expect(lines).toContain('effort        high')
  expect(lines).toContain('window        200k tokens')
})

test('the effort row is left out when there is no effort', () => {
  const lines = paneLines(buildPane(measure({ effort: undefined }), NOW))

  expect(lines.some(l => l.startsWith('effort'))).toBe(false)
})

test('the context section shows a bar with percent, and tokens against the window', () => {
  const lines = paneLines(buildPane(measure(), NOW))

  expect(lines).toContain('used          ━━━━━━──── 58%')
  expect(lines).toContain('tokens        116k / 200k')
})

test('before the first response the context reads as unknown', () => {
  const lines = paneLines(
    buildPane(measure({ context: { window: 200_000 } }), NOW),
  )

  expect(lines).toContain('used          ────────── —')
  expect(lines.some(l => l.startsWith('tokens'))).toBe(false)
})

test('each plan limit shows its bar and when it resets', () => {
  const lines = paneLines(buildPane(measure(), NOW))

  expect(lines).toContain('5-hour        ━━──────── 23%')
  expect(lines).toContain('  resets      in 2h14m')
  expect(lines).toContain('7-day         ━━━━────── 41%')
  expect(lines).toContain('  resets      in 3d2h')
})

test('the session section labels the cost an estimate', () => {
  const lines = paneLines(buildPane(measure({ rateLimits: [] }), NOW))

  expect(lines).toContain('cost (est.)   ~$1.42')
})

test('with no cost the session section is left out', () => {
  const titles = buildPane(
    measure({ rateLimits: [], cost: undefined }),
    NOW,
  ).map(s => s.title)

  expect(titles).toEqual(['Model', 'Context window'])
})

test('the pane lists limits as 5-hour, 7-day, spend whatever order they arrive in', () => {
  const lines = paneLines(
    buildPane(
      measure({
        rateLimits: [
          { kind: 'spend_limit', percentUsed: 80 },
          { kind: 'seven_day', percentUsed: 41 },
          { kind: 'five_hour', percentUsed: 23 },
        ],
      }),
      NOW,
    ),
  )
  const labels = lines.filter(l => /^(5-hour|7-day|spend)/.test(l)).map(l => l.split(' ')[0])

  expect(labels).toEqual(['5-hour', '7-day', 'spend'])
})

test('pane values carry tokens too', () => {
  const rows = buildPane(measure(), NOW).flatMap(section => section.rows)

  for (const row of rows) {
    for (const segment of row.value) {
      expect(segment.token).toBeDefined()
      expect('dim' in segment).toBe(false)
    }
  }
})
