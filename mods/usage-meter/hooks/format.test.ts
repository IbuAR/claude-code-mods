import { expect, test } from 'claude-code/testing'

import {
  bar,
  formatCost,
  formatDuration,
  formatModel,
  formatTokens,
  level,
  limitLabel,
  resetIn,
} from './format'

test('level is normal below 70, warning from 70, critical from 90', () => {
  expect(level(0)).toBe('normal')
  expect(level(69.9)).toBe('normal')
  expect(level(70)).toBe('warning')
  expect(level(89.9)).toBe('warning')
  expect(level(90)).toBe('critical')
  expect(level(120)).toBe('critical')
})

test('bar fills proportionally with ━ and pads with ─', () => {
  expect(bar(58, 10)).toBe('━━━━━━────')
  expect(bar(0, 10)).toBe('──────────')
  expect(bar(100, 10)).toBe('━━━━━━━━━━')
  expect(bar(58, 5)).toBe('━━━──')
  expect(bar(94, 5)).toBe('━━━━━')
})

test('bar clamps out-of-range percentages', () => {
  expect(bar(-5, 4)).toBe('────')
  expect(bar(250, 4)).toBe('━━━━')
})

test('formatModel turns a model id into a short name', () => {
  expect(formatModel('claude-opus-5-5')).toBe('Opus 5.5')
  expect(formatModel('claude-fable-5-2')).toBe('Fable 5.2')
  expect(formatModel('claude-sonnet-5-5')).toBe('Sonnet 5.5')
  expect(formatModel('claude-haiku-5-5')).toBe('Haiku 5.5')
})

test('formatModel drops date and context suffixes', () => {
  expect(formatModel('claude-sonnet-4-5-20250929')).toBe('Sonnet 4.5')
  expect(formatModel('claude-opus-5-5[1m]')).toBe('Opus 5.5 1M')
})

test('formatModel keeps an unknown id as it is', () => {
  expect(formatModel('my-gateway-model')).toBe('my-gateway-model')
  expect(formatModel('')).toBe('')
})

test('formatDuration shows the two largest units', () => {
  expect(formatDuration(0)).toBe('<1m')
  expect(formatDuration(30_000)).toBe('<1m')
  expect(formatDuration(48 * 60_000)).toBe('48m')
  expect(formatDuration((2 * 60 + 14) * 60_000)).toBe('2h14m')
  expect(formatDuration((3 * 24 + 2) * 3_600_000)).toBe('3d2h')
  expect(formatDuration(2 * 3_600_000)).toBe('2h')
})

test('formatDuration treats a past time as under a minute', () => {
  expect(formatDuration(-5000)).toBe('<1m')
})

test('formatCost is labelled an estimate, with * for unknown prices', () => {
  expect(formatCost({ usd: 1.4249 })).toBe('~$1.42')
  expect(formatCost({ usd: 0 })).toBe('~$0.00')
  expect(formatCost({ usd: 12.5, hasUnknownPrice: true })).toBe('~$12.50*')
  expect(formatCost({ usd: 123.456 })).toBe('~$123.46')
})

test('formatTokens abbreviates thousands and millions', () => {
  expect(formatTokens(950)).toBe('950')
  expect(formatTokens(116_000)).toBe('116k')
  expect(formatTokens(116_400)).toBe('116k')
  expect(formatTokens(1_000_000)).toBe('1M')
  expect(formatTokens(1_250_000)).toBe('1.3M')
})

test('limitLabel gives the short and the long name of each known limit', () => {
  expect(limitLabel('five_hour', 'short')).toBe('5h')
  expect(limitLabel('five_hour', 'long')).toBe('5-hour')
  expect(limitLabel('seven_day', 'short')).toBe('7d')
  expect(limitLabel('seven_day', 'long')).toBe('7-day')
  expect(limitLabel('spend_limit', 'short')).toBe('spend')
  expect(limitLabel('spend_limit', 'long')).toBe('spend')
})

test('limitLabel shows an unknown kind as it is', () => {
  expect(limitLabel('weekly_opus', 'short')).toBe('weekly_opus')
  expect(limitLabel('weekly_opus', 'long')).toBe('weekly_opus')
})

const NOW = Date.parse('2026-12-07T12:00:00Z')

test('resetIn formats the time left until the reset', () => {
  expect(resetIn({ kind: 'five_hour', percentUsed: 1, resetsAt: '2026-12-07T14:14:00Z' }, NOW)).toBe('2h14m')
})

test('resetIn is undefined without a reset time', () => {
  expect(resetIn({ kind: 'five_hour', percentUsed: 1 }, NOW)).toBeUndefined()
})

test('resetIn is undefined for a reset time that is not a date', () => {
  expect(resetIn({ kind: 'five_hour', percentUsed: 1, resetsAt: 'soon' }, NOW)).toBeUndefined()
})

test('resetIn reads <1m for a reset time already past', () => {
  expect(resetIn({ kind: 'five_hour', percentUsed: 1, resetsAt: '2026-12-07T11:00:00Z' }, NOW)).toBe('<1m')
})

test('formatModel shortens Anthropic, Bedrock and Vertex ids alike', () => {
  const ids = [
    'claude-opus-5-5',
    'claude-opus-5-5-20261101',
    'claude-opus-5-5@20261101',
    'anthropic.claude-opus-5-5-v1:0',
    'us.anthropic.claude-opus-5-5-v1:0',
    'eu.anthropic.claude-opus-5-5-v1:0',
  ]

  for (const id of ids) {
    expect(formatModel(id)).toBe('Opus 5.5')
  }
})

test('formatModel keeps the 1M suffix on a cloud id', () => {
  expect(formatModel('us.anthropic.claude-opus-5-5-v1:0[1m]')).toBe('Opus 5.5 1M')
})

test('formatModel shows an id it does not recognise as it is', () => {
  expect(formatModel('my-gateway/custom-model')).toBe('my-gateway/custom-model')
})
