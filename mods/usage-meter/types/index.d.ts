// Self-contained on purpose: the contract may not import. Keep in step with
// `Usage` and `Who` in hooks/format.ts.
declare module 'claude-code' {
  interface PluginState {
    'usage-meter': {
      usage: {
        context: { percent?: number; tokens?: number; window: number }
        rateLimits: { kind: string; percentUsed: number; resetsAt?: string }[]
        cost?: { usd: number; hasUnknownPrice?: true }
      } | null
      who: { model: string; effort?: string }
      alerted: string[]
    }
  }
}
