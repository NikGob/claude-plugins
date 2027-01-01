export type Strings = {
  cache: string
  waiting: string
  working: string
  cold: string
  cooling: string
  warm: string
  usage: (cached: string, fresh: string) => string
  hitAlt: (percent: number) => string
  warmAlt: (time: string) => string
}

const en: Strings = {
  cache: 'Cache',
  waiting: 'waiting for the first reply…',
  working: 'working…',
  cold: 'cold · next message rewrites the cache',
  cooling: 'cooling',
  warm: 'warm',
  usage: (cached, fresh) => `${cached} cached · ${fresh} new`,
  hitAlt: percent => `cache hit ${percent}%`,
  warmAlt: time => `cache warm for ${time}`,
}

// Keyed by ISO 639-1 code. A new language is one entry here and its names in NAMES.
const STRINGS: Record<string, Strings> = {
  en,
  ru: {
    cache: 'Кэш',
    waiting: 'жду первый ответ…',
    working: 'работаю…',
    cold: 'остыл · следующее сообщение перезапишет кэш',
    cooling: 'остывает',
    warm: 'тёплый',
    usage: (cached, fresh) => `${cached} из кэша · ${fresh} новых`,
    hitAlt: percent => `попадание в кэш ${percent}%`,
    warmAlt: time => `кэш остынет через ${time}`,
  },
  uk: {
    cache: 'Кеш',
    waiting: 'чекаю на першу відповідь…',
    working: 'працюю…',
    cold: 'охолов · наступне повідомлення перезапише кеш',
    cooling: 'охолоджується',
    warm: 'теплий',
    usage: (cached, fresh) => `${cached} з кешу · ${fresh} нових`,
    hitAlt: percent => `влучання в кеш ${percent}%`,
    warmAlt: time => `кеш охолоне через ${time}`,
  },
  de: {
    cache: 'Cache',
    waiting: 'warte auf die erste Antwort…',
    working: 'arbeitet…',
    cold: 'kalt · nächste Nachricht schreibt den Cache neu',
    cooling: 'kühlt ab',
    warm: 'warm',
    usage: (cached, fresh) => `${cached} aus dem Cache · ${fresh} neu`,
    hitAlt: percent => `Cache-Treffer ${percent}%`,
    warmAlt: time => `Cache noch ${time} warm`,
  },
  es: {
    cache: 'Caché',
    waiting: 'esperando la primera respuesta…',
    working: 'trabajando…',
    cold: 'fría · el próximo mensaje reescribe la caché',
    cooling: 'enfriándose',
    warm: 'caliente',
    usage: (cached, fresh) => `${cached} en caché · ${fresh} nuevos`,
    hitAlt: percent => `aciertos de caché ${percent}%`,
    warmAlt: time => `caché caliente durante ${time}`,
  },
  fr: {
    cache: 'Cache',
    waiting: 'en attente de la première réponse…',
    working: 'en cours…',
    cold: 'froid · le prochain message réécrit le cache',
    cooling: 'refroidit',
    warm: 'chaud',
    usage: (cached, fresh) => `${cached} en cache · ${fresh} nouveaux`,
    hitAlt: percent => `succès du cache ${percent}%`,
    warmAlt: time => `cache chaud pendant ${time}`,
  },
  pt: {
    cache: 'Cache',
    waiting: 'aguardando a primeira resposta…',
    working: 'trabalhando…',
    cold: 'frio · a próxima mensagem regrava o cache',
    cooling: 'esfriando',
    warm: 'quente',
    usage: (cached, fresh) => `${cached} em cache · ${fresh} novos`,
    hitAlt: percent => `acertos de cache ${percent}%`,
    warmAlt: time => `cache quente por ${time}`,
  },
}

// Claude Code's `language` setting is free text: a code, an English name or a native one.
const NAMES: Record<string, string> = {
  english: 'en',
  russian: 'ru', русский: 'ru',
  ukrainian: 'uk', українська: 'uk',
  german: 'de', deutsch: 'de',
  spanish: 'es', español: 'es',
  french: 'fr', français: 'fr',
  portuguese: 'pt', português: 'pt',
}

/**
 * Picks the strings for Claude Code's `language` setting, or for the system locale when it is unset.
 * A language with no translation gets English.
 */
export const stringsFor = (setting: unknown, systemLocale: string): Strings => {
  const chosen = typeof setting === 'string' ? setting.trim() : ''
  // "pt-BR", "ru_RU" and "Spanish (Mexico)" all come down to their first word.
  const word = (chosen || systemLocale).normalize('NFC').toLowerCase().split(/[^\p{L}]+/u)[0] ?? ''
  const code = Object.hasOwn(NAMES, word) ? NAMES[word]! : word
  return Object.hasOwn(STRINGS, code) ? STRINGS[code]! : en
}
