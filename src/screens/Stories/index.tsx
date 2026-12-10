import {useState} from 'react'
import {useLingui} from '@lingui/react/macro'

import {useSetTitle} from '#/lib/hooks/useSetTitle'
import {useLanguagePrefs} from '#/state/preferences/languages'
import {List} from '#/view/com/util/List'
import {atoms as a} from '#/alf'
import * as Layout from '#/components/Layout'
import {useNewsSurfaces} from '#/components/news/section'
import {useDutchThemesQuery, useThemeName} from '#/features/news/dutch/queries'
import {type DutchThread} from '#/features/news/dutch/types'
import {buildStoryGroups} from '#/features/stories/groups'
import {
  useStoriesFirstPageQueries,
  useStoriesQuery,
} from '#/features/stories/queries'
import {
  StoriesItem,
  type StoriesListItem,
  storyGroupItems,
} from './StoriesItems'

/** Theme groups asked for at a time, as the reader nears the end. */
const THEMES_PER_STEP = 2

/**
 * The Stories tab: the world's big stories, the same for every reader, in
 * named groups that keep going as you scroll. Biggest now, Most discussed,
 * one group per theme, then More stories until the service has no more.
 */
export function StoriesScreen() {
  const {t: l} = useLingui()
  const title = l({
    message: 'Stories',
    context: 'news app navigation: the big news stories',
  })
  useSetTitle(title)
  const surfaces = useNewsSurfaces()
  const themeName = useThemeName()
  const {contentLanguages} = useLanguagePrefs()

  const biggest = useStoriesQuery({sort: 'burst'})
  const themesQuery = useDutchThemesQuery()
  const themes = themesQuery.themes
    .filter(theme => (theme.counts.stories ?? 0) > 0)
    .sort((x, y) => (y.counts.stories ?? 0) - (x.counts.stories ?? 0))
  const [themesWanted, setThemesWanted] = useState(THEMES_PER_STEP)
  const [discussed, ...themePages] = useStoriesFirstPageQueries({
    lists: [
      {sort: 'discussed', days: 2},
      ...themes
        .slice(0, themesWanted)
        .map(theme => ({sort: 'burst' as const, theme: theme.slug})),
    ],
  })

  /* A group that fails to load is left out rather than holding up the rest. */
  const settled = (query: {data?: DutchThread[]; isError: boolean}) =>
    query.isError ? [] : query.data
  const {groups, complete} = buildStoryGroups({
    biggest: biggest.data?.pages.flatMap(page => page.threads),
    discussed: settled(discussed),
    themes: themesQuery.isLoading
      ? undefined
      : themes.map((theme, index) => ({
          slug: theme.slug,
          stories:
            index < themesWanted && themePages[index]
              ? settled(themePages[index])
              : undefined,
        })),
  })

  const items: StoriesListItem[] = storyGroupItems(
    groups,
    contentLanguages,
    themeName,
  )
  if (biggest.isError && !biggest.data) {
    items.push({type: 'error', key: 'error', error: biggest.error})
  } else if (complete && !biggest.hasNextPage) {
    items.push(
      items.length > 0
        ? {type: 'caughtUp', key: 'caughtUp'}
        : {type: 'empty', key: 'empty'},
    )
  } else {
    items.push({type: 'loading', key: 'loading'})
  }

  const onEndReached = () => {
    if (themesWanted < themes.length) {
      setThemesWanted(wanted => wanted + THEMES_PER_STEP)
    } else if (complete && biggest.hasNextPage && !biggest.isFetchingNextPage) {
      void biggest.fetchNextPage()
    }
  }

  return (
    <Layout.Screen testID="storiesScreen">
      <Layout.Header.Outer>
        <Layout.Header.MenuButton />
        <Layout.Header.Content>
          <Layout.Header.TitleText>{title}</Layout.Header.TitleText>
        </Layout.Header.Content>
        <Layout.Header.Slot />
      </Layout.Header.Outer>
      <List
        data={items}
        keyExtractor={(item: StoriesListItem) => item.key}
        renderItem={({item}: {item: StoriesListItem}) => (
          <StoriesItem item={item} onRetry={() => void biggest.refetch()} />
        )}
        refreshing={biggest.isRefetching && !biggest.isFetchingNextPage}
        onRefresh={() => void biggest.refetch()}
        onEndReached={onEndReached}
        onEndReachedThreshold={2}
        style={[{backgroundColor: surfaces.page}]}
        contentContainerStyle={[a.pt_xl, a.pb_5xl]}
        desktopFixedHeight
        sideBorders={false}
      />
    </Layout.Screen>
  )
}
