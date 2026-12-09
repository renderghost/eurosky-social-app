import {useState} from 'react'
import {Pressable, View} from 'react-native'
import {plural} from '@lingui/core/macro'
import {useLingui} from '@lingui/react/macro'

import {atoms as a, useTheme} from '#/alf'
import {Text} from '#/components/Typography'
import {type TimelineDay} from '../storyPage'

/** Height of the tallest bar. */
const CHART_HEIGHT = 56

/**
 * The story's articles day by day, as a row of thin bars on one baseline.
 * Hovering or pressing a bar reads out its day; otherwise the busiest day is
 * read out, so the figure never depends on hover alone.
 */
export function StoryTimeline({days}: {days: TimelineDay[]}) {
  const t = useTheme()
  const {t: l, i18n} = useLingui()
  const [active, setActive] = useState<number | null>(null)
  if (days.length < 2) return null

  const max = Math.max(1, ...days.map(day => day.articles))
  const busiest = days.reduce(
    (best, day, index) => (day.articles > days[best].articles ? index : best),
    0,
  )
  const shown = days[active ?? busiest]
  const formatDay = (day: string) =>
    i18n.date(new Date(`${day}T12:00:00Z`), {day: 'numeric', month: 'short'})
  const articles = (count: number) =>
    l`${plural(count, {one: '# article', other: '# articles'})}`

  return (
    <View
      testID="storyTimeline"
      style={[a.gap_xs]}
      accessible
      accessibilityLabel={l({
        message: `Articles per day from ${formatDay(days[0].day)} to ${formatDay(days[days.length - 1].day)}. Busiest day ${formatDay(days[busiest].day)}, ${articles(days[busiest].articles)}.`,
        comment: 'Screen reader summary of a story’s day-by-day timeline chart',
      })}
      accessibilityHint="">
      <Text style={[a.text_sm, a.leading_snug, t.atoms.text_contrast_medium]}>
        {formatDay(shown.day)}
        {' · '}
        <Text style={[a.text_sm, a.font_semi_bold, t.atoms.text]}>
          {articles(shown.articles)}
        </Text>
      </Text>
      <View
        style={[
          a.flex_row,
          a.align_end,
          a.border_b,
          t.atoms.border_contrast_medium,
          {height: CHART_HEIGHT, gap: 2},
        ]}
        onPointerLeave={() => setActive(null)}>
        {days.map((day, index) => (
          <Pressable
            key={day.day}
            accessible={false}
            onHoverIn={() => setActive(index)}
            onPressIn={() => setActive(index)}
            style={[a.flex_1, a.h_full, a.justify_end]}>
            {day.articles > 0 && (
              <View
                style={[
                  {
                    height: Math.max(4, (day.articles / max) * CHART_HEIGHT),
                    borderTopLeftRadius: 4,
                    borderTopRightRadius: 4,
                    backgroundColor:
                      index === (active ?? busiest)
                        ? t.palette.primary_600
                        : t.palette.primary_400,
                  },
                ]}
              />
            )}
          </Pressable>
        ))}
      </View>
      <View style={[a.flex_row, a.justify_between]}>
        <Text style={[a.text_xs, t.atoms.text_contrast_medium]}>
          {formatDay(days[0].day)}
        </Text>
        <Text style={[a.text_xs, t.atoms.text_contrast_medium]}>
          {formatDay(days[days.length - 1].day)}
        </Text>
      </View>
    </View>
  )
}
