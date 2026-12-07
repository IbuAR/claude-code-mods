import type { SessionMeasureInput, TurnStepResult } from 'claude-code'
import { expect, test } from 'claude-code/testing'

const STATUS_LINE = {
  plugin: 'usage-meter',
  component: 'StatusLine',
  surface: 'terminal',
  props: { text: null, isManaged: false, isWorking: false, maxRows: 2, columns: 120 },
} as const

const ENGINE_STEP: TurnStepResult = {
  turnId: 't1',
  index: 0,
  answer: '',
  toolUses: [],
  stopReason: 'end_turn',
  usage: null,
}

const measure = (): SessionMeasureInput => ({
  context: { percent: 58, tokens: 116_000, window: 200_000 },
  rateLimits: [{ kind: 'five_hour', percentUsed: 23, resetsAt: '2099-01-01T00:00:00Z' }],
  cost: { usd: 1.42 },
  changed: ['context', 'rateLimits', 'cost'],
})

test('the status line shows the model and usage once a measure has arrived', async ($, on) => {
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('session.model', () => ({ value: 'claude-opus-5-5' }))
  on('session.measure', (_, e) => ({ changed: e.changed }))
  on('ui.render', { component: 'StatusLine' }, ($, e) => {
    const { Text } = $.ui.resolve(e)

    return <Text dimColor>{e.props.text ?? ''}</Text>
  })

  await $.session.start({ cwd: '/', surface: 'terminal', isInteractive: true })
  await $.session.measure(measure())

  const ui = await $.ui.mount(STATUS_LINE)

  expect((await ui.find({ type: 'Text', text: /Opus 5\.5/ }))?.text).toContain('ctx ━━━━━━──── 58%')
  await ui.unmount()
})

test('before any data the engine draws its own line, untouched', async ($, on) => {
  on('ui.render', { component: 'StatusLine' }, ($, e) => {
    const { Text } = $.ui.resolve(e)

    return <Text>engine line</Text>
  })

  const ui = await $.ui.mount(STATUS_LINE)

  expect((await ui.find({ type: 'Text', text: /engine line/ }))?.text).toBe('engine line')
  expect(await ui.find({ type: 'Text', text: /ctx/ })).toBeUndefined()
  await ui.unmount()
})

test('the user statusLine text stays, with the meter under it', async ($, on) => {
  on('session.model', () => ({ value: 'claude-opus-5-5' }))
  on('session.measure', (_, e) => ({ changed: e.changed }))
  on('ui.render', { component: 'StatusLine' }, ($, e) => {
    const { Text } = $.ui.resolve(e)

    return <Text dimColor>{e.props.text ?? ''}</Text>
  })

  await $.session.measure(measure())

  const ui = await $.ui.mount({
    ...STATUS_LINE,
    props: { ...STATUS_LINE.props, text: '~/proj · main' },
  })

  expect(await ui.find({ type: 'Text', text: /~\/proj · main/ })).toBeDefined()
  expect(await ui.find({ type: 'Text', text: /Opus 5\.5/ })).toBeDefined()
  await ui.unmount()
})

test('a narrow terminal gets the minimal row', async ($, on) => {
  on('session.model', () => ({ value: 'claude-opus-5-5' }))
  on('session.measure', (_, e) => ({ changed: e.changed }))
  on('ui.render', { component: 'StatusLine' }, ($, e) => {
    const { Text } = $.ui.resolve(e)

    return <Text dimColor>{e.props.text ?? ''}</Text>
  })

  await $.session.measure(measure())

  const ui = await $.ui.mount({
    ...STATUS_LINE,
    props: { ...STATUS_LINE.props, columns: 30 },
  })

  expect((await ui.find({ type: 'Text', text: /Opus 5\.5/ }))?.text).toBe('Opus 5.5 │ 58% │ 5h 23%')
  await ui.unmount()
})

test('crossing 90% raises one toast, and staying above raises no more', async ($, on) => {
  const toasts: string[] = []

  on('session.model', () => ({ value: 'claude-opus-5-5' }))
  on('session.measure', (_, e) => ({ changed: e.changed }))
  on('ui.toast', (_, e) => {
    toasts.push(e.text)

    return { value: undefined }
  })

  const high: SessionMeasureInput = {
    ...measure(),
    changed: ['rateLimits'],
    rateLimits: [{ kind: 'five_hour', percentUsed: 94, resetsAt: '2099-01-01T00:00:00Z' }],
  }

  await $.session.measure(high)
  await $.session.measure(high)

  expect(toasts).toHaveLength(1)
  expect(toasts[0]).toContain('5h limit at 94%')
})

test('the effort of the main loop shows beside the model', async ($, on) => {
  on('session.model', () => ({ value: 'claude-opus-5-5' }))
  on('session.measure', (_, e) => ({ changed: e.changed }))
  on('turn.step', async function* () {
    return ENGINE_STEP
  })
  on('ui.render', { component: 'StatusLine' }, ($, e) => {
    const { Text } = $.ui.resolve(e)

    return <Text dimColor>{e.props.text ?? ''}</Text>
  })

  const stream = $.turn.step({
    turnId: 't1',
    index: 0,
    model: 'claude-opus-5-5',
    effort: 'high',
    messageCount: 1,
  })
  for await (const chunk of stream) {
    void chunk
  }
  await $.session.measure(measure())

  const ui = await $.ui.mount(STATUS_LINE)

  expect((await ui.find({ type: 'Text', text: /Opus 5\.5/ }))?.text).toContain('Opus 5.5 · high')
  await ui.unmount()
})

test('a subagent step does not change the effort shown', async ($, on) => {
  on('session.model', () => ({ value: 'claude-opus-5-5' }))
  on('session.measure', (_, e) => ({ changed: e.changed }))
  on('turn.step', async function* () {
    return ENGINE_STEP
  })
  on('ui.render', { component: 'StatusLine' }, ($, e) => {
    const { Text } = $.ui.resolve(e)

    return <Text dimColor>{e.props.text ?? ''}</Text>
  })

  const stream = $.turn.step({
    turnId: 't1',
    index: 0,
    model: 'claude-haiku-5-5',
    effort: 'max',
    messageCount: 1,
    agentId: 'sub-1',
  })
  for await (const chunk of stream) {
    void chunk
  }
  await $.session.measure(measure())

  const ui = await $.ui.mount(STATUS_LINE)
  const text = (await ui.find({ type: 'Text', text: /Opus 5\.5/ }))?.text

  expect(text).toContain('Opus 5.5')
  expect(text).not.toContain('max')
  await ui.unmount()
})

test('switching to a model without effort clears the effort shown', async ($, on) => {
  on('session.model', () => ({ value: 'claude-haiku-5-5' }))
  on('session.measure', (_, e) => ({ changed: e.changed }))
  on('turn.step', async function* () {
    return ENGINE_STEP
  })
  on('ui.render', { component: 'StatusLine' }, ($, e) => {
    const { Text } = $.ui.resolve(e)

    return <Text dimColor>{e.props.text ?? ''}</Text>
  })

  for (const effort of ['high', undefined] as const) {
    const stream = $.turn.step({
      turnId: 't1',
      index: 0,
      model: 'claude-haiku-5-5',
      effort,
      messageCount: 1,
    })
    for await (const chunk of stream) {
      void chunk
    }
  }
  await $.session.measure(measure())

  const ui = await $.ui.mount(STATUS_LINE)
  const text = (await ui.find({ type: 'Text', text: /Haiku 5\.5/ }))?.text

  expect(text).toContain('Haiku 5.5')
  expect(text).not.toContain('high')
  await ui.unmount()
})

const PANE = {
  plugin: 'usage-meter',
  component: 'Pane',
  requestId: 'usage-meter',
  surface: 'terminal',
  props: {
    title: 'Usage',
    isFocused: false,
    bodyColumns: 50,
    placement: 'dock',
    scroll: { offset: 0, bodyRows: 30 },
    view: {},
  },
} as const

test('session start registers the /meter command', async ($, on) => {
  const registered: string[] = []

  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('session.model', () => ({ value: 'claude-opus-5-5' }))
  on('command.register', (_, e) => {
    registered.push(e.name)

    return { value: { command: e.name } }
  })

  await $.session.start({ cwd: '/', surface: 'terminal', isInteractive: true })

  expect(registered).toEqual(['meter'])
})

test('running /meter opens the detail pane', async ($, on) => {
  const opened: string[] = []

  on('ui.open', (_, e) => {
    opened.push(e.id)

    return { value: { isPlaced: true } }
  })

  const result = await $.command.run({
    command: 'meter',
    args: '',
    origin: { kind: 'composer' },
    presentation: { isFullscreen: false, columns: 120 },
  })

  expect(opened).toEqual(['usage-meter'])
  expect(result.text).toContain('Usage pane')
})

test('the pane shows each section once data has arrived', async ($, on) => {
  on('session.model', () => ({ value: 'claude-opus-5-5' }))
  on('session.measure', (_, e) => ({ changed: e.changed }))

  await $.session.measure(measure())

  const ui = await $.ui.mount(PANE)

  expect(await ui.find({ type: 'Text', text: /Context window/ })).toBeDefined()
  expect(await ui.find({ type: 'Text', text: /Plan limits/ })).toBeDefined()
  expect(await ui.find({ type: 'Text', text: /5-hour/ })).toBeDefined()
  expect(await ui.find({ type: 'Text', text: /cost \(list\)/ })).toBeDefined()
  await ui.unmount()
})

test('on an API key the pane shows the cost estimate and no limits', async ($, on) => {
  on('session.model', () => ({ value: 'claude-opus-5-5' }))
  on('session.measure', (_, e) => ({ changed: e.changed }))

  await $.session.measure({ ...measure(), rateLimits: [] })

  const ui = await $.ui.mount(PANE)

  expect(await ui.find({ type: 'Text', text: /cost \(est\.\)/ })).toBeDefined()
  expect(await ui.find({ type: 'Text', text: /Plan limits/ })).toBeUndefined()
  await ui.unmount()
})

test('before any data the pane says it is waiting', async ($, on) => {
  const ui = await $.ui.mount(PANE)

  expect(
    (await ui.find({ type: 'Text', text: /first response/ }))?.text,
  ).toBe('Waiting for the first response.')
  await ui.unmount()
})

test('showCost off hides the cost in the status line', { options: { showCost: false } }, async ($, on) => {
  on('session.model', () => ({ value: 'claude-opus-5-5' }))
  on('session.measure', (_, e) => ({ changed: e.changed }))
  on('ui.render', { component: 'StatusLine' }, ($, e) => {
    const { Text } = $.ui.resolve(e)

    return <Text dimColor>{e.props.text ?? ''}</Text>
  })

  await $.session.measure({ ...measure(), rateLimits: [] })

  const ui = await $.ui.mount(STATUS_LINE)
  const text = (await ui.find({ type: 'Text', text: /Opus 5\.5/ }))?.text

  expect(text).toContain('Opus 5.5')
  expect(text).not.toContain('$')
  await ui.unmount()
})

test('showCost off hides the session section in the pane', { options: { showCost: false } }, async ($, on) => {
  on('session.model', () => ({ value: 'claude-opus-5-5' }))
  on('session.measure', (_, e) => ({ changed: e.changed }))

  await $.session.measure({ ...measure(), rateLimits: [] })

  const ui = await $.ui.mount(PANE)

  expect(await ui.find({ type: 'Text', text: /Context window/ })).toBeDefined()
  expect(await ui.find({ type: 'Text', text: /cost/ })).toBeUndefined()
  await ui.unmount()
})
