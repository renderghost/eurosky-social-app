import {View} from 'react-native'
import {useLingui} from '@lingui/react/macro'

import {useProfileQuery} from '#/state/queries/profile'
import {useSession} from '#/state/session'
import {UserAvatar} from '#/view/com/util/UserAvatar'
import {atoms as a, useBreakpoints} from '#/alf'
import * as TextField from '#/components/forms/TextField'
import {type NewsPreferences} from '#/features/newsPreferences/types'
import {firstName} from '#/features/today/edition'
import {StepHeader} from './StepHeader'

/** The reader's first name from their profile, to fill the field with. */
export function useProfileFirstName() {
  const {currentAccount} = useSession()
  const profile = useProfileQuery({did: currentAccount?.did})
  return {
    name: firstName(profile.data?.displayName) ?? '',
    avatar: profile.data?.avatar,
  }
}

/**
 * The first page: what to call the reader, filled in from their profile.
 * Nothing else, so the question and the way on are in view at once.
 */
export function NameStep({
  preferences,
  update,
  onSubmit,
}: {
  preferences: NewsPreferences
  update: (change: Partial<NewsPreferences>) => void
  onSubmit: () => void
}) {
  const {t: l} = useLingui()
  const {gtMobile} = useBreakpoints()
  const profile = useProfileFirstName()
  const name = preferences.name ?? profile.name
  return (
    <View style={[a.gap_xl]}>
      <UserAvatar
        avatar={profile.avatar}
        size={gtMobile ? 56 : 48}
        type="user"
        hideLiveBadge
      />
      <StepHeader
        title={l`What should we call you?`}
        lead={l`We greet you by name at the top of your news. Leave it empty for a plain hello.`}
      />
      <View style={[{maxWidth: 480}]}>
        <TextField.Root>
          <TextField.Input
            testID="todaySetupName"
            label={l`Your name`}
            value={name}
            onChangeText={next => update({name: next.slice(0, 40)})}
            onSubmitEditing={onSubmit}
            autoComplete="given-name"
            maxLength={40}
          />
        </TextField.Root>
      </View>
    </View>
  )
}
