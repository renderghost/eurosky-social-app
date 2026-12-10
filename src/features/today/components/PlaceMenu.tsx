import {Pressable} from 'react-native'
import {useLingui} from '@lingui/react/macro'

import {atoms as a, useTheme} from '#/alf'
import {ChevronBottom_Stroke2_Corner0_Rounded as ChevronDown} from '#/components/icons/Chevron'
import {PinLocation_Stroke2_Corner0_Rounded as PinIcon} from '#/components/icons/Pin'
import * as Menu from '#/components/Menu'
import {useNewsSurfaces} from '#/components/news/section'
import {Text} from '#/components/Typography'
import {regionName} from '#/features/stories/components/StoryStats'

/*
 * HOOK(onboarding, EUR-777): fixed list, and the pick is not saved. Replace
 * with the countries the news service covers (for example from /api/outlets)
 * and save the choice to account preferences (EUR-786, EUR-787).
 */
/** Countries the reader can pick until onboarding asks (EUR-777). */
export const TODAY_COUNTRIES = [
  'at',
  'be',
  'ch',
  'cz',
  'de',
  'dk',
  'es',
  'fi',
  'fr',
  'gb',
  'ie',
  'it',
  'nl',
  'no',
  'pl',
  'pt',
  'se',
] as const

/**
 * The reader's country, as a pill that opens a list. A stand-in for the
 * place onboarding and preferences will ask for.
 */
export function PlaceMenu({
  country,
  onChange,
}: {
  country: string
  onChange: (country: string) => void
}) {
  const t = useTheme()
  const {t: l, i18n} = useLingui()
  const surfaces = useNewsSurfaces()
  const name = (code: string) => regionName(code, i18n.locale)
  const sorted = [...TODAY_COUNTRIES].sort((x, y) =>
    name(x).localeCompare(name(y), i18n.locale),
  )
  return (
    <Menu.Root>
      <Menu.Trigger label={l`Change your place, now ${name(country)}`}>
        {({props, state}) => (
          <Pressable
            {...props}
            testID="todayPlaceMenu"
            style={[
              a.flex_row,
              a.align_center,
              a.gap_xs,
              a.rounded_full,
              {
                minHeight: 40,
                paddingHorizontal: 14,
                backgroundColor:
                  state.hovered || state.pressed
                    ? surfaces.cardHover
                    : surfaces.card,
              },
            ]}>
            <PinIcon size="sm" style={t.atoms.text_contrast_medium} />
            <Text style={[a.text_sm, a.font_semi_bold, t.atoms.text]}>
              {name(country)}
            </Text>
            <ChevronDown size="xs" style={t.atoms.text_contrast_medium} />
          </Pressable>
        )}
      </Menu.Trigger>
      <Menu.Outer showCancel>
        <Menu.Group>
          {sorted.map(code => (
            <Menu.Item
              key={code}
              label={name(code)}
              onPress={() => onChange(code)}>
              <Menu.ItemText>{name(code)}</Menu.ItemText>
              <Menu.ItemRadio selected={code === country} />
            </Menu.Item>
          ))}
        </Menu.Group>
      </Menu.Outer>
    </Menu.Root>
  )
}
