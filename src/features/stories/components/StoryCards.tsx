import {View} from 'react-native'
import {Image} from 'expo-image'
import {plural} from '@lingui/core/macro'
import {useLingui} from '@lingui/react/macro'

import {useGetTimeAgo} from '#/lib/hooks/useTimeAgo'
import {atoms as a, useBreakpoints, useTheme, web} from '#/alf'
import {Link} from '#/components/Link'
import {Text} from '#/components/Typography'
import {useThemeName} from '#/features/news/dutch/queries'
import {type StoryCardModel} from '../card'

/** The story page's address. */
export function storyHref(key: string) {
  return `/stories/${encodeURIComponent(key)}`
}

/**
 * The story's picture. Decorative: the link's label names the story. Cards
 * without one lay out as text instead of showing an empty frame.
 */
function StoryImage({
  uri,
  aspectRatio,
  width,
}: {
  uri: string
  aspectRatio: number
  width?: number
}) {
  const t = useTheme()
  return (
    <View
      style={[
        a.rounded_sm,
        a.overflow_hidden,
        t.atoms.bg_contrast_50,
        width ? {width} : a.w_full,
        {aspectRatio},
      ]}>
      <Image
        source={{uri}}
        style={[a.flex_1]}
        contentFit="cover"
        accessibilityIgnoresInvertColors
        accessible={false}
        aria-hidden
      />
    </View>
  )
}

/** "175 outlets · 29 countries · 412 mentions", mentions in the accent colour. */
function CoverageLine({
  card,
  countries = true,
  size = 'sm',
}: {
  card: StoryCardModel
  countries?: boolean
  size?: 'sm' | 'xs'
}) {
  const t = useTheme()
  const {t: l} = useLingui()
  const textSize = size === 'sm' ? a.text_sm : a.text_xs
  const parts = [
    l`${plural(card.outlets, {one: '# outlet', other: '# outlets'})}`,
    ...(countries && card.countries > 0
      ? [
          l`${plural(card.countries, {
            one: '# country',
            other: '# countries',
          })}`,
        ]
      : []),
  ]
  return (
    <Text style={[textSize, a.leading_snug, t.atoms.text_contrast_medium]}>
      {parts.join(' · ')}
      {' · '}
      <Text
        style={[textSize, a.font_semi_bold, {color: t.palette.primary_500}]}>
        {l`${plural(card.mentions, {one: '# mention', other: '# mentions'})}`}
      </Text>
    </Text>
  )
}

/** "Le Figaro, SPIEGEL, Reuters +172" */
function OutletsLine({card}: {card: StoryCardModel}) {
  const t = useTheme()
  const {t: l} = useLingui()
  if (card.outletNames.length === 0) return null
  const names = card.outletNames.join(', ')
  return (
    <Text
      emoji
      numberOfLines={1}
      style={[a.text_sm, a.leading_snug, t.atoms.text_contrast_medium]}>
      {card.moreOutlets > 0
        ? l({
            message: `${names} +${card.moreOutlets}`,
            comment:
              'Outlet names covering a story, then how many more outlets cover it',
          })
        : names}
    </Text>
  )
}

/** "Crime, law and justice · updated 1h ago" */
function ThemeLine({card}: {card: StoryCardModel}) {
  const t = useTheme()
  const {t: l} = useLingui()
  const themeName = useThemeName()
  const timeAgo = useGetTimeAgo()
  const parts = [
    ...(card.theme ? [themeName(card.theme)] : []),
    ...(card.lastSeen
      ? [
          l({
            message: `updated ${timeAgo(card.lastSeen, Date.now())}`,
            comment:
              'When a news story last had a new article, e.g. updated 1h',
          }),
        ]
      : []),
  ]
  if (parts.length === 0) return null
  return (
    <Text style={[a.text_sm, a.leading_snug, t.atoms.text_contrast_medium]}>
      {parts.join(' · ')}
    </Text>
  )
}

/** The whole card is one link to the story page. */
function CardLink({
  card,
  testID,
  children,
}: {
  card: StoryCardModel
  testID: string
  children: React.ReactElement
}) {
  return (
    <Link
      testID={testID}
      to={storyHref(card.key)}
      label={card.headline}
      style={[a.flex_col, a.align_stretch, a.w_full, web({cursor: 'pointer'})]}>
      {children}
    </Link>
  )
}

/**
 * The most important story of a group, full width: big picture and headline,
 * coverage, outlet names, and two other outlets' headlines on the same story.
 * Picture beside the text from tablet width up, above it on phones. Without
 * a picture the text takes the width, and the other outlets' headlines sit
 * beside each other.
 */
export function HeroStoryCard({card}: {card: StoryCardModel}) {
  const t = useTheme()
  const {gtMobile} = useBreakpoints()
  const textOnly = !card.imageUrl
  return (
    <CardLink card={card} testID={`storyHero-${card.key}`}>
      <View style={[gtMobile ? a.flex_row : a.flex_col, a.gap_xl, a.w_full]}>
        {card.imageUrl && (
          <View style={[gtMobile && {flex: 5}]}>
            <StoryImage uri={card.imageUrl} aspectRatio={16 / 9} />
          </View>
        )}
        <View
          style={[
            a.gap_sm,
            gtMobile && (textOnly ? a.flex_1 : {flex: 4}),
            textOnly && {maxWidth: 960},
          ]}>
          <Text
            emoji
            style={[
              gtMobile ? a.text_4xl : a.text_3xl,
              a.font_bold,
              a.leading_tight,
              t.atoms.text,
            ]}>
            {card.headline}
          </Text>
          <ThemeLine card={card} />
          <View style={[a.gap_2xs, a.pt_xs]}>
            <CoverageLine card={card} />
            <OutletsLine card={card} />
          </View>
          {card.siblings.length > 0 && (
            <View
              style={[a.pt_sm, textOnly && gtMobile && [a.flex_row, a.gap_xl]]}>
              {card.siblings.map(sibling => (
                <View
                  key={sibling.uri}
                  style={[
                    textOnly && gtMobile && a.flex_1,
                    a.py_sm,
                    a.gap_2xs,
                    a.border_t,
                    t.atoms.border_contrast_low,
                  ]}>
                  <Text
                    emoji
                    style={[
                      a.text_xs,
                      a.font_semi_bold,
                      t.atoms.text_contrast_medium,
                      {letterSpacing: 0.6, textTransform: 'uppercase'},
                    ]}>
                    {sibling.outlet}
                  </Text>
                  <Text
                    emoji
                    numberOfLines={2}
                    style={[a.text_sm, a.leading_snug, t.atoms.text]}>
                    {sibling.title}
                  </Text>
                </View>
              ))}
            </View>
          )}
        </View>
      </View>
    </CardLink>
  )
}

/**
 * The image cards of a band: `two` (larger, with outlet names) or `three`
 * (smaller). Lay them out with `StoryBand`. Without a picture, a rule
 * above the headline takes its place.
 */
export function BandStoryCard({
  card,
  size,
}: {
  card: StoryCardModel
  size: 'two' | 'three'
}) {
  const t = useTheme()
  const {gtMobile} = useBreakpoints()
  return (
    <CardLink card={card} testID={`storyBand-${size}-${card.key}`}>
      <View
        style={[
          a.gap_sm,
          !card.imageUrl && [
            a.pt_md,
            a.border_t,
            {borderTopWidth: 2},
            t.atoms.border_contrast_high,
          ],
        ]}>
        {card.imageUrl && (
          <StoryImage
            uri={card.imageUrl}
            aspectRatio={gtMobile ? 11 / 4 : 16 / 9}
          />
        )}
        <View style={[a.gap_2xs]}>
          <Text
            emoji
            numberOfLines={3}
            style={[
              size === 'two' ? a.text_xl : a.text_md,
              a.font_bold,
              a.leading_snug,
              t.atoms.text,
            ]}>
            {card.headline}
          </Text>
          <CoverageLine
            card={card}
            countries={size === 'two'}
            size={size === 'two' ? 'sm' : 'xs'}
          />
          {size === 'two' && <OutletsLine card={card} />}
        </View>
      </View>
    </CardLink>
  )
}

/**
 * Two or three cards side by side from tablet width up; one above the other
 * on phones.
 */
export function StoryBand({
  cards,
  size,
}: {
  cards: StoryCardModel[]
  size: 'two' | 'three'
}) {
  const {gtMobile} = useBreakpoints()
  if (cards.length === 0) return null
  return (
    <View style={[gtMobile ? a.flex_row : a.flex_col, a.gap_xl]}>
      {cards.map(card => (
        <View key={card.key} style={[gtMobile && a.flex_1]}>
          <BandStoryCard card={card} size={size} />
        </View>
      ))}
      {gtMobile &&
        Array.from({length: (size === 'two' ? 2 : 3) - cards.length}).map(
          (_, index) => <View key={`empty-${index}`} style={[a.flex_1]} />,
        )}
    </View>
  )
}

/** A headline-led row with a small picture if it has one, for the rest of a group. */
export function RowStoryCard({card}: {card: StoryCardModel}) {
  const t = useTheme()
  return (
    <CardLink card={card} testID={`storyRow-${card.key}`}>
      <View
        style={[
          a.flex_row,
          a.align_center,
          a.gap_md,
          a.py_md,
          a.border_b,
          t.atoms.border_contrast_low,
        ]}>
        {card.imageUrl && (
          <StoryImage uri={card.imageUrl} aspectRatio={3 / 2} width={96} />
        )}
        <View style={[a.flex_1, a.gap_2xs]}>
          <Text
            emoji
            numberOfLines={2}
            style={[a.text_md, a.font_semi_bold, a.leading_snug, t.atoms.text]}>
            {card.headline}
          </Text>
          <CoverageLine card={card} countries={false} size="xs" />
        </View>
      </View>
    </CardLink>
  )
}
