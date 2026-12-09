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
