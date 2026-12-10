import {type CoverSize} from './section/plan'

/** What a publication card shows. Unknown facts are left out. */
export type PublicationCardData = {
  key: string
  href: string
  name: string
  avatar?: string
  banner?: string
  /** ISO 3166-1 alpha-2, any case. */
  country?: string
  /** ISO 639-1. */
  language?: string
  followers?: number
}

export type PublicationFact = 'country' | 'language' | 'followers'

/** The facts each size has room for, in the order they are shown. */
const FACTS: Record<CoverSize, readonly PublicationFact[]> = {
  large: ['country', 'language', 'followers'],
  medium: ['country', 'followers'],
  small: [],
}

/** The facts a card of `size` shows for `data`: its size's, where known. */
export function publicationFacts(
  size: CoverSize,
  data: Pick<PublicationCardData, 'country' | 'language' | 'followers'>,
): PublicationFact[] {
  return FACTS[size].filter(fact =>
    fact === 'followers' ? data.followers != null : !!data[fact],
  )
}

/** A country's flag, from its two-letter code. */
export function countryFlag(code: string) {
  return [...code.toUpperCase()]
    .map(letter => String.fromCodePoint(0x1f1a5 + letter.charCodeAt(0)))
    .join('')
}
