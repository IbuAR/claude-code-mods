// Design tokens (the names in the FigCraft file) mapped to Claude Code theme keys.
// This is the only place that knows the theme's names.

export type Token = 'claude' | 'text' | 'text-dim' | 'border' | 'warning' | 'error'

export type InkProps = { color?: string; dimColor?: boolean }

export const THEME: Record<Token, InkProps> = {
  claude: { color: 'claude' },
  text: { color: 'text' },
  'text-dim': { dimColor: true },
  border: { color: 'subtle' },
  warning: { color: 'warning' },
  error: { color: 'error' },
}

export const inkProps = (token: Token): InkProps => THEME[token]
