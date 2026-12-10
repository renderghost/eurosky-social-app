import {useSession} from '#/state/session'
import {account, useStorage} from '#/storage'
import {DEFAULT_NEWS_PREFERENCES, type NewsPreferences} from './types'

export * from './types'

/** Storage scope for a reader who is not signed in. */
const SIGNED_OUT = 'pwi'

/**
 * The reader's news preferences, and a way to change them. Everything that
 * reads or writes them goes through here.
 *
 * HOOK(onboarding, EUR-787): saved on this device only, per account, in
 * MMKV (`account` storage, key `newsPreferences`). To save them on the
 * account, swap the storage below for a query and mutation against private
 * account storage, keep this hook's shape, and on first load copy anything
 * found on the device to the account. See this folder's README.md.
 */
export function useNewsPreferences() {
  const {currentAccount} = useSession()
  const [stored, setStored] = useStorage(account, [
    currentAccount?.did ?? SIGNED_OUT,
    'newsPreferences',
  ])
  const preferences: NewsPreferences = {
    ...DEFAULT_NEWS_PREFERENCES,
    ...stored,
  }
  const update = (change: Partial<NewsPreferences>) => {
    setStored({...preferences, ...change})
  }
  /** Back to a new reader's preferences, so onboarding runs again. */
  const reset = () => {
    setStored({...DEFAULT_NEWS_PREFERENCES})
  }
  return {preferences, update, reset, hasSession: !!currentAccount}
}
