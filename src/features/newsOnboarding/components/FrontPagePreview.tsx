import {ScrollView, View} from 'react-native'
import Animated, {FadeInDown, useReducedMotion} from 'react-native-reanimated'
import {plural} from '@lingui/core/macro'
import {useLingui} from '@lingui/react/macro'

import {atoms as a, useTheme} from '#/alf'
import {Text} from '#/components/Typography'
import {CELL_PADDING} from '#/features/newsCards/FrontPage/BoxGrid'
import {NewsCard} from '#/features/newsCards/NewsCard'
import {NewsCardPreviewProvider} from '#/features/newsCards/preview'
import {toPostArticle} from '../data/stories'
import {topicByCode} from '../data/topics'
import {type FrontPageBlock} from '../logic/frontPage'
import {CellGrid} from './CellGrid'
import {usePreviewOnly} from './previewOnly'

/**
 * The topic step's front page, beside the topic list: empty until a topic is
 * picked, then one block per topic, the newest on top. Blocks never change
 * once shown; they only arrive or leave with their topic.
 */
export function FrontPagePreview({
  blocks,
  labelLanguage,
}: {
  blocks: readonly FrontPageBlock[]
  labelLanguage: 'en' | 'de'
}) {
  const t = useTheme()
  const {t: l} = useLingui()
  const preview = usePreviewOnly()
  const reducedMotion = useReducedMotion()
  const total = blocks.reduce((sum, block) => sum + block.stories.length, 0)

  return (
    <View testID="frontPagePreview">
      <View style={[a.gap_2xs, a.pb_md]}>
        <Text accessibilityRole="header" style={[a.text_xl, a.font_bold]}>
          {l`Your front page`}
        </Text>
        <Text
          accessibilityLiveRegion="polite"
          style={[a.text_sm, t.atoms.text_contrast_medium]}>
          {total
            ? plural(total, {one: '# story so far', other: '# stories so far'})
            : l`Pick a topic and its stories land here.`}
        </Text>
      </View>
      {blocks.length === 0 ? (
        <EmptyFrontPage />
      ) : (
        <NewsCardPreviewProvider value={preview}>
          {[...blocks].reverse().map(block => {
            const topic = topicByCode(block.topic)
            return (
              <Animated.View
                key={block.topic}
                entering={reducedMotion ? undefined : FadeInDown.duration(300)}>
                <BlockHeading
                  title={topic ? topic.shortLabel[labelLanguage] : ''}
                  count={block.stories.length}
                />
                <StoryBlock block={block} labelLanguage={labelLanguage} />
              </Animated.View>
            )
          })}
        </NewsCardPreviewProvider>
      )}
    </View>
  )
}

function BlockHeading({title, count}: {title: string; count: number}) {
  const t = useTheme()
  return (
    <View
      style={[
        a.flex_row,
        a.align_end,
        a.justify_between,
        a.gap_md,
        a.pt_lg,
        a.pb_sm,
      ]}>
      <Text accessibilityRole="header" style={[a.text_lg, a.font_bold]}>
        {title}
      </Text>
      <Text
        style={[a.text_xs, a.font_semi_bold, {color: t.palette.primary_500}]}>
        {plural(count, {one: '+# story', other: '+# stories'})}
      </Text>
    </View>
  )
}

function StoryBlock({
  block,
  labelLanguage,
}: {
  block: FrontPageBlock
  labelLanguage: 'en' | 'de'
}) {
  return (
    <CellGrid
      items={block.stories}
      columns={1}
      renderItem={story => (
        <NewsCard
          article={toPostArticle(story, labelLanguage)}
          size="compact"
        />
      )}
    />
  )
}

/** Quiet placeholder rows in a block's shape, waiting for a first topic. */
function EmptyFrontPage() {
  const t = useTheme()
  return (
    <View
      testID="frontPageEmpty"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[a.border, t.atoms.border_contrast_low]}>
      {[0, 1, 2].map(row => (
        <View
          key={row}
          style={[
            a.flex_row,
            a.gap_md,
            {padding: CELL_PADDING},
            row > 0 && [a.border_t, t.atoms.border_contrast_low],
          ]}>
          <View style={[a.flex_1, a.gap_sm]}>
            <View
              style={[{height: 12, width: '40%'}, t.atoms.bg_contrast_50]}
            />
            <View
              style={[{height: 14, width: '95%'}, t.atoms.bg_contrast_50]}
            />
            <View
              style={[{height: 14, width: '70%'}, t.atoms.bg_contrast_50]}
            />
          </View>
          <View style={[{width: 72, height: 54}, t.atoms.bg_contrast_50]} />
        </View>
      ))}
    </View>
  )
}

/**
 * On narrow screens: a picked topic's stories in a row right under it, so
 * the payoff shows where the tap happened.
 */
export function StoryStrip({
  block,
  labelLanguage,
}: {
  block: FrontPageBlock
  labelLanguage: 'en' | 'de'
}) {
  const t = useTheme()
  const preview = usePreviewOnly()
  return (
    <NewsCardPreviewProvider value={preview}>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={[a.border_t, t.atoms.border_contrast_low]}>
        {block.stories.map((story, i) => (
          <View
            key={story.id}
            style={[
              {width: 260, padding: CELL_PADDING},
              i < block.stories.length - 1 && [
                a.border_r,
                t.atoms.border_contrast_low,
              ],
            ]}>
            <NewsCard
              article={toPostArticle(story, labelLanguage)}
              size="compact"
            />
          </View>
        ))}
      </ScrollView>
    </NewsCardPreviewProvider>
  )
}
