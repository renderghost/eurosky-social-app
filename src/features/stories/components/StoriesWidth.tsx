import {View} from 'react-native'

import {atoms as a, useBreakpoints} from '#/alf'

/** Stories pages cap their content at this width and centre it. */
export const STORIES_MAX_WIDTH = 1400

/** The Stories pages' content column: up to 1,400px wide, centred. */
export function StoriesWidth({children}: {children: React.ReactNode}) {
  const {gtMobile} = useBreakpoints()
  return (
    <View
      style={[
        a.w_full,
        gtMobile ? a.px_2xl : a.px_lg,
        {maxWidth: STORIES_MAX_WIDTH, alignSelf: 'center'},
      ]}>
      {children}
    </View>
  )
}
