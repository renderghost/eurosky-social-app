import {ActivityIndicator, View} from 'react-native'

import {atoms as a, useTheme} from '#/alf'
import {type DutchThread} from '#/features/news/dutch/types'
import {type StoryCardModel, toStoryCardModel} from '#/features/stories/card'
import {
  StoriesCaughtUp,
  StoriesEmpty,
  StoriesError,
} from '#/features/stories/components/StoriesMessage'
import {StoryGroupSection} from '#/features/stories/components/StoryGroup'
import {type StoryGroup, type StoryGroupId} from '#/features/stories/groups'

/** One entry of the Stories tab's list. */
export type StoriesListItem =
  | {
      type: 'group'
      key: string
      id: StoryGroupId
      cards: StoryCardModel[]
      showHeading: boolean
    }
  | {type: 'loading'; key: string}
  | {type: 'caughtUp'; key: string}
  | {type: 'empty'; key: string}
  | {type: 'error'; key: string; error: unknown}

/**
 * The tab's groups as list entries, each story as its reader sees it. More
 * stories shows its heading once, above its first block.
 */
export function storyGroupItems(
  groups: StoryGroup[],
  contentLanguages: readonly string[],
): StoriesListItem[] {
  const items: StoriesListItem[] = []
  let moreShown = false
  for (const [index, group] of groups.entries()) {
    const cards = group.stories
      .map((story: DutchThread) => toStoryCardModel(story, contentLanguages))
      .filter((card): card is StoryCardModel => !!card)
    if (cards.length === 0) continue
    const isMore = group.id.kind === 'more'
    items.push({
      type: 'group',
      key: `group-${index}`,
      id: group.id,
      cards,
      showHeading: !isMore || !moreShown,
    })
    if (isMore) moreShown = true
  }
  return items
}

export function StoriesItem({
  item,
  onRetry,
}: {
  item: StoriesListItem
  onRetry: () => void
}) {
  const t = useTheme()
  switch (item.type) {
    case 'group':
      return (
        <View style={[a.pb_3xl]}>
          <StoryGroupSection
            id={item.id}
            cards={item.cards}
            showHeading={item.showHeading}
            showMore={item.id.kind !== 'more'}
          />
        </View>
      )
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
