import {useState} from 'react'
import {View} from 'react-native'
import {Image} from 'expo-image'
import {plural} from '@lingui/core/macro'
import {useLingui} from '@lingui/react/macro'

import {useGetTimeAgo} from '#/lib/hooks/useTimeAgo'
import {atoms as a, useTheme, web} from '#/alf'
import {Link} from '#/components/Link'
import {
  LARGE_SIDE_BY_SIDE,
  type Slot,
  useNewsSurfaces,
} from '#/components/news/section'
import {Text} from '#/components/Typography'
import {IS_WEB} from '#/env'
import {useThemeName} from '#/features/news/dutch/queries'
import {type StoryCardModel} from '../card'
import {storyHref} from '../links'

/**
 * A story in a section slot, as one link with hover, focus and pressed
 * states. Interim: the story and link card set (`src/components/news`)
 * replaces this once it lands, keeping the same `slot` contract.
 */
export function StorySlotCard({
  card,
  slot,
}: {
  card: StoryCardModel
  slot: Slot
}) {
  const t = useTheme()
  const surfaces = useNewsSurfaces()
  const themeName = useThemeName()
  const [width, setWidth] = useState(0)
  const side =
    slot.size === 'large' && !!card.imageUrl && width >= LARGE_SIDE_BY_SIDE
  const ink = slot.accent ? {color: surfaces.accent.text} : t.atoms.text
  const secondary = slot.accent
    ? {color: surfaces.accent.secondary}
    : t.atoms.text_contrast_medium

  if (slot.size === 'list') {
    return (
      <Link
        testID={`storySlot-list-${card.key}`}
        to={storyHref(card.key)}
        label={card.headline}
        style={[a.w_full, web({cursor: 'pointer'})]}>
        {({hovered, pressed}) => (
          <View
            style={[
              a.w_full,
              a.flex_row,
              a.align_center,
              a.gap_md,
              {paddingVertical: 12, paddingHorizontal: 16},
              slot.accent && {backgroundColor: surfaces.accent.background},
              hovered && !slot.accent && surfaces.cardHover,
              pressed && !slot.accent && surfaces.cardPressed,
            ]}>
            {slot.rank !== undefined && (
              <Text
                style={[
                  a.self_start,
                  {
                    fontWeight: '800',
                    width: 38,
                    fontSize: 28,
                    lineHeight: 30,
                    letterSpacing: -1,
                    color: t.palette.primary_500,
                    fontVariant: ['tabular-nums'],
                  },
                ]}>
                {slot.rank}
              </Text>
            )}
            {slot.rank === undefined && card.imageUrl && (
              <Picture
                uri={card.imageUrl}
                style={{width: 64, height: 64}}
                radius={8}
              />
            )}
            <View style={[a.flex_1, {gap: 3}]}>
              <Text
                emoji
                numberOfLines={3}
                style={[a.font_semi_bold, {fontSize: 16, lineHeight: 21}, ink]}>
                {card.headline}
              </Text>
              <Meta card={card} accent={slot.accent} short />
            </View>
          </View>
        )}
      </Link>
    )
  }

  const large = slot.size === 'large'
  const small = slot.size === 'small'
  return (
    <View
      style={[a.flex_1, a.w_full]}
      onLayout={e => setWidth(e.nativeEvent.layout.width)}>
      <Link
        testID={`storySlot-${slot.size}-${card.key}`}
        to={storyHref(card.key)}
        label={card.headline}
        style={[a.flex_1, a.w_full, a.align_stretch, web({cursor: 'pointer'})]}>
        {({hovered, pressed, focused}) => (
          <View
            style={[
              a.flex_1,
              a.w_full,
              a.overflow_hidden,
              side ? a.flex_row : a.flex_col,
              {borderRadius: small ? 12 : 14},
              slot.accent
                ? {backgroundColor: surfaces.accent.background}
                : surfaces.card,
              web({
                transition: 'transform 0.2s ease, box-shadow 0.2s ease',
                transform: pressed
                  ? 'scale(0.985)'
                  : hovered
                    ? 'translateY(-2px)'
                    : 'none',
                boxShadow: hovered
                  ? '0 8px 24px rgba(0,0,0,0.10)'
                  : '0 0 0 rgba(0,0,0,0)',
              }),
              !IS_WEB && pressed && {opacity: 0.85},
            ]}>
            {card.imageUrl && (
              <Picture
                uri={card.imageUrl}
                style={
                  side
                    ? {width: '58%', minHeight: 340}
                    : {
                        width: '100%',
                        aspectRatio: large ? 16 / 9 : small ? 4 / 3 : 3 / 2,
                      }
                }
                zoomed={hovered}
              />
            )}
            <View
              style={[
                a.flex_1,
                side
                  ? {padding: 28, justifyContent: 'center', gap: 8}
                  : small
                    ? {padding: 12, paddingBottom: 14, gap: 4}
                    : {padding: 16, paddingTop: 14, gap: 6},
              ]}>
              {slot.accent && card.theme && (
                <Text
                  style={[
                    a.font_bold,
                    {
                      fontSize: 13,
                      lineHeight: 18,
                      color: t.palette.primary_600,
                    },
                  ]}>
                  {themeName(card.theme)}
                </Text>
              )}
              <Text
                emoji
                numberOfLines={small ? 3 : large ? 4 : 3}
                style={[
                  small ? a.font_semi_bold : a.font_bold,
                  large
                    ? width >= LARGE_SIDE_BY_SIDE
                      ? {fontSize: 32, lineHeight: 36, letterSpacing: -0.5}
                      : {fontSize: 24, lineHeight: 29, letterSpacing: -0.3}
                    : small
                      ? {fontSize: 16, lineHeight: 21}
                      : {fontSize: 20, lineHeight: 25, letterSpacing: -0.2},
                  ink,
                ]}>
                {card.headline}
              </Text>
              {!small && card.article?.summary && (
                <Text
                  emoji
                  numberOfLines={large ? 3 : card.imageUrl ? 2 : 4}
                  style={[{fontSize: 15, lineHeight: 21}, secondary]}>
                  {card.article.summary}
                </Text>
              )}
              <View style={[a.flex_1]} />
              <Meta card={card} accent={slot.accent} short={small} />
            </View>
            {focused && (
              <View
                pointerEvents="none"
                style={[
                  a.absolute,
                  a.inset_0,
                  {
                    borderRadius: small ? 12 : 14,
                    borderWidth: 2,
                    borderColor: t.palette.primary_500,
                  },
                ]}
              />
            )}
          </View>
        )}
      </Link>
    </View>
  )
}

/** Decorative: the link's label names the story. */
function Picture({
  uri,
  style,
  radius = 0,
  zoomed = false,
}: {
  uri: string
  style: object
  radius?: number
  zoomed?: boolean
}) {
  const t = useTheme()
  return (
    <View
      style={[
        a.overflow_hidden,
        t.atoms.bg_contrast_50,
        {borderRadius: radius},
        style,
      ]}>
      <Image
        source={{uri}}
        style={[
          a.flex_1,
          web({
            transition: 'transform 0.4s ease',
            transform: zoomed ? 'scale(1.03)' : 'none',
          }),
        ]}
        contentFit="cover"
        accessibilityIgnoresInvertColors
        accessible={false}
        aria-hidden
      />
    </View>
  )
}

/** "175 outlets · 29 countries · 412 mentions · 2h", mentions in the accent. */
function Meta({
  card,
  accent,
  short,
}: {
  card: StoryCardModel
  accent: boolean
  short?: boolean
}) {
  const t = useTheme()
  const {t: l} = useLingui()
  const surfaces = useNewsSurfaces()
  const timeAgo = useGetTimeAgo()
  const size = short
    ? {fontSize: 12, lineHeight: 16}
    : {fontSize: 13, lineHeight: 18}
  const parts = [
    l`${plural(card.outlets, {one: '# outlet', other: '# outlets'})}`,
    ...(!short && card.countries > 0
      ? [l`${plural(card.countries, {one: '# country', other: '# countries'})}`]
      : []),
  ]
  return (
    <Text
      style={[
        size,
        accent ? {color: surfaces.accent.meta} : t.atoms.text_contrast_medium,
      ]}>
      {parts.join(' · ')}
      {' · '}
      <Text
        style={[
          size,
          a.font_semi_bold,
          {color: accent ? surfaces.accent.text : t.palette.primary_500},
        ]}>
        {l`${plural(card.mentions, {one: '# mention', other: '# mentions'})}`}
      </Text>
      {card.lastSeen ? ` · ${timeAgo(card.lastSeen, Date.now())}` : ''}
    </Text>
  )
}
