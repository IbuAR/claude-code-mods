// Builds the /meter pane as plain sections. Pure: the engine draws them.

import {
  formatCost,
  formatModel,
  formatTokens,
  isPlan,
  limitLabel,
  resetIn,
  type Measure,
} from './format'
import { meter, sortLimits, type Segment } from './row'

export type PaneRow = { label: string; value: Segment[] }
export type PaneSection = { title: string; rows: PaneRow[] }

const plain = (label: string, text: string, dim = false): PaneRow => ({
  label,
  value: [{ text, token: dim ? 'text-dim' : 'text' }],
})

const modelSection = (m: Measure): PaneSection => ({
  title: 'Model',
  rows: [
    plain('model', formatModel(m.model) || '—'),
    ...(m.effort ? [plain('effort', m.effort)] : []),
    ...(m.context.window > 0
      ? [plain('window', `${formatTokens(m.context.window)} tokens`)]
      : []),
  ],
})

const contextSection = (m: Measure): PaneSection => ({
  title: 'Context window',
  rows: [
    { label: 'used', value: meter(m.context.percent, 10) },
    ...(m.context.tokens !== undefined
      ? [
          plain(
            'tokens',
            `${formatTokens(m.context.tokens)} / ${formatTokens(m.context.window)}`,
          ),
        ]
      : []),
  ],
})

const limitsSection = (m: Measure, now: number): PaneSection => ({
  title: 'Plan limits',
  rows: sortLimits(m.rateLimits).flatMap(limit => {
    const rows: PaneRow[] = [
      {
        label: limitLabel(limit.kind, 'long'),
        value: meter(limit.percentUsed, 10),
      },
    ]

    const reset = resetIn(limit, now)

    if (reset !== undefined) {
      rows.push(plain('  resets', `in ${reset}`, true))
    }

    return rows
  }),
})

export const buildPane = (
  m: Measure,
  now: number,
  showCost = true,
): PaneSection[] => [
  modelSection(m),
  contextSection(m),
  ...(m.rateLimits.length > 0 ? [limitsSection(m, now)] : []),
  ...(m.cost && showCost
    ? [
        {
          title: 'Session',
          rows: [
            plain(isPlan(m.rateLimits) ? 'cost (list)' : 'cost (est.)', formatCost(m.cost)),
          ],
        },
      ]
    : []),
]

export const LABEL_WIDTH = 14

export const paneLines = (sections: PaneSection[]): string[] =>
  sections.flatMap(section => [
    section.title,
    ...section.rows.map(
      row => row.label.padEnd(LABEL_WIDTH) + row.value.map(s => s.text).join(''),
    ),
  ])
