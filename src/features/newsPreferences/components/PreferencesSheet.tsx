import {View} from 'react-native'
import {useLingui} from '@lingui/react/macro'

import {atoms as a, useTheme} from '#/alf'
import {Button, ButtonText} from '#/components/Button'
import * as Dialog from '#/components/Dialog'
import {Text} from '#/components/Typography'
import {useNewsPreferences} from '../index'
import {PreferencesForm} from './PreferencesForm'

/**
 * The reader's news preferences over Today, so each change shows behind the
 * sheet as soon as it is made. The same form is a page in Settings.
 */
export function PreferencesSheet({
  control,
}: {
  control: Dialog.DialogControlProps
}) {
  return (
    <Dialog.Outer control={control}>
      <Dialog.Handle />
      <PreferencesSheetInner />
    </Dialog.Outer>
  )
}

function PreferencesSheetInner() {
  const t = useTheme()
  const {t: l} = useLingui()
  const control = Dialog.useDialogContext()
  const {preferences, update} = useNewsPreferences()
  return (
    <Dialog.ScrollableInner
      label={l`What’s in your news`}
      style={[{maxWidth: 680, backgroundColor: t.palette.contrast_25}]}
      header={
        <View
          style={[
            a.flex_row,
            a.align_center,
            a.justify_between,
            a.gap_md,
            a.px_xl,
            a.pt_xl,
          ]}>
          <Text
            accessibilityRole="header"
            style={[a.text_2xl, a.font_bold, t.atoms.text]}>
            {l`What’s in your news`}
          </Text>
          <Button
            label={l`Done`}
            size="small"
            color="primary"
            onPress={() => control.close()}>
            <ButtonText>{l`Done`}</ButtonText>
          </Button>
        </View>
      }>
      <View style={[a.gap_md]}>
        <Text style={[a.text_sm, t.atoms.text_contrast_medium]}>
          {l`Changes show in your news behind this as soon as you make them. You’ll also find this in Settings, under News preferences.`}
        </Text>
        <PreferencesForm
          preferences={preferences}
          update={update}
          answered={{
            home: !!preferences.home,
            topics: preferences.topics.length > 0,
          }}
        />
      </View>
    </Dialog.ScrollableInner>
  )
}
