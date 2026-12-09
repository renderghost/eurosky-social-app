import {
  type DutchArticle,
  type DutchEvent,
  type DutchThread,
} from '#/features/news/dutch/types'
import {pickReaderArticle} from './language'

/** Days the timeline shows at most, the latest ones. */
export const TIMELINE_MAX_DAYS = 60
/** Articles an event shows before "Show more". */
export const EVENT_ARTICLES_SHOWN = 10
/** Related stories shown at most. */
export const RELATED_STORIES_SHOWN = 6

/** The story page's top-line: what happened, and who is covering it. */
export type StoryTopLine = {
  headline: string
  imageUrl: string | null
  summary: string | null
  theme: string | null
  firstSeen: string | null
  lastSeen: string | null
  outlets: number
  articles: number
  countries: number
  languages: number
}

export function toStoryTopLine(
  story: DutchThread,
  contentLanguages: readonly string[],
): StoryTopLine {
  const picked = pickReaderArticle(story, contentLanguages)
  return {
    headline: picked?.article.title || story.headline || '',
    imageUrl: picked?.imageUrl ?? null,
    summary: picked?.article.summary || story.lead?.summary || null,
    theme: story.theme,
    firstSeen: story.firstSeen,
    lastSeen: story.lastSeen,
    outlets: story.counts.outlets,
    articles: story.counts.articles,
    countries: story.countries.length,
    languages: story.languages.length,
  }
}

/** One day of the timeline. `articles` is 0 on a day with no event. */
export type TimelineDay = {day: string; articles: number; burst: number}

function addDays(day: string, days: number) {
  const date = new Date(`${day}T00:00:00Z`)
  date.setUTCDate(date.getUTCDate() + days)
  return date.toISOString().slice(0, 10)
}

/**
 * The story's events day by day, oldest first, with quiet days in between
 * filled in so gaps read as gaps. A day sums its events' sizes and keeps the
 * biggest burst. Only the latest `maxDays` days.
 */
export function storyTimeline(
  events: readonly Pick<DutchEvent, 'day' | 'size' | 'burst' | 'articles'>[],
  maxDays = TIMELINE_MAX_DAYS,
): TimelineDay[] {
  const byDay = new Map<string, TimelineDay>()
  for (const event of events) {
    if (!event.day) continue
    const articles = event.size ?? event.articles.length + 1
    const entry = byDay.get(event.day) ?? {
      day: event.day,
      articles: 0,
      burst: 0,
    }
    entry.articles += articles
    entry.burst = Math.max(entry.burst, event.burst ?? 0)
    byDay.set(event.day, entry)
  }
  const days = [...byDay.keys()].sort()
  if (days.length === 0) return []
  const last = days[days.length - 1]
  let day = days[0]
  const earliest = addDays(last, -(maxDays - 1))
  if (day < earliest) day = earliest
  const timeline: TimelineDay[] = []
  while (day <= last) {
    timeline.push(byDay.get(day) ?? {day, articles: 0, burst: 0})
    day = addDays(day, 1)
  }
  return timeline
}

/** An event's articles, lead first, once each. */
export function eventArticles(
  event: Pick<DutchEvent, 'lead' | 'articles'>,
): DutchArticle[] {
  const seen = new Set<string>()
  const articles: DutchArticle[] = []
  for (const article of [event.lead, ...event.articles]) {
    if (!article || seen.has(article.uri)) continue
    seen.add(article.uri)
    articles.push(article)
  }
  return articles
}

/** Other current stories on the same top topic, without this one. */
export function relatedStories(
  stories: readonly DutchThread[],
  key: string,
): DutchThread[] {
  return stories
    .filter(story => story.key !== key)
    .slice(0, RELATED_STORIES_SHOWN)
}
