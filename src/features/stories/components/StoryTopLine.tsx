import {View} from 'react-native'
import {Image} from 'expo-image'
import {useLingui} from '@lingui/react/macro'

import {atoms as a, useBreakpoints, useTheme} from '#/alf'
import {Text} from '#/components/Typography'
import {useThemeName} from '#/features/news/dutch/queries'
import {type StoryTopLine as StoryTopLineModel} from '../storyPage'

/**
 * The top of the story page: headline, picture and summary, theme and time
 * span, then its figures. Without a picture the text leads
 * on its own; no empty frame.
 */
export function StoryTopLine({
  top,
  stats,
}: {
  top: StoryTopLineModel
  /** The figures under the summary: `StoryStats`. */
  stats?: React.ReactNode
}) {
  const t = useTheme()
  const {gtMobile} = useBreakpoints()
  const {t: l, i18n} = useLingui()
  const themeName = useThemeName()
  const date = (iso: string) =>
    i18n.date(new Date(iso), {day: 'numeric', month: 'short'})
  const time = (iso: string) =>
    i18n.date(new Date(iso), {
      day: 'numeric',
      month: 'short',
      hour: 'numeric',
      minute: '2-digit',
    })
  const meta = [
    ...(top.theme ? [themeName(top.theme)] : []),
    ...(top.firstSeen
      ? [
          l({
            message: `began ${date(top.firstSeen)}`,
            comment: 'When a news story began, e.g. began 3 Dec',
          }),
        ]
      : []),
    ...(top.lastSeen
      ? [
          l({
            message: `updated ${time(top.lastSeen)}`,
            comment: 'When a news story last had a new article',
          }),
        ]
      : []),
  ]
  return (
    <View testID="storyTopLine" style={[a.gap_lg]}>
      <Text
        emoji
        accessibilityRole="header"
        style={[
          gtMobile ? a.text_5xl : a.text_3xl,
          a.font_bold,
          a.leading_tight,
          t.atoms.text,
        ]}>
        {top.headline}
      </Text>
      {meta.length > 0 && (
        <Text style={[a.text_md, a.leading_snug, t.atoms.text_contrast_medium]}>
          {meta.join(' · ')}
        </Text>
      )}
      {top.imageUrl && (
        <View
          style={[
            a.w_full,
            a.rounded_sm,
            a.overflow_hidden,
            t.atoms.bg_contrast_50,
            {aspectRatio: 16 / 9},
          ]}>
          <Image
            source={{uri: top.imageUrl}}
            style={[a.flex_1]}
            contentFit="cover"
            accessibilityIgnoresInvertColors
            accessible={false}
            aria-hidden
          />
        </View>
      )}
      {top.summary && (
        <Text
          emoji
          style={[
            gtMobile ? a.text_xl : a.text_lg,
            a.leading_snug,
            t.atoms.text,
            {maxWidth: 760},
          ]}>
          {top.summary}
        </Text>
      )}
      {stats}
    </View>
  )
}
