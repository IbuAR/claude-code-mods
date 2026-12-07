import { atom, read, update } from 'claude-code'
import type { Register } from 'claude-code'

import { detect } from './alerts'
import type { Usage, Who } from './format'
import { buildPane, LABEL_WIDTH } from './pane'
import { buildRow, type Segment } from './row'
import { inkProps } from './tokens'

const usage = atom({ plugin: 'usage-meter', key: 'usage' } as const, null)
const who = atom({ plugin: 'usage-meter', key: 'who' } as const, { model: '' })
const alerted = atom({ plugin: 'usage-meter', key: 'alerted' } as const, [])

const NO_CONTEXT = { window: 0 }
const PANE = 'usage-meter'

export const register: Register = (on, options) => {
  const showCost = options.showCost !== false

  on('session.start', async ($, e, next) => {
    const model = await $.session.model()
    await update($, who, (w: Who) => ({ ...w, model }))
    await $.command.register({
      name: 'meter',
      description: 'Show model, context, plan limits and cost in a pane',
    })

    return next(e)
  })

  on('command.run', { command: 'meter' }, async $ => {
    await $.ui.open({ id: PANE, title: 'Usage' })

    return { text: 'Usage pane opened.' }
  })

  on('turn.step', async function* ($, e, next) {
    if (e.agentId === undefined) {
      const effort = typeof e.effort === 'string' ? e.effort : undefined
      await update($, who, (w: Who) => (w.effort === effort ? w : { ...w, effort }))
    }

    return yield* next(e)
  })

  on('session.measure', async ($, e, next) => {
    const measured: Usage = {
      context: e.context,
      rateLimits: e.rateLimits,
      cost: e.cost,
    }
    await update($, usage, () => measured)

    const model = await $.session.model()
    await update($, who, (w: Who) => (w.model === model ? w : { ...w, model }))

    const current = await read($, who)
    const result = detect(
      { ...current, ...measured },
      await read($, alerted),
      Date.now(),
    )

    for (const alert of result.alerts) {
      $.ui.toast(alert.text)
    }

    await update($, alerted, () => result.alerted)

    return next(e)
  })

  on('ui.render', { component: 'StatusLine' }, async ($, e, next) => {
    const current = await read($, who)
    const measured = await read($, usage)

    if ((!current.model && !measured) || e.props.maxRows < 1) {
      return next(e)
    }

    const engine = await next(e)
    const row = buildRow(
      {
        ...current,
        context: measured?.context ?? NO_CONTEXT,
        rateLimits: measured?.rateLimits ?? [],
        cost: measured?.cost,
      },
      e.props.columns,
      Date.now(),
      showCost,
    )
    const { Box, Text } = $.ui.resolve(e)

    return (
      <Box flexDirection="column">
        {engine}
        <Text>
          {row.segments.map((s: Segment, i: number) => (
            <Text key={String(i)} {...inkProps(s.token)} bold={s.bold}>
              {s.text}
            </Text>
          ))}
        </Text>
      </Box>
    )
  })

  on('ui.render', { component: 'Pane', requestId: PANE }, async ($, e) => {
    const { Box, Text } = $.ui.resolve(e)
    const measured = await read($, usage)

    if (!measured) {
      return <Text {...inkProps('text-dim')}>Waiting for the first response.</Text>
    }

    const current = await read($, who)
    const sections = buildPane({ ...current, ...measured }, Date.now(), showCost)

    return (
      <Box flexDirection="column">
        {sections.map(section => (
          <Box
            key={section.title}
            flexDirection="column"
            borderStyle="round"
            borderColor={inkProps('border').color}
            paddingX={1}
          >
            <Text {...inkProps('claude')} bold>
              {section.title}
            </Text>
            {section.rows.map((row, i) => (
              <Text key={`${i}:${row.label}`}>
                <Text {...inkProps('text-dim')}>{row.label.padEnd(LABEL_WIDTH)}</Text>
                {row.value.map((s: Segment, j: number) => (
                  <Text key={String(j)} {...inkProps(s.token)} bold={s.bold}>
                    {s.text}
                  </Text>
                ))}
              </Text>
            ))}
          </Box>
        ))}
      </Box>
    )
  })
}
