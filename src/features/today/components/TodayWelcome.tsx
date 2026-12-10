import {View} from 'react-native'
import {useLingui} from '@lingui/react/macro'

import {atoms as a, useBreakpoints, useTheme} from '#/alf'
import {Text} from '#/components/Typography'
import {type Edition} from '../edition'
import {ChangeTodayButton} from './ChangeTodayButton'

/**
 * The top of Today: a greeting by name, then the date and which edition
 * this is. Calm and large, with plenty of room under it.
 */
export function TodayWelcome({
  name,
  edition,
  now,
  aside,
  welcome,
  onChangeToday,
}: {
  /** The reader's first name; the greeting stands alone without one. */
  name?: string
  edition: Edition
  now: Date
  /** Shown under the greeting on phones, such as the weather. */
  aside?: React.ReactNode
  /**
   * On the first visit after onboarding: what Today is built from. The
   * greeting becomes a welcome that explains Today.
   */
  welcome?: string
  /** Opens the reader's news preferences. */
  onChangeToday?: () => void
}) {
  const t = useTheme()
  const {t: l, i18n} = useLingui()
  const {gtMobile} = useBreakpoints()
  const greeting =
    edition.dayPart === 'morning'
      ? name
        ? l`Good morning, ${name}`
        : l`Good morning`
      : edition.dayPart === 'afternoon'
        ? name
          ? l`Good afternoon, ${name}`
          : l`Good afternoon`
        : name
          ? l`Good evening, ${name}`
          : l`Good evening`
  const editionName =
    edition.kind === 'morning'
      ? l({message: 'Morning edition', context: 'Today page edition'})
      : l({message: 'Evening edition', context: 'Today page edition'})
  const date = i18n.date(now, {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  })
  const headline = welcome
    ? name
      ? l`Welcome, ${name}`
      : l`Welcome`
    : greeting
  return (
    <View testID="todayWelcome" style={[{gap: gtMobile ? 14 : 10}]}>
      <View style={[a.flex_row, a.align_center, a.justify_between, a.gap_md]}>
        <Text
          style={[
            a.flex_1,
            a.text_md,
            a.font_medium,
            t.atoms.text_contrast_medium,
            {letterSpacing: 0.1},
          ]}>
          {`${date} · ${editionName}`}
        </Text>
        {!welcome && onChangeToday && (
          <ChangeTodayButton onPress={onChangeToday} />
        )}
      </View>
      <Text
        emoji
        accessibilityRole="header"
        style={[
          t.atoms.text,
          {fontWeight: '800'},
          gtMobile
            ? {fontSize: 56, lineHeight: 60, letterSpacing: -1.6}
            : {fontSize: 38, lineHeight: 42, letterSpacing: -1},
        ]}>
        {headline}
      </Text>
      {welcome && (
        <View testID="todayFirstWelcome" style={[a.gap_lg, {maxWidth: 640}]}>
          <Text
            style={[
              gtMobile ? a.text_lg : a.text_md,
              a.leading_snug,
              t.atoms.text_contrast_high,
            ]}>
            {welcome}
          </Text>
          {onChangeToday && (
            <View style={[a.flex_row]}>
              <ChangeTodayButton onPress={onChangeToday} prominent />
            </View>
          )}
        </View>
      )}
      {aside && <View style={[a.pt_md]}>{aside}</View>}
    </View>
  )
}
