import {View} from 'react-native'
import {useLingui} from '@lingui/react/macro'

import {atoms as a, useTheme} from '#/alf'
import {
  Section,
  type SectionLayout,
  type SectionTitleSize,
  type Slot,
} from '#/components/news/section'
import {StoryCard} from '#/components/news/StoryCard'
import {Text} from '#/components/Typography'
import {useThemeName} from '#/features/news/dutch/queries'
import {type StoryCardModel} from '../card'
import {type StoryGroupId} from '../groups'

/** The address of a group's full list. */
export function storyGroupHref(id: StoryGroupId) {
  const group =
    id.kind === 'theme' ? id.slug : id.kind === 'more' ? 'biggest' : id.kind
  return `/stories/more/${encodeURIComponent(group)}`
}

/** A group's name, as its heading shows it. */
export function useStoryGroupTitle() {
  const {t: l} = useLingui()
  const themeName = useThemeName()
  return (id: StoryGroupId) =>
    id.kind === 'biggest'
      ? l({
          message: 'Biggest now',
          context: 'stories group: most important now',
        })
      : id.kind === 'discussed'
        ? l({message: 'Most discussed', context: 'stories group: most posts'})
        : id.kind === 'more'
          ? l({message: 'More stories', context: 'stories group'})
          : themeName(id.slug)
}

/**
 * A heading on a story or article page. No rule above it: space and
 * alignment set sections apart.
 */
export function StoryGroupHeading({
  title,
  testID,
}: {
  title: string
  testID?: string
}) {
  const t = useTheme()
  return (
    <View testID={testID} style={[a.pt_sm]}>
      <Text
        accessibilityRole="header"
        style={[a.text_xl, a.font_bold, a.leading_snug, t.atoms.text]}>
        {title}
      </Text>
    </View>
  )
}

/** Where each group sits in the section system. */
function groupLayout(
  id: StoryGroupId,
  themeIndex: number,
): {layout: SectionLayout; titleSize: SectionTitleSize} {
  switch (id.kind) {
    case 'biggest':
      return {layout: 'priority', titleSize: 'display'}
    case 'discussed':
      return {layout: 'ranked', titleSize: 'section'}
    case 'theme':
      return {
        layout: themeIndex % 2 === 0 ? 'leadList' : 'priority',
        titleSize: 'section',
      }
    case 'more':
      return {layout: 'list', titleSize: 'section'}
  }
}

/** A story in whatever slot its section gives it. */
export function renderStorySlot(card: StoryCardModel, slot: Slot) {
  return <StoryCard story={card} size={slot.size} accent={slot.accent} />
}

/** One group of the Stories tab: title, its stories laid out, and "More". */
export function StoryGroupSection({
  id,
  cards,
  themeIndex = 0,
  showHeading = true,
  showMore = true,
}: {
  id: StoryGroupId
  cards: StoryCardModel[]
  /** Theme groups alternate between two layouts down the page. */
  themeIndex?: number
  /** More stories shows its heading once, above its first block. */
  showHeading?: boolean
  showMore?: boolean
}) {
  const {t: l} = useLingui()
  const title = useStoryGroupTitle()(id)
  const groupKey = id.kind === 'theme' ? `theme-${id.slug}` : id.kind
  const {layout, titleSize} = groupLayout(id, themeIndex)
  return (
    <Section
      testID={`storyGroup-${groupKey}`}
      title={showHeading ? title : undefined}
      titleSize={titleSize}
      layout={layout}
      items={cards}
      keyExtractor={card => card.key}
      hasPicture={card => !!card.imageUrl}
      renderItem={renderStorySlot}
      actions={
        showMore
          ? [
              {
                label: l`More stories: ${title}`,
                text: l({
                  message: 'More',
                  context: 'button to a full list of a group of stories',
                }),
                to: storyGroupHref(id),
              },
            ]
          : []
      }
    />
  )
}
