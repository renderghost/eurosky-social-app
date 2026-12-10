import {View} from 'react-native'
import {useLingui} from '@lingui/react/macro'

import {atoms as a, useTheme} from '#/alf'
import {type Slot} from '#/components/news/section'
import {StoryCard} from '#/components/news/StoryCard'
import {type StoryCardData} from '#/components/news/types'
import {Text} from '#/components/Typography'

/**
 * A story in its section slot. On cards with a picture it can say who you
 * follow is discussing it, as a small label over the picture's corner, so
 * the card stays one button and the signal stays light.
 */
export function TodayStorySlot({
  story,
  slot,
  discussing,
}: {
  story: StoryCardData
  slot: Slot
  /*
   * HOOK(social, EUR-762): fed with sample names today; see the discussing HOOK
   * in screens/TodayScreen.
   */
  /** First names of people you follow who are discussing it. */
  discussing?: readonly string[]
}) {
  const showSignal =
    !!discussing?.length && !!story.imageUrl && slot.size !== 'list'
  return (
    <View style={[a.flex_1]}>
      <StoryCard story={story} size={slot.size} accent={slot.accent} />
      {showSignal && <DiscussingLabel names={discussing} />}
    </View>
  )
}

function DiscussingLabel({names}: {names: readonly string[]}) {
  const t = useTheme()
  const {t: l} = useLingui()
  const [first, ...rest] = names
  const text =
    rest.length === 0
      ? l`${first} is discussing this`
      : rest.length === 1
        ? l`${first} and ${rest[0]} are discussing this`
        : l`${first} and ${rest.length} others you follow are discussing this`
  return (
    <View
      pointerEvents="none"
      style={[
        a.absolute,
        a.flex_row,
        a.align_center,
        a.gap_xs,
        a.rounded_full,
        {
          top: 12,
          left: 12,
          paddingVertical: 6,
          paddingHorizontal: 10,
          backgroundColor: t.atoms.bg.backgroundColor,
          maxWidth: '85%',
        },
      ]}>
      <View
        style={[
          a.rounded_full,
          {width: 8, height: 8, backgroundColor: t.palette.primary_500},
        ]}
      />
      <Text
        numberOfLines={1}
        style={[a.text_xs, a.font_semi_bold, t.atoms.text]}>
        {text}
      </Text>
    </View>
  )
}
