// Builds the status row as plain segments. Pure: the engine draws them.

import {
  bar,
  formatCost,
  formatModel,
  isPlan,
  level,
  limitLabel,
  resetIn,
  type Limit,
  type Measure,
} from './format'
import type { Token } from './tokens'

// Every segment names a design token; tokens.ts maps it to the person's theme.
export type Segment = {
  text: string
  token: Token
  bold?: boolean
}

export type Variant = 'full' | 'medium' | 'compact' | 'minimal' | 'model'

export type Row = { variant: Variant; segments: Segment[] }

const SEP: Segment = { text: ' │ ', token: 'border' }
const GAP: Segment = { text: '  ', token: 'text-dim' }

const ORDER = ['five_hour', 'seven_day']

export const levelToken = (pct: number): Token => {
  const l = level(pct)

  return l === 'critical' ? 'error' : l === 'warning' ? 'warning' : 'text'
}

const head = (m: Measure, withEffort: boolean): Segment[] => {
  const name = formatModel(m.model)

  if (name === '') {
    return []
  }

  const segments: Segment[] = [{ text: name, token: 'claude', bold: true }]

  if (withEffort && m.effort) {
    segments.push({ text: ` · ${m.effort}`, token: 'text-dim' })
  }

  return segments
}

// The bar and its percent, with no label: shared by the row and the pane.
export const meter = (percent: number | undefined, cells: number): Segment[] => {
  if (percent === undefined) {
    return [
      { text: bar(0, cells), token: 'border' },
      { text: ' —', token: 'text-dim' },
    ]
  }

  const barText = bar(percent, cells)
  const filled = barText.replace(/─/g, '')
  const empty = barText.slice(filled.length)
  const token = levelToken(percent)
  const segments: Segment[] = []

  if (filled) segments.push({ text: filled, token })
  if (empty) segments.push({ text: empty, token: 'border' })

  segments.push({ text: ` ${Math.round(percent)}%`, token })

  return segments
}

const context = (m: Measure, cells: number): Segment[] => [
  { text: 'ctx ', token: 'text-dim' },
  ...meter(m.context.percent, cells),
]

export const sortLimits = (limits: Limit[]): Limit[] =>
  [...limits].sort((a, b) => {
    const ia = ORDER.indexOf(a.kind)
    const ib = ORDER.indexOf(b.kind)

    return (ia === -1 ? ORDER.length : ia) - (ib === -1 ? ORDER.length : ib)
  })

const limitSegments = (limit: Limit, now: number, withReset: boolean): Segment[] => {
  const segments: Segment[] = [
    { text: limitLabel(limit.kind, 'short'), token: 'text-dim' },
    { text: ` ${Math.round(limit.percentUsed)}%`, token: levelToken(limit.percentUsed) },
  ]

  const reset = withReset ? resetIn(limit, now) : undefined

  if (reset !== undefined) {
    segments.push({ text: ` ↻ ${reset}`, token: 'text-dim' })
  }

  return segments
}

const limits = (m: Measure, now: number, withReset: boolean): Segment[] =>
  sortLimits(m.rateLimits).flatMap((limit, i) => [
    ...(i > 0 ? [GAP] : []),
    ...limitSegments(limit, now, withReset),
  ])

// On a plan the figure is a list-rate estimate, not a charge, so it says so.
const cost = (m: Measure, showCost: boolean): Segment[] =>
  m.cost && showCost
    ? [
        {
          text: formatCost(m.cost) + (isPlan(m.rateLimits) ? ' list' : ''),
          token: 'text-dim',
        },
      ]
    : []

const join = (groups: Segment[][]): Segment[] =>
  groups.filter(g => g.length > 0).flatMap((g, i) => (i > 0 ? [SEP, ...g] : g))

const minimal = (m: Measure, now: number): Segment[] => {
  const percent = m.context.percent
  const ctx: Segment[] =
    percent === undefined
      ? [{ text: '—', token: 'text-dim' }]
      : [{ text: `${Math.round(percent)}%`, token: levelToken(percent) }]
  const primary = sortLimits(m.rateLimits)[0]

  return join([head(m, false), ctx, primary ? limitSegments(primary, now, false) : []])
}

export const rowText = (row: Row): string => row.segments.map(s => s.text).join('')

const variants = (m: Measure, now: number, showCost: boolean): Row[] => [
  {
    variant: 'full',
    segments: join([head(m, true), context(m, 10), limits(m, now, true), cost(m, showCost)]),
  },
  {
    variant: 'medium',
    segments: join([head(m, true), context(m, 10), limits(m, now, false), cost(m, showCost)]),
  },
  {
    variant: 'compact',
    segments: join([head(m, true), context(m, 5), limits(m, now, false)]),
  },
  { variant: 'minimal', segments: minimal(m, now) },
]

// Cuts the segments to `columns` cells, ending with … when anything was lost.
const clip = (segments: Segment[], columns: number): Segment[] => {
  const text = segments.map(s => s.text).join('')

  const first = segments[0]

  if (first === undefined || text.length <= columns) {
    return segments
  }

  const kept = columns <= 1 ? '' : text.slice(0, columns - 1)

  return [{ ...first, text: columns < 1 ? '' : kept + '…' }]
}

export const buildRow = (
  m: Measure,
  columns: number,
  now: number,
  showCost = true,
): Row =>
  variants(m, now, showCost).find(row => rowText(row).length <= columns) ?? {
    variant: 'model',
    segments: clip(head(m, false), columns),
  }
