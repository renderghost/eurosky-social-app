import {View} from 'react-native'
import {Trans, useLingui} from '@lingui/react/macro'

import {atoms as a, useTheme} from '#/alf'
import {ArrowRight_Stroke2_Corner0_Rounded as ArrowRight} from '#/components/icons/Arrow'
import {Link} from '#/components/Link'
import {Text} from '#/components/Typography'
import {useThemeName} from '#/features/news/dutch/queries'
import {arrangeStoryBands} from '../bands'
import {type StoryCardModel} from '../card'
import {type StoryGroupId} from '../groups'
import {HeroStoryCard, RowStoryCard, StoryBand} from './StoryCards'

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

/** A group's heading: a heavy rule, then its name. */
export function StoryGroupHeading({
  title,
  testID,
}: {
  title: string
  testID?: string
}) {
  const t = useTheme()
  return (
    <View
      testID={testID}
      style={[
        a.pt_md,
        a.border_t,
        t.atoms.border_contrast_high,
        {borderTopWidth: 2},
      ]}>
      <Text
        accessibilityRole="header"
        style={[a.text_xl, a.font_bold, a.leading_snug, t.atoms.text]}>
        {title}
      </Text>
    </View>
  )
}

/**
 * The stories of a group: a hero, a band of two, a band of three, then rows,
 * placed by `arrangeStoryBands`. Any of them may be short.
 */
export function StoryBands({cards}: {cards: StoryCardModel[]}) {
  const {hero, two, three, rows} = arrangeStoryBands(cards)
  if (!hero) return null
  return (
    <View style={[a.gap_2xl]}>
      <HeroStoryCard card={hero} />
      <StoryBand cards={two} size="two" />
      <StoryBand cards={three} size="three" />
      {rows.length > 0 && (
        <View>
          {rows.map(card => (
            <RowStoryCard key={card.key} card={card} />
          ))}
        </View>
      )}
    </View>
  )
}

/** One group of the Stories tab: heading, bands, and "More →". */
export function StoryGroupSection({
  id,
  cards,
  showHeading = true,
  showMore = true,
}: {
  id: StoryGroupId
  cards: StoryCardModel[]
  /** More stories shows its heading once, above its first block. */
  showHeading?: boolean
  showMore?: boolean
}) {
  const t = useTheme()
  const {t: l} = useLingui()
  const title = useStoryGroupTitle()(id)
  const groupKey = id.kind === 'theme' ? `theme-${id.slug}` : id.kind
  return (
    <View testID={`storyGroup-${groupKey}`} style={[a.gap_xl]}>
      {showHeading && <StoryGroupHeading title={title} />}
      <StoryBands cards={cards} />
      {showMore && (
        <Link
          testID={`storyGroupMore-${groupKey}`}
          to={storyGroupHref(id)}
          label={l`More stories: ${title}`}
          style={[a.self_start, a.flex_row, a.align_center, a.gap_xs]}>
          <Text
            style={[
              a.text_sm,
              a.font_semi_bold,
              {color: t.palette.primary_500},
            ]}>
            <Trans context="link to a full list of a group of stories">
              More
            </Trans>
          </Text>
          <ArrowRight size="xs" style={{color: t.palette.primary_500}} />
        </Link>
      )}
    </View>
  )
}
