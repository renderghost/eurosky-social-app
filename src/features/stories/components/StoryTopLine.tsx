import {View} from 'react-native'
import {Image} from 'expo-image'
import {plural} from '@lingui/core/macro'
import {useLingui} from '@lingui/react/macro'

import {atoms as a, useBreakpoints, useTheme} from '#/alf'
import {Text} from '#/components/Typography'
import {useThemeName} from '#/features/news/dutch/queries'
import {
  type StoryTopLine as StoryTopLineModel,
  type TimelineDay,
} from '../storyPage'
import {StoryTimeline} from './StoryTimeline'

/**
 * The top of the story page: headline, picture and summary, theme and time
 * span, who is covering it, and its days. Without a picture the text leads
 * on its own; no empty frame.
 */
export function StoryTopLine({
  top,
  timeline,
}: {
  top: StoryTopLineModel
  timeline: TimelineDay[]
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
  const figures = [
    {
      value: top.outlets,
      label: l`${plural(top.outlets, {one: 'outlet', other: 'outlets'})}`,
    },
    {
      value: top.articles,
      label: l`${plural(top.articles, {one: 'article', other: 'articles'})}`,
    },
    {
      value: top.countries,
      label: l`${plural(top.countries, {one: 'country', other: 'countries'})}`,
    },
    {
      value: top.languages,
      label: l`${plural(top.languages, {one: 'language', other: 'languages'})}`,
    },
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
      <View
        style={[
          a.flex_row,
          a.flex_wrap,
          a.pt_md,
          a.border_t,
          t.atoms.border_contrast_low,
          {columnGap: 32, rowGap: 12},
        ]}>
        {figures.map((figure, index) => (
          <View key={index}>
            <Text
              style={[a.text_3xl, a.font_bold, a.leading_tight, t.atoms.text]}>
              {i18n.number(figure.value)}
            </Text>
            <Text style={[a.text_sm, t.atoms.text_contrast_medium]}>
              {figure.label}
            </Text>
          </View>
        ))}
      </View>
      <StoryTimeline days={timeline} />
    </View>
  )
}
