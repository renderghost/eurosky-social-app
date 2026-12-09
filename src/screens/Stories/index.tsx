import {View} from 'react-native'
import {Trans, useLingui} from '@lingui/react/macro'

import {useSetTitle} from '#/lib/hooks/useSetTitle'
import {atoms as a, useTheme} from '#/alf'
import * as Layout from '#/components/Layout'
import {Text} from '#/components/Typography'

/**
 * The Stories tab: the world's big stories, the same for every reader.
 * The groups land in EUR-756; until then this holds the route for the
 * navigation shell.
 */
export function StoriesScreen() {
  const t = useTheme()
  const {t: l} = useLingui()
  const title = l({
    message: 'Stories',
    context: 'news app navigation: the big news stories',
  })
  useSetTitle(title)
  return (
    <Layout.Screen testID="storiesScreen">
      <Layout.Header.Outer>
        <Layout.Header.MenuButton />
        <Layout.Header.Content>
          <Layout.Header.TitleText>{title}</Layout.Header.TitleText>
        </Layout.Header.Content>
        <Layout.Header.Slot />
      </Layout.Header.Outer>
      <Layout.Content>
        <View style={[a.p_lg]}>
          <Text style={[a.text_md, t.atoms.text_contrast_medium]}>
            <Trans>The world’s big stories will appear here.</Trans>
          </Text>
        </View>
      </Layout.Content>
    </Layout.Screen>
  )
}
