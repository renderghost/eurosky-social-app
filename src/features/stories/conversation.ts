import {type DutchEvent} from '#/features/news/dutch/types'
import {type app} from '#/lexicons'
import {parseEmbed} from '#/types/bsky/post'
import {sortEventsNewestFirst} from './events'

/**
 * The posts a conversation shows: those the service matched by a link to one
 * of the articles, newest event first and the service's order within an
 * event, each once. Keyword matches are left out: they can be noisy.
 */
export function linkedPostUris(
  events: readonly Pick<DutchEvent, 'day' | 'posts'>[],
): string[] {
  const seen = new Set<string>()
  const uris: string[] = []
  for (const event of sortEventsNewestFirst(events)) {
    for (const post of event.posts ?? []) {
      if (post.how !== 'link' || seen.has(post.uri)) continue
      seen.add(post.uri)
      uris.push(post.uri)
    }
  }
  return uris
}

/**
 * The looked-up posts in the order asked for. Posts the lookup did not
 * return, deleted or unavailable, are dropped.
 */
export function inRequestedOrder<T extends {uri: string}>(
  uris: readonly string[],
  posts: readonly T[],
): T[] {
  const byUri = new Map(posts.map(post => [post.uri, post]))
  return uris.flatMap(uri => {
    const post = byUri.get(uri)
    return post ? [post] : []
  })
}

/** Whether a post carries a video, on its own or beside a quoted post. */
export function hasVideo(post: Pick<app.bsky.feed.defs.PostView, 'embed'>) {
  const embed = parseEmbed(post.embed)
  return (
    embed.type === 'video' ||
    (embed.type === 'post_with_media' && embed.media.type === 'video')
  )
}

/** Up to `size` at a time: how many URIs one `getPosts` call takes. */
export function chunk<T>(items: readonly T[], size: number): T[][] {
  const chunks: T[][] = []
  for (let i = 0; i < items.length; i += size) {
    chunks.push(items.slice(i, i + size))
  }
  return chunks
}

/** The conversation's tiers, in the order the page shows them. */
export type ConversationTiers<T> = {
  /** By people the reader follows. */
  following: T[]
  /** By everyone else on Bluesky. */
  atmosphere: T[]
  /** By the outlets covering the story. */
  publishers: T[]
}

/**
 * Splits looked-up posts into the conversation's tiers, keeping their order
 * within each. Someone the reader follows counts as following even when they
 * are also a publisher: the reader's own network comes first.
 */
export function tierPosts<
  T extends {author: {did: string; viewer?: {following?: string}}},
>(
  posts: readonly T[],
  publisherDids: ReadonlySet<string>,
): ConversationTiers<T> {
  const tiers: ConversationTiers<T> = {
    following: [],
    atmosphere: [],
    publishers: [],
  }
  for (const post of posts) {
    if (post.author.viewer?.following) tiers.following.push(post)
    else if (publisherDids.has(post.author.did)) tiers.publishers.push(post)
    else tiers.atmosphere.push(post)
  }
  return tiers
}

/** The Bluesky accounts of the outlets whose articles are given. */
export function publisherDids(
  articles: readonly {outlet?: {did?: string | null} | null}[],
): Set<string> {
  return new Set(
    articles
      .map(article => article.outlet?.did)
      .filter((did): did is string => !!did),
  )
}
