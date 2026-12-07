import { expect, test } from 'claude-code/testing'

import type { Measure } from './format'
import { buildRow, rowText } from './row'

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

test('wide terminal draws the full row, with the cost labelled list on a plan', () => {
  const row = buildRow(measure(), 120, NOW)

  expect(row.variant).toBe('full')
  expect(rowText(row)).toBe(
    'Opus 5.5 · high │ ctx ━━━━━━──── 58% │ 5h 23% ↻ 2h14m  7d 41% ↻ 3d2h │ ~$1.42 list',
  )
})

test('an API key (no plan limits) shows the full row with the cost', () => {
  const row = buildRow(measure({ rateLimits: [] }), 120, NOW)

  expect(row.variant).toBe('full')
  expect(rowText(row)).toBe('Opus 5.5 · high │ ctx ━━━━━━──── 58% │ ~$1.42')
})

test('an unknown price keeps its star before the list label on a plan', () => {
  const row = buildRow(measure({ cost: { usd: 3, hasUnknownPrice: true } }), 120, NOW)

  expect(rowText(row).endsWith('~$3.00* list')).toBe(true)
})

test('showCost off hides the cost on a plan and on an API key', () => {
  const plan = buildRow(measure(), 120, NOW, false)
  const key = buildRow(measure({ rateLimits: [] }), 120, NOW, false)

  expect(rowText(plan).includes('$')).toBe(false)
  expect(rowText(key).includes('$')).toBe(false)
})

test('a gateway spend limit is not a plan, so its cost stays', () => {
  const row = buildRow(
    measure({ rateLimits: [{ kind: 'spend_limit', percentUsed: 12 }] }),
    120,
    NOW,
  )

  expect(rowText(row).endsWith('~$1.42')).toBe(true)
})

test('medium drops the reset times when the full row (82 cells) does not fit', () => {
  const row = buildRow(measure(), 70, NOW)

  expect(row.variant).toBe('medium')
  expect(rowText(row)).toBe(
    'Opus 5.5 · high │ ctx ━━━━━━──── 58% │ 5h 23%  7d 41% │ ~$1.42 list',
  )
})

test('compact shrinks the bar to 5 cells', () => {
  const row = buildRow(measure(), 50, NOW)

  expect(row.variant).toBe('compact')
  expect(rowText(row)).toBe('Opus 5.5 · high │ ctx ━━━── 58% │ 5h 23%  7d 41%')
})

test('on an API key, compact also drops the cost', () => {
  const row = buildRow(measure({ rateLimits: [] }), 40, NOW)

  expect(row.variant).toBe('compact')
  expect(rowText(row)).toBe('Opus 5.5 · high │ ctx ━━━── 58%')
})

test('minimal keeps the model, context percent and the 5h limit', () => {
  const row = buildRow(measure(), 30, NOW)

  expect(row.variant).toBe('minimal')
  expect(rowText(row)).toBe('Opus 5.5 │ 58% │ 5h 23%')
})

test('the row never exceeds the columns it was given', () => {
  for (let columns = 24; columns <= 200; columns++) {
    const row = buildRow(measure(), columns, NOW)

    expect(rowText(row).length).toBeLessThanOrEqual(columns)
  }
})

test('below every variant it falls back to the model name alone', () => {
  const row = buildRow(measure(), 12, NOW)

  expect(row.variant).toBe('model')
  expect(rowText(row)).toBe('Opus 5.5')
})

test('with no rate limits (API key) the limit segments are left out', () => {
  const row = buildRow(measure({ rateLimits: [] }), 120, NOW)

  expect(rowText(row)).toBe('Opus 5.5 · high │ ctx ━━━━━━──── 58% │ ~$1.42')
})

test('with no cost the cost segment is left out', () => {
  const row = buildRow(measure({ cost: undefined }), 120, NOW)

  expect(rowText(row).includes('$')).toBe(false)
})

test('an unknown price is starred', () => {
  const row = buildRow(
    measure({ rateLimits: [], cost: { usd: 3, hasUnknownPrice: true } }),
    120,
    NOW,
  )

  expect(rowText(row).endsWith('~$3.00*')).toBe(true)
})

test('before the first response the context reads as unknown', () => {
  const row = buildRow(
    measure({ context: { window: 200_000 }, rateLimits: [], cost: undefined }),
    120,
    NOW,
  )

  expect(rowText(row)).toBe('Opus 5.5 · high │ ctx ────────── —')
})

test('effort is left out when the model reports none', () => {
  const row = buildRow(measure({ effort: undefined }), 120, NOW)

  expect(rowText(row).startsWith('Opus 5.5 │ ctx')).toBe(true)
})

test('a gateway spend limit is labelled spend', () => {
  const row = buildRow(
    measure({ rateLimits: [{ kind: 'spend_limit', percentUsed: 12 }] }),
    120,
    NOW,
  )

  expect(rowText(row)).toContain('spend 12%')
})

test('percentages are colored by level: text, warning, error', () => {
  const colorOfPct = (pct: number) => {
    const row = buildRow(measure({ context: { percent: pct, window: 200_000 } }), 120, NOW)

    return row.segments.find(s => s.text === ` ${pct}%`)?.token
  }

  expect(colorOfPct(58)).toBe('text')
  expect(colorOfPct(78)).toBe('warning')
  expect(colorOfPct(94)).toBe('error')
})

test('the model is bold in the brand color', () => {
  const row = buildRow(measure(), 120, NOW)

  expect(row.segments[0]).toEqual({ text: 'Opus 5.5', token: 'claude', bold: true })
})

test('an empty model name leaves no stray separator', () => {
  const row = buildRow(measure({ model: '', effort: undefined }), 120, NOW)

  expect(rowText(row).startsWith('ctx')).toBe(true)
})

const SHUFFLED: Measure['rateLimits'] = [
  { kind: 'spend_limit', percentUsed: 80 },
  { kind: 'seven_day', percentUsed: 41 },
  { kind: 'five_hour', percentUsed: 23 },
]

test('limits arriving as spend, 7d, 5h are drawn 5h, 7d, spend', () => {
  const row = buildRow(measure({ rateLimits: SHUFFLED, cost: undefined }), 120, NOW)
  const text = rowText(row)

  expect(text.indexOf('5h')).toBeGreaterThan(-1)
  expect(text.indexOf('5h')).toBeLessThan(text.indexOf('7d'))
  expect(text.indexOf('7d')).toBeLessThan(text.indexOf('spend'))
})

test('the minimal row shows the 5h limit even when it arrives last', () => {
  const row = buildRow(measure({ rateLimits: SHUFFLED }), 30, NOW)

  expect(row.variant).toBe('minimal')
  expect(rowText(row).endsWith('5h 23%')).toBe(true)
})

const LONG = 'x'.repeat(60)

test('the row fits the columns for a 60-character model id at every width', () => {
  for (let columns = 1; columns <= 200; columns++) {
    const text = rowText(buildRow(measure({ model: LONG }), columns, NOW))

    expect(text.length).toBeLessThanOrEqual(columns)
  }
})

test('a model name that does not fit ends with an ellipsis', () => {
  const row = buildRow(measure({ model: LONG }), 20, NOW)

  expect(row.variant).toBe('model')
  expect(rowText(row)).toBe('x'.repeat(19) + '…')
})

test('a one-column terminal gets a single ellipsis', () => {
  expect(rowText(buildRow(measure({ model: LONG }), 1, NOW))).toBe('…')
})

test('every segment is drawn with a design token, never a raw color or dim flag', () => {
  const rows = [120, 60, 40].map(c => buildRow(measure(), c, NOW))

  for (const row of rows) {
    for (const segment of row.segments) {
      expect(segment.token).toBeDefined()
      expect('color' in segment).toBe(false)
      expect('dim' in segment).toBe(false)
    }
  }
})

test('separators and the empty bar are border, labels and reset times are text-dim', () => {
  const row = buildRow(measure(), 120, NOW)
  const tokenOf = (text: string) => row.segments.find(s => s.text === text)?.token

  expect(tokenOf(' │ ')).toBe('border')
  expect(tokenOf('────')).toBe('border')
  expect(tokenOf('ctx ')).toBe('text-dim')
  expect(tokenOf('5h')).toBe('text-dim')
  expect(tokenOf(' ↻ 2h14m')).toBe('text-dim')
})
