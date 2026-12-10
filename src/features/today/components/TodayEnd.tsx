import {View} from 'react-native'
import {Trans, useLingui} from '@lingui/react/macro'

import {atoms as a, useBreakpoints, useTheme} from '#/alf'
import {ArrowRight_Stroke2_Corner0_Rounded as ArrowRight} from '#/components/icons/Arrow'
import {Link} from '#/components/Link'
import {useNewsSurfaces} from '#/components/news/section'
import {Text} from '#/components/Typography'
import {type Edition} from '../edition'

/**
 * The end of an edition: you're up to date, when the next one arrives, and
 * where to go deeper.
 */
export function TodayEnd({edition}: {edition: Edition}) {
  const t = useTheme()
  const {t: l, i18n} = useLingui()
  const {gtMobile} = useBreakpoints()
  const surfaces = useNewsSurfaces()
  const at = i18n.date(edition.next, {hour: 'numeric', minute: '2-digit'})
  const next =
    edition.kind === 'morning'
      ? l`The evening edition arrives at ${at}.`
      : l`The morning edition arrives at ${at}.`
  return (
    <View
      testID="todayEnd"
      style={[
        a.align_center,
        {
          borderRadius: 24,
          backgroundColor: surfaces.card,
          paddingVertical: gtMobile ? 64 : 44,
          paddingHorizontal: 24,
          gap: 12,
        },
      ]}>
      <Text
        accessibilityRole="header"
        style={[
          a.text_center,
          t.atoms.text,
          {fontWeight: '800'},
          gtMobile
            ? {fontSize: 36, lineHeight: 40, letterSpacing: -0.8}
            : {fontSize: 28, lineHeight: 32, letterSpacing: -0.5},
        ]}>
        <Trans>You’re up to date</Trans>
      </Text>
      <Text
        style={[
          a.text_center,
          a.text_md,
          a.leading_snug,
          t.atoms.text_contrast_medium,
        ]}>
        {next}
      </Text>
      <View
        style={[a.flex_row, a.flex_wrap, a.justify_center, a.gap_sm, a.pt_lg]}>
        <EndLink
          to="/stories"
          label={l`Go to Stories`}
          text={l({message: 'All stories', context: 'Today end link'})}
        />
        <EndLink
          to="/publishers"
          label={l`Go to Explore`}
          text={l({message: 'Explore outlets', context: 'Today end link'})}
        />
      </View>
    </View>
  )
}

function EndLink({to, label, text}: {to: string; label: string; text: string}) {
  const t = useTheme()
  const surfaces = useNewsSurfaces()
  return (
    <Link
      to={to}
      label={label}
      style={[
        a.flex_row,
        a.align_center,
        a.gap_xs,
        a.rounded_full,
        {minHeight: 44, paddingHorizontal: 18, backgroundColor: surfaces.page},
      ]}>
      {({hovered}) => (
        <>
          <Text style={[a.text_md, a.font_semi_bold, t.atoms.text]}>
            {text}
          </Text>
          <ArrowRight
            size="sm"
            style={[t.atoms.text, {transform: [{translateX: hovered ? 2 : 0}]}]}
          />
        </>
      )}
    </Link>
  )
}
