import { expect, mock, test } from 'claude-code/testing'

import { stringsFor } from './i18n'

const BAND = {
  plugin: 'cache-pill',
  component: 'AbovePrompt',
  surface: 'desktop',
  props: {
    hasSurvey: false,
    isCollapsed: false,
    isWorking: false,
    maxRows: 10,
    bodyColumns: 100,
    scroll: { offset: 0, bodyRows: 10 },
    view: {},
  },
} as const

const MIN = 60_000

// Stands for the engine: a clock, the settings, and a model that takes `replyMs` to answer.
const engine = (on: any, language?: string, replyMs = 0, usage = { read: 27_000, written: 70_000, fresh: 2_000 }) => {
  const clock = mock.clock(on, { now: 1_000_000 })
  const settings = { language }
  const session = { id: 'first' }
  on('settings.read', () => ({ value: settings }))
  on('session.start', (_: any, e: any) => ({ cwd: e.cwd }))
  on('session.id', () => ({ value: session.id }))
  on('turn.step', async function* (_: any, e: any) {
    await clock.advance(replyMs)
    return {
      turnId: e.turnId, index: e.index, answer: 'ok', toolUses: [], stopReason: 'end_turn',
      usage: {
        model: e.model, output_tokens: 1, input_tokens: usage.fresh,
        cache_read_input_tokens: usage.read, cache_creation_input_tokens: usage.written,
      },
    }
  })
  return { clock, settings, session }
}

const start = ($: any) => $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })

const step = async ($: any, agentId?: string) => {
  const stream = $.turn.step({ turnId: 't', index: 0, model: 'm', messageCount: 1, ...(agentId ? { agentId } : {}) })
  for await (const _ of stream) { /* drain */ }
}

const shown = async ($: any, props = {}) => {
  const ui = await $.ui.mount({ ...BAND, props: { ...BAND.props, ...props } })
  const text = (await ui.findAll({ type: 'Text' })).map((t: any) => t.text).join(' | ')
  await ui.unmount()
  return text
}

test('language names, codes and locales resolve', () => {
  const ru = stringsFor('ru', 'en-US')
  for (const name of ['russian', 'Russian', ' Русский ', 'ru-RU', 'ru_RU']) expect(stringsFor(name, 'en-US')).toBe(ru)
  expect(stringsFor(undefined, 'ru-RU')).toBe(ru)
  expect(stringsFor('', 'ru-RU')).toBe(ru)
  expect(stringsFor('Spanish (Mexico)', 'en-US').cache).toBe('Caché')
  expect(stringsFor('Français', 'en-US').warm).toBe('chaud')
  // A language the person chose but nobody translated is English, not the system's.
  for (const name of ['klingon', 'constructor', '日本語']) expect(stringsFor(name, 'ru-RU').cache).toBe('Cache')
})

test('the line follows the language setting, and a change of it', async ($, on) => {
  const { settings } = engine(on, 'russian')
  await start($)
  expect(await shown($)).toBe('⚡ Кэш | жду первый ответ…')
  await step($)
  expect(await shown($)).toBe('⚡ Кэш | 27% | · 27k из кэша · 72k новых | 🔥 тёплый | 1:00:00')
  expect(await shown($, { isWorking: true })).toContain('● работаю…')
  settings.language = 'english'
  await step($)
  expect(await shown($)).toContain('27k cached · 72k new')
})

test('the countdown cools, then goes cold', async ($, on) => {
  const { clock } = engine(on, 'en')
  await start($)
  await step($)
  await clock.advance(56 * MIN)
  expect(await shown($)).toContain('⏳ cooling | 04:00')
  await clock.advance(10 * MIN)
  expect(await shown($)).toContain('❄ cold · next message rewrites the cache')
  await step($)
  expect(await shown($)).toContain('🔥 warm')
})

test('the countdown starts when the request is sent', async ($, on) => {
  engine(on, 'en', 2 * MIN)
  await start($)
  await step($)
  expect(await shown($)).toContain('58:00')
})

test('the 5m option', { options: { cache_ttl: '5m' } }, async ($, on) => {
  const { clock } = engine(on, 'en')
  await start($)
  await step($)
  await clock.advance(5 * MIN)
  expect(await shown($)).toContain('❄ cold')
})

test('another conversation starts over, even after the cache went cold', async ($, on) => {
  const { clock, session } = engine(on, 'en')
  await start($)
  await step($)
  await clock.advance(61 * MIN)
  expect(await shown($)).toContain('27%')
  session.id = 'second'
  await clock.advance(1000)
  expect(await shown($)).toContain('waiting for the first reply…')
})

test('a subagent request is not counted', async ($, on) => {
  engine(on, 'en')
  await start($)
  await step($, 'agent')
  expect(await shown($)).toContain('waiting')
})

test('just under a million tokens reads 1M', async ($, on) => {
  engine(on, 'en', 0, { read: 999_700, written: 0, fresh: 0 })
  await start($)
  await step($)
  expect(await shown($)).toContain('1M cached · 0 new')
})
