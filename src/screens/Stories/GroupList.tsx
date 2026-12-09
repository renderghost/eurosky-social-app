import {ActivityIndicator, View} from 'react-native'
import {type NativeStackScreenProps} from '@react-navigation/native-stack'

import {useSetTitle} from '#/lib/hooks/useSetTitle'
import {type CommonNavigatorParams} from '#/lib/routes/types'
import {useLanguagePrefs} from '#/state/preferences/languages'
import {List} from '#/view/com/util/List'
import {atoms as a, useTheme} from '#/alf'
import * as Layout from '#/components/Layout'
import {type StoryCardModel, toStoryCardModel} from '#/features/stories/card'
import {
  StoriesCaughtUp,
  StoriesEmpty,
  StoriesError,
} from '#/features/stories/components/StoriesMessage'
import {StoriesWidth} from '#/features/stories/components/StoriesWidth'
import {RowStoryCard} from '#/features/stories/components/StoryCards'
import {
  StoryBands,
  StoryGroupHeading,
  useStoryGroupTitle,
} from '#/features/stories/components/StoryGroup'
import {GROUP_SIZE, type StoryGroupId} from '#/features/stories/groups'
import {
  type StoriesQueryParams,
  useStoriesQuery,
} from '#/features/stories/queries'

type Props = NativeStackScreenProps<CommonNavigatorParams, 'StoriesGroup'>

/** The group a list address names: `biggest`, `discussed`, or a theme slug. */
function groupFromParam(group: string): {
  id: StoryGroupId
  query: StoriesQueryParams
} {
  if (group === 'biggest')
    return {id: {kind: 'biggest'}, query: {sort: 'burst'}}
  if (group === 'discussed')
    return {id: {kind: 'discussed'}, query: {sort: 'discussed', days: 2}}
  return {
    id: {kind: 'theme', slug: group},
    query: {sort: 'burst', theme: group},
  }
}

type Item =
  | {type: 'heading'; key: string}
  | {type: 'bands'; key: string; cards: StoryCardModel[]}
  | {type: 'row'; key: string; card: StoryCardModel}
  | {type: 'loading'; key: string}
  | {type: 'caughtUp'; key: string}
  | {type: 'empty'; key: string}
  | {type: 'error'; key: string; error: unknown}

/**
 * One group of the Stories tab as its own full list ("More →"): its first
 * ten laid out as on the tab, then every further story as a row, in the
 * service's order.
 */
export function StoriesGroupScreen({route}: Props) {
  const {id, query} = groupFromParam(route.params.group)
  const title = useStoryGroupTitle()(id)
  useSetTitle(title)
  const {contentLanguages} = useLanguagePrefs()
  const stories = useStoriesQuery(query)

  const seen = new Set<string>()
  const cards = (stories.data?.pages.flatMap(page => page.threads) ?? [])
    .filter(story => !seen.has(story.key) && !!seen.add(story.key))
    .map(story => toStoryCardModel(story, contentLanguages))
    .filter((card): card is StoryCardModel => !!card)

  const items: Item[] = [{type: 'heading', key: 'heading'}]
  if (cards.length > 0) {
    items.push({type: 'bands', key: 'bands', cards: cards.slice(0, GROUP_SIZE)})
    for (const card of cards.slice(GROUP_SIZE)) {
      items.push({type: 'row', key: card.key, card})
    }
  }
  if (stories.isError && !stories.data) {
    items.push({type: 'error', key: 'error', error: stories.error})
  } else if (stories.isLoading || stories.hasNextPage) {
    items.push({type: 'loading', key: 'loading'})
  } else {
    items.push(
      cards.length > 0
        ? {type: 'caughtUp', key: 'caughtUp'}
        : {type: 'empty', key: 'empty'},
    )
  }

  return (
    <Layout.Screen testID="storiesGroupScreen">
      <Layout.Header.Outer>
        <Layout.Header.BackButton />
        <Layout.Header.Content>
          <Layout.Header.TitleText>{title}</Layout.Header.TitleText>
        </Layout.Header.Content>
        <Layout.Header.Slot />
      </Layout.Header.Outer>
      <List
        data={items}
        keyExtractor={(item: Item) => item.key}
        renderItem={({item}: {item: Item}) => (
          <StoriesWidth>
            <GroupListItem
              item={item}
              title={title}
              onRetry={() => void stories.refetch()}
            />
          </StoriesWidth>
        )}
        refreshing={stories.isRefetching && !stories.isFetchingNextPage}
        onRefresh={() => void stories.refetch()}
        onEndReached={() => {
          if (stories.hasNextPage && !stories.isFetchingNextPage) {
            void stories.fetchNextPage()
          }
        }}
        onEndReachedThreshold={2}
        contentContainerStyle={[a.pt_lg, a.pb_5xl]}
        desktopFixedHeight
        sideBorders={false}
      />
    </Layout.Screen>
  )
}

function GroupListItem({
  item,
  title,
  onRetry,
}: {
  item: Item
  title: string
  onRetry: () => void
}) {
  const t = useTheme()
  switch (item.type) {
    case 'heading':
      return (
        <View style={[a.pb_xl]}>
          <StoryGroupHeading title={title} />
        </View>
      )
    case 'bands':
      return (
        <View style={[a.pb_2xl]}>
          <StoryBands cards={item.cards} />
        </View>
      )
    case 'row':
      return <RowStoryCard card={item.card} />
    case 'loading':
      return (
        <View style={[a.py_2xl, a.align_center]}>
          <ActivityIndicator color={t.atoms.text_contrast_medium.color} />
        </View>
      )
    case 'caughtUp':
      return <StoriesCaughtUp />
    case 'empty':
      return <StoriesEmpty />
    case 'error':
      return <StoriesError error={item.error} onRetry={onRetry} />
  }
}
