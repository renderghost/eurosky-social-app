import {type DutchThread} from '#/features/news/dutch/types'
import {EU, isEuCountry} from '#/features/newsPreferences/places'
import {importanceScore} from '#/features/stories/score'

const HOUR_MS = 60 * 60 * 1000

/** Stories each section takes, about 40 in an edition with the media. */
export const TODAY_SECTION_SIZES = {
  top: 7,
  place: 6,
  topic: 5,
  followed: 3,
  discussed: 6,
  sport: 4,
  different: 1,
} as const

/** Topic sections an edition shows until the reader chooses their own. */
export const TODAY_TOPIC_COUNT = 3

/** How much more a story led by a publication the reader follows counts. */
export const FOLLOW_BOOST = 1.5

/** How much more a story from the reader's place counts in Top stories. */
export const LOCAL_BOOST = 1.5

/** A lead this new, and this widely covered, is breaking news. */
export const BREAKING_MAX_AGE_HOURS = 3
export const BREAKING_MIN_OUTLETS = 8

export type TodaySectionId =
  | {kind: 'top'}
  | {kind: 'place'; country: string}
  | {kind: 'topic'; slug: string}
  | {kind: 'followed'}
  | {kind: 'discussed'}
  | {kind: 'sport'}
  | {kind: 'different'; slug: string | null}

export type TodaySection = {
  id: TodaySectionId
  stories: DutchThread[]
}

export type TodayEditionPlan = {
  /** Pinned above everything when something big just broke. */
  breaking: DutchThread | null
  /** In page order; a section with no stories is left out. */
  sections: TodaySection[]
}

/** True for a story with an outlet from the reader's country. */
export function isLocal(
  story: Pick<DutchThread, 'countries'>,
  country: string,
) {
  const want = country.toLowerCase()
  if (want === EU) {
    return story.countries.some(c => isEuCountry(c.toLowerCase()))
  }
  return story.countries.some(c => c.toLowerCase() === want)
}

/**
 * Stories by importance, those from the reader's place, and those a
 * publication they follow covered (`boosted`), counting a little more, so
 * they rise without pushing out the day's biggest story.
 */
export function rankWithLocalBoost(
  stories: readonly DutchThread[],
  country: string,
  now: number,
): DutchThread[] {
  return stories
    .map((story, index) => ({
      story,
      index,
      score:
        importanceScore(story, now) *
        (isLocal(story, country) ? LOCAL_BOOST : 1) *
        (story.boosted ? FOLLOW_BOOST : 1),
    }))
    .sort((x, y) => y.score - x.score || x.index - y.index)
    .map(entry => entry.story)
}

/** The lead counts as breaking when it is new and already widely covered. */
export function isBreaking(story: DutchThread, now: number) {
  if (!story.firstSeen) return false
  const first = Date.parse(story.firstSeen)
  if (Number.isNaN(first)) return false
  return (
    now - first <= BREAKING_MAX_AGE_HOURS * HOUR_MS &&
    story.counts.outlets >= BREAKING_MIN_OUTLETS
  )
}

/**
 * One edition of Today, top to bottom: an optional breaking story, Top
 * stories, Your place, the topic sections, updates to stories you follow,
 * Most discussed, Sport, then one story from somewhere different. A story
 * appears once, in the first section that wants it. The page puts Watch and
 * listen, the weather and the end around these.
 */
export function planTodayEdition({
  top,
  place,
  country,
  places = [],
  topics,
  topicCount = TODAY_TOPIC_COUNT,
  followed = [],
  discussed,
  sport,
  different,
  now = Date.now(),
}: {
  top: readonly DutchThread[]
  place: readonly DutchThread[]
  /** ISO 3166-1 alpha-2. */
  country: string
  /** Other places the reader follows, each a section after Your place. */
  places?: readonly {country: string; stories: readonly DutchThread[]}[]
  topics: readonly {slug: string; stories: readonly DutchThread[]}[]
  /** Topic sections to show: all the reader's own, or a few busy ones. */
  topicCount?: number
  followed?: readonly DutchThread[]
  discussed: readonly DutchThread[]
  sport: readonly DutchThread[]
  /** Themes outside the reader's topics, the most unusual first. */
  different: readonly {slug: string; stories: readonly DutchThread[]}[]
  now?: number
}): TodayEditionPlan {
  const shown = new Set<string>()
  const take = (stories: readonly DutchThread[], size: number) => {
    const taken: DutchThread[] = []
    for (const story of stories) {
      if (taken.length === size) break
      if (shown.has(story.key)) continue
      shown.add(story.key)
      taken.push(story)
    }
    return taken
  }

  const ranked = rankWithLocalBoost(top, country, now)
  const breaking = ranked[0] && isBreaking(ranked[0], now) ? ranked[0] : null
  if (breaking) shown.add(breaking.key)

  const sections: TodaySection[] = []
  const push = (id: TodaySectionId, stories: DutchThread[]) => {
    if (stories.length > 0) sections.push({id, stories})
  }

  push({kind: 'top'}, take(ranked, TODAY_SECTION_SIZES.top))
  push(
    {kind: 'place', country},
    take(
      rankWithLocalBoost(place, country, now).filter(s => isLocal(s, country)),
      TODAY_SECTION_SIZES.place,
    ),
  )
  for (const other of places) {
    push(
      {kind: 'place', country: other.country},
      take(
        rankWithLocalBoost(other.stories, other.country, now).filter(s =>
          isLocal(s, other.country),
        ),
        TODAY_SECTION_SIZES.place,
      ),
    )
  }
  for (const topic of topics.slice(0, topicCount)) {
    push(
      {kind: 'topic', slug: topic.slug},
      take(
        rankWithLocalBoost(topic.stories, country, now),
        TODAY_SECTION_SIZES.topic,
      ),
    )
  }
  push({kind: 'followed'}, take(followed, TODAY_SECTION_SIZES.followed))
  push({kind: 'discussed'}, take(discussed, TODAY_SECTION_SIZES.discussed))
  push(
    {kind: 'sport'},
    take(rankWithLocalBoost(sport, country, now), TODAY_SECTION_SIZES.sport),
  )
  for (const theme of different) {
    const picked = take(theme.stories, TODAY_SECTION_SIZES.different)
    if (picked.length > 0) {
      push({kind: 'different', slug: theme.slug}, picked)
      break
    }
  }
  return {breaking, sections}
}
