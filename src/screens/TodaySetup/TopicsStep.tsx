import {View} from 'react-native'
import {plural} from '@lingui/core/macro'
import {useLingui} from '@lingui/react/macro'

import {atoms as a, useBreakpoints, useTheme, web} from '#/alf'
import {Button, ButtonText} from '#/components/Button'
import {PlusLarge_Stroke2_Corner0_Rounded as Plus} from '#/components/icons/Plus'
import {useNewsSurfaces} from '#/components/news/section'
import {Text} from '#/components/Typography'
import {useDutchThemesQuery} from '#/features/news/dutch/queries'
import {type DutchTheme} from '#/features/news/dutch/types'
import {InTodayBadge} from '#/features/newsPreferences/components/InTodayBadge'
import {HoverPressable} from '#/features/newsPreferences/components/parts'
import {topicIcon} from '#/features/newsPreferences/topicIcons'
import {type NewsPreferences} from '#/features/newsPreferences/types'

/**
 * The news service's themes as big tiles, with what each covers and how
 * much of it there is today. Picking one is an event: the tile fills and an
 * “Added” badge pops in.
 */
export function TopicsStep({
  preferences,
  update,
  announce,
}: {
  preferences: NewsPreferences
  update: (change: Partial<NewsPreferences>) => void
  announce: (message: string) => void
}) {
  const t = useTheme()
  const {t: l, i18n} = useLingui()
  const surfaces = useNewsSurfaces()
  const {gtMobile} = useBreakpoints()
  /* Placeholder tiles the height of a real one, so nothing jumps. */
  const tileHeight = gtMobile ? 110 : 120
  const {
    themes: unsorted,
    isLoading,
    isError,
    error,
    refetch,
  } = useDutchThemesQuery()
  /* A to Z in the reader's language, so the list never reshuffles. */
  const themes = [...unsorted].sort((x, y) =>
    x.name.localeCompare(y.name, i18n.locale),
  )
  const {topics} = preferences
  const toggle = (theme: DutchTheme) => {
    const on = !topics.includes(theme.slug)
    update({
      topics: on
        ? [...topics, theme.slug]
        : topics.filter(s => s !== theme.slug),
    })
    announce(
      on
        ? l`${theme.name} is now a section in your news`
        : l`${theme.name} taken out of your news`,
    )
  }
  if (isLoading) {
    return (
      <View
        style={[a.gap_sm]}
        accessibilityLabel={l`Loading topics…`}
        accessibilityHint=""
        accessibilityRole="progressbar">
        {[0, 1, 2, 3, 4].map(i => (
          <View
            key={i}
            style={[
              {
                height: tileHeight,
                borderRadius: 20,
                backgroundColor: surfaces.card,
                opacity: 1 - i * 0.15,
              },
            ]}
          />
        ))}
      </View>
    )
  }
  if (themes.length === 0) {
    return (
      <View style={[a.gap_md, a.align_start]}>
        <Text style={[a.text_md, a.leading_snug, t.atoms.text_contrast_medium]}>
          {isError
            ? l`We couldn’t load the topics. Check your connection and try again, or skip this step and add topics later.`
            : l`Topics are not available right now. You can add them later.`}
        </Text>
        {/* Which step failed, for whoever is building this. */}
        {__DEV__ && error && (
          <Text style={[a.text_sm, t.atoms.text_contrast_medium]}>
            {String(error.message)}
          </Text>
        )}
        {isError && (
          <Button
            label={l`Try loading the topics again`}
            size="large"
            color="secondary"
            onPress={() => void refetch()}>
            <ButtonText>{l`Try again`}</ButtonText>
          </Button>
        )}
      </View>
    )
  }
  return (
    <View testID="todaySetupTopics" style={[a.gap_sm]}>
      {themes.map(theme => (
        <TopicTile
          key={theme.slug}
          theme={theme}
          selected={topics.includes(theme.slug)}
          onPress={() => toggle(theme)}
        />
      ))}
    </View>
  )
}

function TopicTile({
  theme,
  selected,
  onPress,
}: {
  theme: DutchTheme
  selected: boolean
  onPress: () => void
}) {
  const t = useTheme()
  const {t: l} = useLingui()
  const {gtMobile} = useBreakpoints()
  const surfaces = useNewsSurfaces()
  const Icon = topicIcon(theme)
  const stories = theme.counts.stories ?? 0
  const today =
    stories > 0
      ? plural(stories, {one: '# story today', other: '# stories today'})
      : undefined
  return (
    <HoverPressable
      testID={`todaySetupTopic-${theme.slug}`}
      accessibilityRole="checkbox"
      accessibilityState={{checked: selected}}
      accessibilityLabel={theme.name}
      accessibilityHint={
        selected
          ? l`Takes this section out of your news`
          : l`Adds a section for this topic to your news`
      }
      onPress={onPress}
      style={({hovered, pressed}) => [
        gtMobile && [a.flex_row, a.align_center, a.gap_lg],
        {
          padding: gtMobile ? 20 : 16,
          borderRadius: 20,
          borderWidth: 2,
          borderColor: selected ? t.palette.primary_500 : 'transparent',
          backgroundColor: selected
            ? surfaces.accent.surface
            : pressed
              ? surfaces.cardPressed
              : hovered
                ? surfaces.cardHover
                : surfaces.card,
          transform: [{scale: pressed ? 0.98 : 1}],
        },
        web({
          transition:
            'background-color 0.15s ease, border-color 0.15s ease, transform 0.1s ease',
        }),
      ]}>
      {gtMobile ? (
        <>
          <View
            style={[
              a.align_center,
              a.justify_center,
              a.rounded_full,
              {
                width: 48,
                height: 48,
                backgroundColor: selected
                  ? t.palette.primary_500
                  : surfaces.accent.surface,
              },
            ]}>
            <Icon
              size="lg"
              fill={selected ? t.palette.white : t.palette.primary_600}
            />
          </View>
          <View style={[a.flex_1, a.gap_xs]}>
            <Text
              style={[
                a.text_xl,
                a.font_bold,
                a.leading_tight,
                {
                  color: selected
                    ? surfaces.accent.headline
                    : t.atoms.text.color,
                },
              ]}>
              {theme.name}
            </Text>
            {theme.description ? (
              <Text
                style={[
                  a.text_md,
                  a.leading_snug,
                  {
                    color: selected
                      ? surfaces.accent.body
                      : t.atoms.text_contrast_medium.color,
                  },
                ]}>
                {theme.description}
              </Text>
            ) : null}
            {today && (
              <Text
                style={[
                  a.text_sm,
                  a.font_semi_bold,
                  {
                    color: selected
                      ? surfaces.accent.meta
                      : t.atoms.text_contrast_medium.color,
                  },
                ]}>
                {today}
              </Text>
            )}
          </View>
          <View style={[a.align_end, {minWidth: 96}]}>
            {selected ? (
              <InTodayBadge size="medium" />
            ) : (
              <View
                style={[
                  a.flex_row,
                  a.align_center,
                  a.gap_2xs,
                  a.rounded_full,
                  {
                    height: 36,
                    paddingHorizontal: 14,
                    backgroundColor: t.palette.contrast_50,
                  },
                ]}>
                <Plus size="sm" fill={t.atoms.text.color} />
                <Text style={[a.text_md, a.font_bold, t.atoms.text]}>
                  {l({message: 'Add', context: 'add a topic to your news'})}
                </Text>
              </View>
            )}
          </View>
        </>
      ) : (
        /* Phones stack the card, so the words get the full width. */
        <View style={[a.gap_sm]}>
          <View style={[a.flex_row, a.align_center, a.gap_md]}>
            <View
              style={[
                a.align_center,
                a.justify_center,
                a.rounded_full,
                {
                  width: 48,
                  height: 48,
                  backgroundColor: selected
                    ? t.palette.primary_500
                    : surfaces.accent.surface,
                },
              ]}>
              <Icon
                size="lg"
                fill={selected ? t.palette.white : t.palette.primary_600}
              />
            </View>
            <View style={[a.flex_1]}>
              <Text
                style={[
                  a.text_xl,
                  a.font_bold,
                  a.leading_tight,
                  {
                    color: selected
                      ? surfaces.accent.headline
                      : t.atoms.text.color,
                  },
                ]}>
                {theme.name}
              </Text>
            </View>
          </View>
          {theme.description ? (
            <Text
              style={[
                a.text_md,
                a.leading_snug,
                {
                  color: selected
                    ? surfaces.accent.body
                    : t.atoms.text_contrast_medium.color,
                },
              ]}>
              {theme.description}
            </Text>
          ) : null}
          {today && (
            <Text
              style={[
                a.text_sm,
                a.font_semi_bold,
                {
                  color: selected
                    ? surfaces.accent.meta
                    : t.atoms.text_contrast_medium.color,
                },
              ]}>
              {today}
            </Text>
          )}
          <View style={[a.flex_row, a.pt_xs]}>
            {selected ? (
              <InTodayBadge size="medium" />
            ) : (
              <View
                style={[
                  a.flex_row,
                  a.align_center,
                  a.gap_2xs,
                  a.rounded_full,
                  {
                    height: 36,
                    paddingHorizontal: 14,
                    backgroundColor: t.palette.contrast_50,
                  },
                ]}>
                <Plus size="sm" fill={t.atoms.text.color} />
                <Text style={[a.text_md, a.font_bold, t.atoms.text]}>
                  {l({message: 'Add', context: 'add a topic to your news'})}
                </Text>
              </View>
            )}
          </View>
        </View>
      )}
    </HoverPressable>
  )
}
