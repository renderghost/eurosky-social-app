import {useState} from 'react'
import {
  ActivityIndicator,
  type LayoutChangeEvent,
  useWindowDimensions,
  View,
} from 'react-native'
import {useLingui} from '@lingui/react/macro'

import {useSetTitle} from '#/lib/hooks/useSetTitle'
import {useLanguagePrefs} from '#/state/preferences/languages'
import {useModerationOpts} from '#/state/preferences/moderation-opts'
import {usePostFeedQuery} from '#/state/queries/post-feed'
import {useProfileQuery} from '#/state/queries/profile'
import {useSession} from '#/state/session'
import {atoms as a, useTheme, web} from '#/alf'
import * as Layout from '#/components/Layout'
import {
  Section,
  SectionColumn,
  SectionHeading,
  type Slot,
  useNewsSurfaces,
} from '#/components/news/section'
import {type VideoCardData} from '#/components/news/types'
import {VideoCard} from '#/components/news/VideoCard'
import {Text} from '#/components/Typography'
import {articleModeration} from '#/features/articles/moderation'
import {useDutchThemesQuery, useThemeName} from '#/features/news/dutch/queries'
import {articlesFromPublisherFeed} from '#/features/publishers/articles'
import {publisherFeedDescriptor} from '#/features/publishers/feedDescriptor'
import {type StoryCardModel, toStoryCardModel} from '#/features/stories/card'
import {StoriesError} from '#/features/stories/components/StoriesMessage'
import {regionName} from '#/features/stories/components/StoryStats'
import {toVideoCardData} from '#/features/stories/conversation'
import {AudioCard} from '#/features/today/components/AudioCard'
import {PlaceMenu} from '#/features/today/components/PlaceMenu'
import {SportResults} from '#/features/today/components/SportResults'
import {TodayEnd} from '#/features/today/components/TodayEnd'
import {TodayStorySlot} from '#/features/today/components/TodayStorySlot'
import {TodayWelcome} from '#/features/today/components/TodayWelcome'
import {WeatherCard} from '#/features/today/components/WeatherCard'
import {editionAt, firstName} from '#/features/today/edition'
import {
  planTodayEdition,
  TODAY_TOPIC_COUNT,
  type TodaySectionId,
} from '#/features/today/plan'
import {
  type TodayListParams,
  useTodayStoryLists,
} from '#/features/today/queries'
import {
  SAMPLE_DISCUSSING,
  SAMPLE_DISCUSSING_POSITIONS,
  SAMPLE_EPISODES,
  SAMPLE_RESULTS,
  SAMPLE_WEATHER,
  SHOW_TODAY_SAMPLES,
} from '#/features/today/sample'

/** The reader's country until onboarding asks (EUR-777): Germany, for Berlin. */
const DEFAULT_COUNTRY = 'de'
/** From this page width up, the weather sits in a sidebar. */
const SIDEBAR_MIN_WIDTH = 1080
const SIDEBAR_WIDTH = 320
/** Today reads narrower than Stories, for calm. */
const TODAY_MAX_WIDTH = 1180
/** Videos in Watch. */
const WATCH_SIZE = 8
/** Stories past this point in Top stories stand in for followed ones. */
const SAMPLE_FOLLOWED_FROM = 30

/**
 * Today: what matters today, for you, in one place you can finish. A
 * morning or evening edition of sections in a fixed order, roomy on
 * purpose, ending with "You're up to date".
 */
export function TodayScreen() {
  const t = useTheme()
  const {t: l, i18n} = useLingui()
  useSetTitle(l({message: 'Today', context: 'news app navigation'}))
  const surfaces = useNewsSurfaces()
  const window = useWindowDimensions()
  const [pageWidth, setPageWidth] = useState(window.width)
  const [country, setCountry] = useState(DEFAULT_COUNTRY)
  const [now] = useState(() => new Date())
  const edition = editionAt(now)
  const {contentLanguages} = useLanguagePrefs()
  const themeName = useThemeName()

  const {currentAccount} = useSession()
  const profile = useProfileQuery({did: currentAccount?.did})
  const name = firstName(profile.data?.displayName)

  const themesQuery = useDutchThemesQuery()
  const themes = themesQuery.themes
    .filter(theme => (theme.counts.stories ?? 0) > 0)
    .sort((x, y) => (y.counts.stories ?? 0) - (x.counts.stories ?? 0))
  const sportSlug = themes.find(theme => theme.slug.includes('sport'))?.slug
  const others = themes.filter(theme => theme.slug !== sportSlug)
  const topicSlugs = others.slice(0, TODAY_TOPIC_COUNT).map(theme => theme.slug)
  /* Least covered first: the themes furthest from what usually leads. */
  const differentSlugs = others
    .slice(TODAY_TOPIC_COUNT)
    .reverse()
    .slice(0, 3)
    .map(theme => theme.slug)

  const lists: TodayListParams[] = [
    {sort: 'burst', days: 1, limit: 40},
    {sort: 'burst', country, days: 2, limit: 20},
    {sort: 'discussed', days: 1, limit: 20},
    ...(sportSlug
      ? [{sort: 'burst' as const, theme: sportSlug, days: 2, limit: 12}]
      : []),
    ...topicSlugs.map(slug => ({
      sort: 'burst' as const,
      theme: slug,
      days: 2,
      limit: 15,
    })),
    ...differentSlugs.map(slug => ({
      sort: 'burst' as const,
      theme: slug,
      days: 3,
      limit: 5,
    })),
  ]
  const stories = useTodayStoryLists(lists)
  const [top, place, discussed, ...rest] = stories.lists
  const sport = sportSlug ? rest.shift() : []
  const topicLists = rest.slice(0, topicSlugs.length)
  const differentLists = rest.slice(topicSlugs.length)

  const opts = useModerationOpts()
  const videoFeed = usePostFeedQuery(publisherFeedDescriptor('videos'))
  const videos = articlesFromPublisherFeed(
    videoFeed.data?.pages.flatMap(page => page.slices) ?? [],
  )
    .filter(article => !articleModeration(article, opts).filter)
    .map(article => toVideoCardData(article.item.post))
    .filter((video): video is VideoCardData => !!video)

  const ready = !!top && !themesQuery.isLoading
  const plan = ready
    ? planTodayEdition({
        top,
        place: place ?? [],
        country,
        topics: topicSlugs.map((slug, i) => ({
          slug,
          stories: topicLists[i] ?? [],
        })),
        followed: SHOW_TODAY_SAMPLES ? top.slice(SAMPLE_FOLLOWED_FROM) : [],
        discussed: discussed ?? [],
        sport: sport ?? [],
        different: differentSlugs.map((slug, i) => ({
          slug,
          stories: differentLists[i] ?? [],
        })),
      })
    : null

  const card = (story: Parameters<typeof toStoryCardModel>[0]) =>
    toStoryCardModel(story, contentLanguages, themeName)
  /* Sample "discussing" lines on a few cards, counted down the page. */
  let position = 0
  const discussingFor = () => {
    const at = SAMPLE_DISCUSSING_POSITIONS.indexOf(
      position++ as (typeof SAMPLE_DISCUSSING_POSITIONS)[number],
    )
    return SHOW_TODAY_SAMPLES && at >= 0 ? SAMPLE_DISCUSSING[at] : undefined
  }
  const cardsOf = (list: Parameters<typeof toStoryCardModel>[0][]) =>
    list
      .map(story => card(story))
      .filter((c): c is StoryCardModel => !!c)
      .map(c => ({card: c, discussing: discussingFor()}))

  const watch = videos.slice(0, WATCH_SIZE)
  const episodes = SHOW_TODAY_SAMPLES ? SAMPLE_EPISODES : []

  const withSidebar = pageWidth >= SIDEBAR_MIN_WIDTH
  const sectionGap = pageWidth < 600 ? 56 : pageWidth < 960 ? 80 : 96
  const weather = SHOW_TODAY_SAMPLES ? SAMPLE_WEATHER : null

  const title = (id: TodaySectionId) => {
    switch (id.kind) {
      case 'top':
        return l({message: 'Top stories', context: 'Today section'})
      case 'place':
        return regionName(id.country, i18n.locale)
      case 'topic':
        return themeName(id.slug)
      case 'followed':
        return l({message: 'Stories you follow', context: 'Today section'})
      case 'discussed':
        return l({message: 'Most discussed', context: 'Today section'})
      case 'sport':
        return l({message: 'Sport', context: 'Today section'})
      case 'different':
        return l({message: 'Something different', context: 'Today section'})
    }
  }

  const renderStory = (
    item: {card: StoryCardModel; discussing?: readonly string[]},
    slot: Slot,
  ) => (
    <TodayStorySlot
      story={item.card}
      slot={slot}
      discussing={item.discussing}
    />
  )
  const storySection = (
    id: TodaySectionId,
    list: Parameters<typeof toStoryCardModel>[0][],
    layout: React.ComponentProps<typeof Section>['layout'],
    extra: {description?: string; accentIndex?: number; heading?: boolean} = {},
  ) => {
    const items = cardsOf(list)
    if (items.length === 0) return null
    return (
      <Section
        testID={`todaySection-${id.kind}`}
        title={extra.heading === false ? undefined : title(id)}
        description={extra.description}
        layout={layout}
        items={items}
        keyExtractor={item => item.card.key}
        hasPicture={item => !!item.card.imageUrl}
        renderItem={renderStory}
        accentIndex={extra.accentIndex}
      />
    )
  }

  const blocks: {key: string; node: React.ReactNode}[] = []
  if (plan?.breaking) {
    blocks.push({
      key: 'breaking',
      node: storySection({kind: 'top'}, [plan.breaking], 'single', {
        heading: false,
        accentIndex: 0,
      }),
    })
  }
  let topicIndex = 0
  for (const section of plan?.sections ?? []) {
    const {id} = section
    if (id.kind === 'sport') {
      blocks.push({key: 'watch', node: watchSection()})
      blocks.push({key: 'listen', node: listenSection()})
    }
    switch (id.kind) {
      case 'top':
        blocks.push({
          key: 'top',
          node: storySection(id, section.stories, 'priority'),
        })
        break
      case 'place':
        blocks.push({
          key: 'place',
          node: (
            <View>
              <SectionHeading
                title={title(id)}
                description={l`News from where you live`}
                trailing={<PlaceMenu country={country} onChange={setCountry} />}
              />
              {storySection(id, section.stories, 'leadList', {heading: false})}
            </View>
          ),
        })
        break
      case 'topic':
        blocks.push({
          key: `topic-${id.slug}`,
          node: storySection(
            id,
            section.stories,
            topicIndex++ % 2 === 0 ? 'mediumRow' : 'leadList',
          ),
        })
        break
      case 'followed':
        blocks.push({
          key: 'followed',
          node: storySection(id, section.stories, 'list', {
            description: l`What’s new in the stories you’re following`,
          }),
        })
        break
      case 'discussed':
        blocks.push({
          key: 'discussed',
          node: storySection(id, section.stories, 'ranked', {
            description: l`What people are talking about today`,
          }),
        })
        break
      case 'sport':
        blocks.push({
          key: 'sport',
          node: (
            <View style={[{gap: 24}]}>
              <SectionHeading title={title(id)} />
              {SHOW_TODAY_SAMPLES && (
                <SportResults
                  groups={SAMPLE_RESULTS}
                  columns={pageWidth >= 720 ? 2 : 1}
                />
              )}
              {storySection(id, section.stories, 'mediumRow', {heading: false})}
            </View>
          ),
        })
        break
      case 'different':
        blocks.push({
          key: 'different',
          node: storySection(id, section.stories, 'single', {
            description: l`One story from outside your usual interests`,
          }),
        })
        break
    }
  }
  if (plan && !plan.sections.some(s => s.id.kind === 'sport')) {
    blocks.push({key: 'watch', node: watchSection()})
    blocks.push({key: 'listen', node: listenSection()})
  }

  function watchSection() {
    if (watch.length === 0) return null
    return (
      <Section
        testID="todaySection-watch"
        title={l({message: 'Watch', context: 'Today section: videos'})}
        layout="shelf"
        items={watch}
        keyExtractor={video => video.key}
        hasPicture={() => true}
        shelfWidthScale={video => (video.kind === 'short' ? 0.45 : 1)}
        renderItem={video => <VideoCard video={video} />}
      />
    )
  }

  /* Sample episodes until real podcast data arrives (EUR-776). */
  function listenSection() {
    if (episodes.length === 0) return null
    return (
      <Section
        testID="todaySection-listen"
        title={l({message: 'Listen', context: 'Today section: podcasts'})}
        layout="mediumRow"
        items={episodes}
        keyExtractor={episode => episode.key}
        hasPicture={() => true}
        renderItem={episode => <AudioCard episode={episode} />}
      />
    )
  }

  const main = (
    <View style={[a.flex_1, {gap: sectionGap}]}>
      <TodayWelcome
        name={name}
        edition={edition}
        now={now}
        aside={
          !withSidebar && weather ? (
            <WeatherCard weather={weather} now={now} compact />
          ) : undefined
        }
      />
      {!stories.available ? (
        <View testID="todaySignedOut" style={[a.gap_sm, {maxWidth: 560}]}>
          <Text style={[a.text_xl, a.font_bold, t.atoms.text]}>
            {l`Sign in to see today’s stories`}
          </Text>
          <Text
            style={[a.text_md, a.leading_snug, t.atoms.text_contrast_medium]}>
            {l`Today is put together from the news service, which needs an account.`}
          </Text>
        </View>
      ) : stories.allFailed ? (
        <StoriesError
          error={stories.firstError}
          onRetry={() => void stories.refetch()}
        />
      ) : !plan ? (
        <View style={[a.py_5xl, a.align_center]}>
          <ActivityIndicator color={t.atoms.text_contrast_medium.color} />
        </View>
      ) : (
        <>
          {blocks
            .filter(block => block.node != null)
            .map(block => (
              <View key={block.key}>{block.node}</View>
            ))}
          <TodayEnd edition={edition} />
        </>
      )}
    </View>
  )

  return (
    <Layout.Screen
      testID="todayScreen"
      noCenterBorders
      style={{backgroundColor: surfaces.page}}>
      <Layout.Content
        webPageScroll
        style={{backgroundColor: surfaces.page}}
        contentContainerStyle={[
          {paddingTop: pageWidth < 600 ? 32 : 56},
          a.pb_5xl,
        ]}>
        <View
          onLayout={(e: LayoutChangeEvent) =>
            setPageWidth(Math.round(e.nativeEvent.layout.width))
          }>
          <SectionColumn>
            <View
              style={[
                a.w_full,
                {
                  maxWidth:
                    TODAY_MAX_WIDTH + (withSidebar ? SIDEBAR_WIDTH + 48 : 0),
                },
                a.self_center,
                withSidebar && [a.flex_row, a.align_start, {gap: 48}],
              ]}>
              {main}
              {withSidebar && weather && (
                <View
                  style={[
                    {width: SIDEBAR_WIDTH, paddingTop: 4},
                    web({position: 'sticky', top: 24}),
                  ]}>
                  <WeatherCard weather={weather} now={now} />
                </View>
              )}
            </View>
          </SectionColumn>
        </View>
      </Layout.Content>
    </Layout.Screen>
  )
}
