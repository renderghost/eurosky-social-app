import {Pressable} from 'react-native'
import {useNavigation} from '@react-navigation/native'

import {type NavigationProp} from '#/lib/routes/types'
import {atoms as a, useTheme, web} from '#/alf'
import {Sparkle_Stroke2_Corner0_Rounded as Sparkle} from '#/components/icons/Sparkle'
import {Text} from '#/components/Typography'
import {useNewsPreferences} from '../index'

/*
 * TEMPORARY(onboarding, EUR-778): a way into the first run for testing,
 * asked for while it is built. It clears the reader's news preferences and
 * opens the setup page. Remove it, and its use in LeftNav, before release.
 * The label is not translated because it is not meant to ship.
 */
/** Sidebar link that restarts Today's setup. Temporary, for testing. */
export function StartOnboardingLink({minimal}: {minimal: boolean}) {
  const t = useTheme()
  const navigation = useNavigation<NavigationProp>()
  const {reset} = useNewsPreferences()
  const label = 'Start onboarding (test)'
  return (
    <Pressable
      testID="startOnboardingLink"
      accessibilityRole="link"
      accessibilityLabel={label}
      accessibilityHint="Clears your news preferences and opens Today’s setup"
      onPress={() => {
        reset()
        navigation.navigate('TodaySetup')
      }}
      style={({pressed}) => [
        a.flex_row,
        a.align_center,
        a.gap_sm,
        a.mt_md,
        a.px_sm,
        a.py_xs,
        a.rounded_sm,
        {
          borderWidth: 1,
          borderStyle: 'dashed',
          borderColor: t.palette.contrast_300,
          opacity: pressed ? 0.7 : 1,
        },
        web({cursor: 'pointer'}),
      ]}>
      <Sparkle size="sm" fill={t.palette.contrast_600} />
      {!minimal && (
        <Text
          style={[a.text_sm, a.font_semi_bold, t.atoms.text_contrast_medium]}>
          {label}
        </Text>
      )}
    </Pressable>
  )
}
