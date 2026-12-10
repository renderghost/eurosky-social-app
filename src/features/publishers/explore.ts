import {type CoverSize} from '#/components/news/section'
import {type Publisher} from './registry'

/**
 * How Explore groups publishers into sections. Publishers are the news
 * service's customers, so nothing here ranks one above another by choice:
 * every group comes from a fact about the publishers (where they're from,
 * what kind of outlet they are, what they're covering, how many people follow
 * them), its title states that fact, and every card in a group is the same
 * size. Within a group, the most followed come first.
 *
 * The reader's country and language pick which groups come first. Today they
 * come from the device; once readers choose their countries, languages and
 * topics, those choices take the same place.
 */

export type ExploreGroup =
  | {type: 'mostFollowed'}
  | {type: 'country'; country: string}
  | {type: 'language'; language: string}
  | {type: 'kind'; kind: string}
  | {type: 'theme'; theme: string}

export type ExploreSection = {
  key: string
  group: ExploreGroup
  size: CoverSize
  publishers: Publisher[]
}

/** A group needs at least this many publishers to be a section. */
export const MIN_SECTION_SIZE = 3
/** The most publishers a section holds before “See all”. */
export const MAX_SECTION_SIZE = 12
const MAX_COUNTRY_SECTIONS = 4
const MAX_KIND_SECTIONS = 3
const MAX_THEME_SECTIONS = 2

type Input = {
  publishers: readonly Publisher[]
  /** Followers by DID; unknown until the profiles load. */
  followers: ReadonlyMap<string, number>
  /** The reader's country (ISO 3166-1 alpha-2), if known. */
  country?: string
  /** The reader's language (ISO 639-1). */
  language?: string
  /** Leave out the groups a filter already narrows to. */
  filtered?: {country: boolean; language: boolean}
}

/** Most followed first; unknown counts last, in registry order. */
export function byFollowers(
  publishers: readonly Publisher[],
  followers: ReadonlyMap<string, number>,
): Publisher[] {
  return publishers
    .map((publisher, index) => ({publisher, index}))
    .sort((x, y) => {
      const fx = followers.get(x.publisher.did)
      const fy = followers.get(y.publisher.did)
      if (fx === undefined && fy === undefined) return x.index - y.index
      if (fx === undefined) return 1
      if (fy === undefined) return -1
      return fy - fx || x.index - y.index
    })
    .map(entry => entry.publisher)
}

/** Groups publishers by a key, keeping groups large enough to be a section. */
function groupBy(
  publishers: readonly Publisher[],
  keyOf: (publisher: Publisher) => string[],
) {
  const groups = new Map<string, Publisher[]>()
  for (const publisher of publishers) {
    for (const key of keyOf(publisher)) {
      const group = groups.get(key) ?? []
      group.push(publisher)
      groups.set(key, group)
    }
  }
  return [...groups].filter(([, group]) => group.length >= MIN_SECTION_SIZE)
}

/** Larger groups first; ties by key, so the order is stable. */
const bySize = (x: [string, Publisher[]], y: [string, Publisher[]]) =>
  y[1].length - x[1].length || x[0].localeCompare(y[0])

export function exploreSections({
  publishers,
  followers,
  country,
  language,
  filtered = {country: false, language: false},
}: Input): ExploreSection[] {
  const ranked = byFollowers(publishers, followers)
  const take = (group: Publisher[]) => group.slice(0, MAX_SECTION_SIZE)
  const covers = (group: Publisher[]) => group.length < ranked.length

  const mostFollowed: ExploreSection[] =
    followers.size > 0 && ranked.length > MIN_SECTION_SIZE
      ? [
          {
            key: 'mostFollowed',
            group: {type: 'mostFollowed'},
            size: 'medium',
            publishers: take(ranked),
          },
        ]
      : []

  const countries: ExploreSection[] = filtered.country
    ? []
    : groupBy(ranked, p => (p.country ? [p.country.toLowerCase()] : []))
        .filter(([, group]) => covers(group))
        .sort((x, y) => {
          const home = country?.toLowerCase()
          if (x[0] === home) return -1
          if (y[0] === home) return 1
          return bySize(x, y)
        })
        .slice(0, MAX_COUNTRY_SECTIONS)
        .map(([code, group]) => ({
          key: `country-${code}`,
          group: {type: 'country', country: code},
          size: 'small',
          publishers: take(group),
        }))

  const readerLanguage = language?.toLowerCase()
  const inLanguage =
    filtered.language || !readerLanguage
      ? undefined
      : ranked.filter(p => p.language?.toLowerCase() === readerLanguage)
  const languages: ExploreSection[] =
    inLanguage && inLanguage.length >= MIN_SECTION_SIZE && covers(inLanguage)
      ? [
          {
            key: `language-${readerLanguage}`,
            group: {type: 'language', language: readerLanguage!},
            size: 'small',
            publishers: take(inLanguage),
          },
        ]
      : []

  const kinds: ExploreSection[] = groupBy(ranked, p =>
    p.kind ? [p.kind.toLowerCase()] : [],
  )
    .filter(([, group]) => covers(group))
    .sort(bySize)
    .slice(0, MAX_KIND_SECTIONS)
    .map(([kind, group]) => ({
      key: `kind-${kind}`,
      group: {type: 'kind', kind: group[0].kind!},
      size: 'small',
      publishers: take(group),
    }))

  const themes: ExploreSection[] = groupBy(ranked, p =>
    Object.entries(p.themes ?? {})
      .filter(([, stories]) => stories > 0)
      .map(([theme]) => theme),
  )
    .filter(([, group]) => covers(group))
    .sort(bySize)
    .slice(0, MAX_THEME_SECTIONS)
    .map(([theme, group]) => ({
      key: `theme-${theme}`,
      group: {type: 'theme', theme},
      size: 'medium',
      publishers: take(group),
    }))

  /*
   * Medium sections and pairs of small ones take turns, so the page has a
   * rhythm: the reader's own country and language come early.
   */
  const [homeCountry, ...otherCountries] = countries
  const [firstTheme, ...otherThemes] = themes
  return [
    ...mostFollowed,
    ...(homeCountry ? [homeCountry] : []),
    ...languages,
    ...(firstTheme ? [firstTheme] : []),
    ...kinds,
    ...otherThemes,
    ...otherCountries,
  ]
}

/** Whether a publisher matches what the reader typed: its name or domain. */
export function matchesSearch(publisher: Publisher, query: string) {
  const q = query.trim().toLocaleLowerCase()
  if (!q) return true
  return (
    publisher.name.toLocaleLowerCase().includes(q) ||
    publisher.domain.toLocaleLowerCase().includes(q)
  )
}
