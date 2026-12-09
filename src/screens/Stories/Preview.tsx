import {View} from 'react-native'

import {atoms as a, useTheme} from '#/alf'
import * as Layout from '#/components/Layout'
import {Text} from '#/components/Typography'
import {type StoryCardModel, toStoryCardModel} from '#/features/stories/card'
import {
  HeroStoryCard,
  RowStoryCard,
  StoryBand,
} from '#/features/stories/components/StoryCards'
import {PREVIEW_STORIES} from '#/features/stories/preview/fixtures'

/*
 * Dev-only design preview of the Stories components with sample data, for
 * reviewing designs without a news API session. Debug-only strings, so not
 * translated. Registered for development builds only.
 */
export function StoriesPreviewScreen() {
  const cards = PREVIEW_STORIES.map(story =>
    toStoryCardModel(story, ['en']),
  ).filter((card): card is StoryCardModel => !!card)
  const withoutImages = cards.map(card => ({...card, imageUrl: null}))
  return (
    <Layout.Screen testID="storiesPreviewScreen">
      <Layout.Content>
        <View
          style={[
            a.w_full,
            a.px_xl,
            a.py_2xl,
            a.gap_2xl,
            {maxWidth: 1400, alignSelf: 'center'},
          ]}>
          <Section title="Story cards: hero, band of two, band of three, rows">
            <HeroStoryCard card={cards[0]} />
            <StoryBand cards={cards.slice(1, 3)} size="two" />
            <StoryBand cards={cards.slice(3, 6)} size="three" />
            <View>
              {cards.slice(6).map(card => (
                <RowStoryCard key={card.key} card={card} />
              ))}
            </View>
          </Section>
          <Section title="Without images">
            <HeroStoryCard card={withoutImages[1]} />
            <StoryBand cards={withoutImages.slice(2, 4)} size="two" />
            <StoryBand cards={withoutImages.slice(4, 7)} size="three" />
            <RowStoryCard card={withoutImages[7]} />
          </Section>
        </View>
      </Layout.Content>
    </Layout.Screen>
  )
}

function Section({
  title,
  children,
}: {
  title: string
  children: React.ReactNode
}) {
  const t = useTheme()
  return (
    <View style={[a.gap_xl]}>
      <View
        style={[
          a.pt_md,
          a.border_t,
          {borderTopWidth: 2},
          t.atoms.border_contrast_high,
        ]}>
        <Text style={[a.text_lg, a.font_bold, t.atoms.text_contrast_medium]}>
          {title}
        </Text>
      </View>
      {children}
    </View>
  )
}
