import {type AtUriString} from '@atproto/syntax'
import {useInfiniteQuery, useQueries, useQuery} from '@tanstack/react-query'

import {STALE} from '#/state/queries'
import {createQueryKey} from '#/state/queries/util'
import {useAppviewClient, useMaybePdsClient} from '#/state/session'
import {
  buildDutchApiUrl,
  DUTCH_WORLD_SCOPE,
  IS_DUTCH_API_CONFIGURED,
} from '#/features/news/dutch/config'
import {fetchDutchApi} from '#/features/news/dutch/queries'
import {
  type DutchArticleLookupResponse,
  type DutchEventResponse,
  type DutchStoryResponse,
  type DutchThreadsResponse,
} from '#/features/news/dutch/types'
import {app} from '#/lexicons'
import {chunk, inRequestedOrder} from './conversation'
import {isNewsNotFoundError, retryNewsRead} from './errors'
import {nextStoriesOffset} from './paging'

/**
 * Stories are the same for every reader: the world scope, stories only (not
 * the recurring weather and football threads), covered by two or more
 * outlets.
 */
const STORY_FILTERS = {
  scope: DUTCH_WORLD_SCOPE,
  kind: 'story',
  minOutlets: 2,
} as const

/** Enough for a group's bands (ten) after stories shown earlier are skipped. */
export const STORIES_PAGE_SIZE = 20

/**
 * The service refits hourly and articles trickle in between fits, so there is
 * nothing to gain from asking more often.
 */
const STORIES_STALE_TIME = STALE.MINUTES.FIVE

/** The orders the Stories tab reads. */
export type StoriesSort = 'burst' | 'discussed'

export type StoriesQueryParams = {
  sort: StoriesSort
  /** A theme slug: the stories of one section. */
  theme?: string
  /** A topic slug: the stories carrying it. */
  topic?: string
  /** Only stories with an event in the last N days. */
  days?: number
  limit?: number
}

export const storiesQueryKeyRoot = 'stories'
export const createStoriesQueryKey = (args: StoriesQueryParams) =>
  createQueryKey(storiesQueryKeyRoot, args)

/**
 * A list of stories from `/api/threads`, paged by offset. `lang` is never
 * sent: it drops the stories with no article in those languages, and the app
 * picks the reader's-language article itself (`pickReaderArticle`).
 */
export function useStoriesQuery({
  sort,
  theme,
  topic,
  days,
  limit = STORIES_PAGE_SIZE,
  enabled = true,
}: StoriesQueryParams & {enabled?: boolean}) {
  const pdsClient = useMaybePdsClient()
  const params = {sort, theme, topic, days, limit}
  return useInfiniteQuery({
    queryKey: createStoriesQueryKey(params),
    staleTime: STORIES_STALE_TIME,
    retry: retryNewsRead,
    enabled: enabled && IS_DUTCH_API_CONFIGURED && !!pdsClient,
    initialPageParam: 0,
    async queryFn({pageParam}) {
      return fetchDutchApi<DutchThreadsResponse>(
        pdsClient!,
        buildDutchApiUrl('/api/threads', {
          ...STORY_FILTERS,
          ...params,
          offset: pageParam,
        }),
      )
    },
    getNextPageParam: nextStoriesOffset,
  })
}

export const storiesFirstPageQueryKeyRoot = 'storiesFirstPage'
export const createStoriesFirstPageQueryKey = (args: StoriesQueryParams) =>
  createQueryKey(storiesFirstPageQueryKeyRoot, args)

/**
 * The first page of several story lists at once, in the order asked: the
 * Stories tab's groups other than Top stories. Each is undefined until it
 * loads.
 */
export function useStoriesFirstPageQueries({
  lists,
  enabled = true,
}: {
  lists: StoriesQueryParams[]
  enabled?: boolean
}) {
  const pdsClient = useMaybePdsClient()
  return useQueries({
    queries: lists.map(
      ({sort, theme, topic, days, limit = STORIES_PAGE_SIZE}) => {
        const params = {sort, theme, topic, days, limit}
        return {
          queryKey: createStoriesFirstPageQueryKey(params),
          staleTime: STORIES_STALE_TIME,
          retry: retryNewsRead,
          enabled: enabled && IS_DUTCH_API_CONFIGURED && !!pdsClient,
          async queryFn() {
            const data = await fetchDutchApi<DutchThreadsResponse>(
              pdsClient!,
              buildDutchApiUrl('/api/threads', {
                ...STORY_FILTERS,
                ...params,
                offset: 0,
              }),
            )
            return data.threads
          },
        }
      },
    ),
  })
}

export const storyQueryKeyRoot = 'story'
export const createStoryQueryKey = (args: {key: string}) =>
  createQueryKey(storyQueryKeyRoot, args)

/**
 * One story with every event, article and post. The service follows a key
 * that was taken over to its successor (`supersededBy`), and answers a key
 * that left before rows were kept with an archived snapshot.
 */
export function useStoryQuery({
  key,
  enabled = true,
}: {
  key: string | undefined
  enabled?: boolean
}) {
  const pdsClient = useMaybePdsClient()
  return useQuery({
    queryKey: createStoryQueryKey({key: key ?? ''}),
    staleTime: STORIES_STALE_TIME,
    retry: retryNewsRead,
    enabled: enabled && !!key && IS_DUTCH_API_CONFIGURED && !!pdsClient,
    async queryFn() {
      return fetchDutchApi<DutchStoryResponse>(
        pdsClient!,
        buildDutchApiUrl(`/api/threads/${encodeURIComponent(key!)}`, {
          scope: DUTCH_WORLD_SCOPE,
        }),
      )
    },
  })
}

export const storyEventQueryKeyRoot = 'storyEvent'
export const createStoryEventQueryKey = (args: {key: string}) =>
  createQueryKey(storyEventQueryKeyRoot, args)

/**
 * One event with every article and post. It still answers once the event has
 * left its story, which is why the article page reads it.
 */
export function useStoryEventQuery({
  key,
  enabled = true,
}: {
  key: string | undefined
  enabled?: boolean
}) {
  const pdsClient = useMaybePdsClient()
  return useQuery({
    queryKey: createStoryEventQueryKey({key: key ?? ''}),
    staleTime: STORIES_STALE_TIME,
    retry: retryNewsRead,
    enabled: enabled && !!key && IS_DUTCH_API_CONFIGURED && !!pdsClient,
    async queryFn() {
      return fetchDutchApi<DutchEventResponse>(
        pdsClient!,
        buildDutchApiUrl(`/api/events/${encodeURIComponent(key!)}`, {
          scope: DUTCH_WORLD_SCOPE,
        }),
      )
    },
  })
}

export const articleLookupQueryKeyRoot = 'articleLookup'
export const createArticleLookupQueryKey = (args: {uri: string}) =>
  createQueryKey(articleLookupQueryKeyRoot, args)

/**
 * Where an article sits: its outlet, its outlet's post, its event and its
 * story. `null` when the service answers 404; `article.known` is false for an
 * address it has never held.
 */
export function useArticleLookupQuery({
  uri,
  enabled = true,
}: {
  uri: string | undefined
  enabled?: boolean
}) {
  const pdsClient = useMaybePdsClient()
  return useQuery({
    queryKey: createArticleLookupQueryKey({uri: uri ?? ''}),
    staleTime: STORIES_STALE_TIME,
    retry: retryNewsRead,
    enabled: enabled && !!uri && IS_DUTCH_API_CONFIGURED && !!pdsClient,
    async queryFn() {
      try {
        const data = await fetchDutchApi<DutchArticleLookupResponse>(
          pdsClient!,
          buildDutchApiUrl('/api/articles', {
            uri: uri!,
            scope: DUTCH_WORLD_SCOPE,
          }),
        )
        return data.article
      } catch (error) {
        if (isNewsNotFoundError(error)) return null
        throw error
      }
    },
  })
}

export const storyPostsQueryKeyRoot = 'storyPosts'
export const createStoryPostsQueryKey = (args: {uris: string[]}) =>
  createQueryKey(storyPostsQueryKeyRoot, args)

/** URIs one `getPosts` call takes. */
const POSTS_PER_LOOKUP = 25

/**
 * The Bluesky posts the news service named, looked up for their authors,
 * counts and media, in the order given. Only these posts: no search.
 */
export function useStoryPostsQuery({
  uris,
  enabled = true,
}: {
  uris: string[]
  enabled?: boolean
}) {
  const client = useAppviewClient()
  return useQuery({
    queryKey: createStoryPostsQueryKey({uris}),
    staleTime: STALE.MINUTES.ONE,
    enabled: enabled && uris.length > 0,
    async queryFn() {
      const pages = await Promise.all(
        chunk(uris, POSTS_PER_LOOKUP).map(part =>
          client.call(app.bsky.feed.getPosts, {
            uris: part as AtUriString[],
          }),
        ),
      )
      return inRequestedOrder(
        uris,
        pages.flatMap(page => page.posts),
      )
    },
  })
}
