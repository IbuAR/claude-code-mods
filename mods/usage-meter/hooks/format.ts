// Pure formatting for the usage meter. No engine calls in this file.

export type Limit = { kind: string; percentUsed: number; resetsAt?: string }

export type Measure = {
  model: string
  effort?: string
  context: { percent?: number; tokens?: number; window: number }
  rateLimits: Limit[]
  cost?: { usd: number; hasUnknownPrice?: true }
}

export type Usage = Omit<Measure, 'model' | 'effort'>

export type Who = { model: string; effort?: string }

// A Pro or Max plan reports a 5-hour or 7-day window. An API key reports none,
// and a gateway only a spend limit. On a plan, usage inside it is not billed in
// dollars, so a cost figure there would read as a charge that does not exist.
export const isPlan = (limits: Limit[]): boolean =>
  limits.some(l => l.kind === 'five_hour' || l.kind === 'seven_day')

export type Level = 'normal' | 'warning' | 'critical'

export const level = (pct: number): Level =>
  pct >= 90 ? 'critical' : pct >= 70 ? 'warning' : 'normal'

export const bar = (pct: number, cells: number): string => {
  const clamped = Math.min(100, Math.max(0, pct))
  const filled = Math.round((clamped / 100) * cells)

  return '━'.repeat(filled) + '─'.repeat(cells - filled)
}

// Anthropic ids (`claude-opus-5-5`, `-20261101`), Vertex (`@20261101`) and
// Bedrock (`us.anthropic.…-v1:0`).
const MODEL =
  /^(?:(?:[a-z]+\.)?anthropic\.)?claude-([a-z]+)-(\d+)(?:-(\d{1,2}))?(?:[-@]\d{8})?(?:-v\d+:\d+)?(?:\[(\w+)\])?$/

export const formatModel = (id: string): string => {
  const match = MODEL.exec(id)

  if (!match) {
    return id
  }

  const [, family = '', major = '', minor, context] = match
  const name = family.charAt(0).toUpperCase() + family.slice(1)
  const version = minor === undefined ? major : `${major}.${minor}`

  return `${name} ${version}${context ? ` ${context.toUpperCase()}` : ''}`
}

export const formatDuration = (ms: number): string => {
  const minutes = Math.floor(Math.max(0, ms) / 60_000)

  if (minutes < 1) {
    return '<1m'
  }

  if (minutes < 60) {
    return `${minutes}m`
  }

  const hours = Math.floor(minutes / 60)

  if (hours < 24) {
    const rest = minutes % 60

    return rest === 0 ? `${hours}h` : `${hours}h${rest}m`
  }

  const days = Math.floor(hours / 24)
  const restHours = hours % 24

  return restHours === 0 ? `${days}d` : `${days}d${restHours}h`
}

const LIMIT_LABELS: Record<string, { short: string; long: string }> = {
  five_hour: { short: '5h', long: '5-hour' },
  seven_day: { short: '7d', long: '7-day' },
  spend_limit: { short: 'spend', long: 'spend' },
}

export const limitLabel = (kind: string, style: 'short' | 'long'): string =>
  LIMIT_LABELS[kind]?.[style] ?? kind

// Time left until a limit resets, or undefined when it reports no usable date.
export const resetIn = (limit: Limit, now: number): string | undefined => {
  if (!limit.resetsAt) {
    return undefined
  }

  const remaining = Date.parse(limit.resetsAt) - now

  return Number.isNaN(remaining) ? undefined : formatDuration(remaining)
}

export const formatCost = (cost: { usd: number; hasUnknownPrice?: true }): string =>
  `~$${cost.usd.toFixed(2)}${cost.hasUnknownPrice ? '*' : ''}`

export const formatTokens = (n: number): string => {
  if (n >= 1_000_000) {
    return `${(n / 1_000_000).toFixed(1).replace(/\.0$/, '')}M`
  }

  if (n >= 1_000) {
    return `${Math.round(n / 1_000)}k`
  }

  return String(n)
}
