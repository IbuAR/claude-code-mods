import { expect, test } from 'claude-code/testing'

import { inkProps, THEME, type Token } from './tokens'

test('the token map holds exactly the six tokens the mod draws with', () => {
  expect(Object.keys(THEME).sort()).toEqual(
    ['border', 'claude', 'error', 'text', 'text-dim', 'warning'].sort(),
  )
})

test('tokens map to Claude Code theme keys', () => {
  expect(inkProps('claude')).toEqual({ color: 'claude' })
  expect(inkProps('text')).toEqual({ color: 'text' })
  expect(inkProps('border')).toEqual({ color: 'subtle' })
  expect(inkProps('warning')).toEqual({ color: 'warning' })
  expect(inkProps('error')).toEqual({ color: 'error' })
})

test('text-dim has no theme key: it is Ink dim', () => {
  expect(inkProps('text-dim')).toEqual({ dimColor: true })
})

test('every token resolves to something to draw', () => {
  for (const token of Object.keys(THEME) as Token[]) {
    expect(Object.keys(inkProps(token)).length).toBeGreaterThan(0)
  }
})
