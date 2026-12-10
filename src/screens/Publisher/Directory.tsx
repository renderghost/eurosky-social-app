import {useState} from 'react'
import {View} from 'react-native'
import {moderateProfile, type ModerationOpts} from '@bsky/sdk/moderation'
import {Trans, useLingui} from '@lingui/react/macro'

import {useInfiniteScroll} from '#/lib/hooks/useInfiniteScroll'
import {useSetTitle} from '#/lib/hooks/useSetTitle'
import {deviceLocales} from '#/locale/deviceLocales'
import {codeToLanguageName, regionName} from '#/locale/helpers'
import {useModerationOpts} from '#/state/preferences/moderation-opts'
import {useProfilesBatchQueries} from '#/state/queries/profile'
import {atoms as a, useBreakpoints, useTheme} from '#/alf'
import {Button, ButtonText} from '#/components/Button'
import {SearchInput} from '#/components/forms/SearchInput'
import * as Layout from '#/components/Layout'
import {Loader} from '#/components/Loader'
import {countryFlag, PublicationCard} from '#/components/news/PublicationCard'
import {
  type CoverSize,
  Section,
  SectionStack,
  useNewsSurfaces,
} from '#/components/news/section'
import * as Select from '#/components/Select'
import {Text} from '#/components/Typography'
import {IS_NATIVE} from '#/env'
import {useThemeName} from '#/features/news/dutch/queries'
import {
  byFollowers,
  type ExploreGroup,
  type ExploreSection,
  exploreSections,
  matchesSearch,
} from '#/features/publishers/explore'
import {PublisherFollowButton} from '#/features/publishers/FollowButton'
import {publisherProfileBatches} from '#/features/publishers/profiles'
import {
  type Publisher,
  usePublisherRegistry,
} from '#/features/publishers/registry'
import {type app} from '#/lexicons'

/** Cards in the all-publishers grid at first, and added near its end. */
const PAGE_SIZE = 24
const ALL = 'all'

type Profile = app.bsky.actor.defs.ProfileViewDetailed

/** Blocked either way, or hidden by the reader's moderation settings. */
function isHidden(profile: Profile, opts: ModerationOpts) {
  return (
    !!profile.viewer?.blocking ||
    !!profile.viewer?.blockedBy ||
    !!profile.viewer?.blockingByList ||
    moderateProfile(profile, opts).ui('profileView').filter
  )
}

/**
 * Explore: every publisher as a publication cover, to find new ones to
 * follow and to see who publishes where, in which language. Sections group
 * them by facts (see `exploreSections`), then every publisher follows in a
 * grid. Search and the language and country filters narrow the whole page.
 * Profiles load for every publisher, as Following's do, so the page can
 * order by followers; they share Following's cache.
 */
export function PublisherDirectoryScreen() {
  const {t: l, i18n} = useLingui()
  const surfaces = useNewsSurfaces()
  /* The page's width: two small sections sit side by side from 960px. */
  const [pageWidth, setPageWidth] = useState(0)
  const roomy = pageWidth >= 960
  useSetTitle(l({message: 'Explore', context: 'news app navigation'}))
  const registry = usePublisherRegistry()
  const opts = useModerationOpts()
  const themeName = useThemeName()
  const [query, setQuery] = useState('')
  const [language, setLanguage] = useState(ALL)
  const [country, setCountry] = useState(ALL)
  const [count, setCount] = useState(PAGE_SIZE)
  /* Native: a page was added and the list has not reported its new height. */
  const [adding, setAdding] = useState(false)

  /*
   * HOOK(outlets, EUR-797): every publisher profile is loaded just to read
   * follower counts for ranking. Replace with counts from the news service.
   */
  const {profiles, isError, refetch} = useProfilesBatchQueries({
    batches: registry.pending ? [] : publisherProfileBatches(registry),
  })
  const profileByDid = new Map<string, Profile>(
    profiles.map(profile => [profile.did, profile]),
  )
  const visible = registry.publishers.filter(publisher => {
    const profile = profileByDid.get(publisher.did)
    return !profile || !opts || !isHidden(profile, opts)
  })
  const followers = new Map<string, number>(
    profiles.flatMap(profile =>
      profile.followersCount != null
        ? [[profile.did, profile.followersCount] as const]
        : [],
    ),
  )

  const languages = [...new Set(visible.flatMap(p => p.language ?? []))]
    .map(code => ({value: code, label: codeToLanguageName(code, i18n.locale)}))
    .sort((x, y) => x.label.localeCompare(y.label, i18n.locale))
  const countries = [
    ...new Set(visible.flatMap(p => p.country?.toLowerCase() ?? [])),
  ]
    .map(code => ({
      value: code,
      label: regionName(code.toUpperCase(), i18n.locale),
    }))
    .sort((x, y) => x.label.localeCompare(y.label, i18n.locale))
  /* A choice the registry no longer has (back on the bundled list) shows all. */
  const activeLanguage = languages.some(item => item.value === language)
    ? language
    : ALL
  const activeCountry = countries.some(item => item.value === country)
    ? country
    : ALL
  const matching = visible.filter(
    publisher =>
      (activeLanguage === ALL || publisher.language === activeLanguage) &&
      (activeCountry === ALL ||
        publisher.country?.toLowerCase() === activeCountry) &&
      matchesSearch(publisher, query),
  )
  const searching = query.trim().length > 0
  const sections = searching
    ? []
    : exploreSections({
        publishers: matching,
        followers,
        /*
         * HOOK(onboarding, EUR-790): country and language come from the device.
         * Use the reader's chosen countries, languages and topics (EUR-777,
         * EUR-781, EUR-782).
         */
        country: deviceLocales[0]?.regionCode ?? undefined,
        language: i18n.locale.split('-')[0],
        filtered: {
          country: activeCountry !== ALL,
          language: activeLanguage !== ALL,
        },
      })
  const everyone = byFollowers(matching, followers)
  const shown = registry.pending ? [] : everyone.slice(0, count)
  const restart = () => {
    setCount(PAGE_SIZE)
    setAdding(false)
  }

  const {sentinel, ...scroll} = useInfiniteScroll({
    hasNextPage: shown.length < everyone.length,
    /*
     * Adding a page is synchronous, but on native the scroll metrics are stale
     * until the list reports its new height; asking again before that would
     * run through the whole registry. On web the hook measures the DOM itself.
     */
    isFetchingNextPage: adding,
    isError: false,
    fetchNextPage: () => {
      if (IS_NATIVE) setAdding(true)
      setCount(current => current + PAGE_SIZE)
      return Promise.resolve()
    },
  })

  const title = (group: ExploreGroup) => {
    switch (group.type) {
      case 'mostFollowed':
        return l({
          message: 'Most followed',
          comment: 'Explore section: publishers with the most followers',
        })
      case 'country':
        return `${countryFlag(group.country)} ${regionName(
          group.country.toUpperCase(),
          i18n.locale,
        )}`
      case 'language': {
        const name = codeToLanguageName(group.language, i18n.locale)
        return l({
          message: `In ${name}`,
          comment: 'Explore section: publishers writing in this language',
        })
      }
      /*
       * HOOK(outlets, EUR-798): the outlet type is shown as the API's raw
       * English word. Replace with translated names from a fixed list.
       */
      case 'kind':
        return group.kind.charAt(0).toLocaleUpperCase() + group.kind.slice(1)
      case 'theme': {
        const name = themeName(group.theme)
        return l({
          message: `Covering ${name}`,
          comment:
            'Explore section: publishers with current stories on this topic',
        })
      }
    }
  }

  const card = (publisher: Publisher, size: CoverSize) => {
    const profile = profileByDid.get(publisher.did)
    const pictures =
      profile && opts && !moderateProfile(profile, opts).ui('avatar').blur
    return (
      <PublicationCard
        testID="publisherCard"
        size={size}
        publication={{
          key: publisher.id,
          href: `/publisher/${encodeURIComponent(publisher.id)}`,
          name: publisher.name,
          avatar: pictures ? profile.avatar : undefined,
          banner: pictures ? profile.banner : undefined,
          country: publisher.country,
          language: publisher.language,
          followers: profile?.followersCount,
        }}
        follow={
          profile && opts ? (
            <PublisherFollowButton
              profile={profile}
              moderationOpts={opts}
              compact={size === 'small'}
              name={publisher.name}
            />
          ) : undefined
        }
      />
    )
  }

  const section = (s: ExploreSection) => (
    <Section
      key={s.key}
      testID={`exploreSection-${s.key}`}
      title={title(s.group)}
      layout="coverRow"
      coverSize={s.size}
      items={s.publishers}
      keyExtractor={publisher => publisher.id}
      hasPicture={() => true}
      renderItem={(publisher, slot) =>
        card(publisher, slot.size === 'list' ? s.size : slot.size)
      }
    />
  )

  return (
    <Layout.Screen
      testID="publisherDirectoryScreen"
      noCenterBorders
      style={{backgroundColor: surfaces.page}}>
      <Layout.Header.Outer>
        <Layout.Header.BackButton />
        <Layout.Header.Content>
          <Layout.Header.TitleText>
            <Trans context="news app navigation">Explore</Trans>
          </Layout.Header.TitleText>
        </Layout.Header.Content>
        <Layout.Header.Slot />
      </Layout.Header.Outer>
      <Layout.Content
        webPageScroll
        testID="publisherDirectoryScroll"
        {...scroll}
        onContentSizeChange={(width, height) => {
          /* Native only; the web hook watches a sentinel instead. */
          const measure: {
            onContentSizeChange?: (width: number, height: number) => void
          } = scroll
          measure.onContentSizeChange?.(width, height)
          setAdding(false)
        }}
        style={{backgroundColor: surfaces.page}}
        contentContainerStyle={[a.pt_lg, a.pb_4xl]}>
        <View onLayout={e => setPageWidth(e.nativeEvent.layout.width)}>
          <SectionStack testID="publisherDirectoryList">
            <Filters
              query={query}
              onQuery={value => {
                setQuery(value)
                restart()
              }}
              languages={languages}
              language={activeLanguage}
              onLanguage={value => {
                setLanguage(value)
                restart()
              }}
              countries={countries}
              country={activeCountry}
              onCountry={value => {
                setCountry(value)
                restart()
              }}
            />
            {isError && (
              <View style={[a.align_center, a.gap_md]}>
                <Text>
                  <Trans>Couldn’t load publishers.</Trans>
                </Text>
                <Button
                  label={l`Try again`}
                  color="secondary"
                  size="small"
                  onPress={refetch}>
                  <ButtonText>
                    <Trans>Try again</Trans>
                  </ButtonText>
                </Button>
              </View>
            )}
            {registry.pending ? (
              <View style={[a.p_lg, a.align_center]}>
                <Loader size="lg" />
              </View>
            ) : (
              <>
                {pairSmall(sections).map(row =>
                  row.length === 2 && roomy ? (
                    <View
                      key={row.map(s => s.key).join('+')}
                      style={[a.flex_row, {gap: 32}]}>
                      {row.map(s => (
                        <View key={s.key} style={[a.flex_1]}>
                          {section(s)}
                        </View>
                      ))}
                    </View>
                  ) : (
                    row.map(section)
                  ),
                )}
                {shown.length > 0 ? (
                  <Section
                    testID="exploreSection-all"
                    title={
                      searching
                        ? l({
                            message: 'Results',
                            comment: 'Explore: publishers matching a search',
                          })
                        : l({
                            message: 'All publishers',
                            comment: 'Explore: every publisher, in a grid',
                          })
                    }
                    layout="coverGrid"
                    coverSize={roomy ? 'large' : 'medium'}
                    items={shown}
                    keyExtractor={publisher => publisher.id}
                    hasPicture={() => true}
                    renderItem={(publisher, slot) =>
                      card(
                        publisher,
                        slot.size === 'list' ? 'medium' : slot.size,
                      )
                    }
                  />
                ) : (
                  <Text
                    style={[a.text_md, a.text_center, a.py_2xl]}
                    testID="exploreEmpty">
                    <Trans>No publishers match.</Trans>
                  </Text>
                )}
              </>
            )}
          </SectionStack>
        </View>
        {sentinel}
      </Layout.Content>
    </Layout.Screen>
  )
}

/**
 * Sections in rows: two small sections side by side where there is room,
 * each other section alone.
 */
function pairSmall(sections: ExploreSection[]): ExploreSection[][] {
  const rows: ExploreSection[][] = []
  for (const s of sections) {
    const last = rows.at(-1)
    if (s.size === 'small' && last?.length === 1 && last[0].size === 'small') {
      last.push(s)
    } else {
      rows.push([s])
    }
  }
  return rows
}

type Option = {value: string; label: string}

/** Search, then language and country, narrowing the whole page. */
function Filters({
  query,
  onQuery,
  languages,
  language,
  onLanguage,
  countries,
  country,
  onCountry,
}: {
  query: string
  onQuery: (value: string) => void
  languages: Option[]
  language: string
  onLanguage: (value: string) => void
  countries: Option[]
  country: string
  onCountry: (value: string) => void
}) {
  const {t: l} = useLingui()
  const {gtMobile} = useBreakpoints()
  return (
    <View
      style={[gtMobile ? [a.flex_row, a.align_center] : a.flex_col, a.gap_sm]}>
      <View style={[gtMobile ? {flex: 1, maxWidth: 420} : a.w_full]}>
        <SearchInput
          testID="exploreSearch"
          label={l`Search publishers`}
          placeholder={l`Search publishers`}
          value={query}
          onChangeText={onQuery}
          onClearText={() => onQuery('')}
        />
      </View>
      <View style={[a.flex_row, a.flex_wrap, a.gap_sm]}>
        {languages.length > 1 && (
          <FilterSelect
            label={l`Filter by language`}
            allLabel={l`All languages`}
            items={languages}
            value={language}
            onChange={onLanguage}
          />
        )}
        {countries.length > 1 && (
          <FilterSelect
            label={l`Filter by country`}
            allLabel={l`All countries`}
            items={countries}
            value={country}
            onChange={onCountry}
          />
        )}
      </View>
    </View>
  )
}

function FilterSelect({
  label,
  allLabel,
  items,
  value,
  onChange,
}: {
  label: string
  allLabel: string
  items: Option[]
  value: string
  onChange: (value: string) => void
}) {
  const t = useTheme()
  return (
    <Select.Root value={value} onValueChange={onChange}>
      <Select.Trigger label={label}>
        <Select.ValueText style={[t.atoms.text]} />
        <Select.Icon />
      </Select.Trigger>
      <Select.Content
        label={label}
        renderItem={({label: text, value: itemValue}) => (
          <Select.Item value={itemValue} label={text}>
            <Select.ItemIndicator />
            <Select.ItemText>{text}</Select.ItemText>
          </Select.Item>
        )}
        items={[{value: ALL, label: allLabel}, ...items]}
      />
    </Select.Root>
  )
}
