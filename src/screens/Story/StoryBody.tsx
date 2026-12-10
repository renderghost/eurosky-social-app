import {useState} from 'react'
import {View} from 'react-native'
import {Trans, useLingui} from '@lingui/react/macro'

import {useLanguagePrefs} from '#/state/preferences/languages'
import {atoms as a, useBreakpoints, useTheme, web} from '#/alf'
import {Button, ButtonText} from '#/components/Button'
import {OutletAvatarsProvider} from '#/components/news/OutletLogo'
import {StoryCard} from '#/components/news/StoryCard'
import {StoryHeader} from '#/components/news/StoryHeader'
import {useNewsSurfaces} from '#/components/news/surfaces'
import {Text} from '#/components/Typography'
import {useThemeName} from '#/features/news/dutch/queries'
import {
  type DutchArchivedThread,
  type DutchThread,
} from '#/features/news/dutch/types'
import {type StoryCardModel, toStoryCardModel} from '#/features/stories/card'
import {EventCoverage} from '#/features/stories/components/EventCoverage'
import {
  CardGrid,
  ListPanel,
  SectionTitle,
} from '#/features/stories/components/StorySection'
import {
  StoryStats,
  useFilterName,
} from '#/features/stories/components/StoryStats'
import {type CoverageFilter, matchesFilter} from '#/features/stories/coverage'
import {sortEventsNewestFirst} from '#/features/stories/events'
import {
  eventArticles,
  relatedStories,
  storyTimeline,
  toStoryTopLine,
} from '#/features/stories/storyPage'

/** Events shown before "Show more events". */
const EVENTS_SHOWN = 10
/** Width of the conversation column beside the story on wide screens. */
const ASIDE_WIDTH = 380
/** The main column's widest: what it gets beside the aside at full width. */
const MAIN_MAX_WIDTH = 920

/**
 * The story page's content. Wide screens: the story in the main column and
 * `aside` (the conversation) in a column that stays in view. Narrow screens:
 * one column, with `aside` straight after the top-line.
 */
export function StoryBody({
  story,
  related,
  aside,
  video,
}: {
  story: DutchThread
  /** Current stories on the same top topic; undefined while loading. */
  related: DutchThread[] | undefined
  aside?: React.ReactNode
  /** The video row; renders nothing when the posts carry no video. */
  video?: React.ReactNode
}) {
  const {gtTablet} = useBreakpoints()
  const {contentLanguages} = useLanguagePrefs()
  const themeName = useThemeName()
  const top = toStoryTopLine(story, contentLanguages)
  const timeline = storyTimeline(story.events)
  const closed = story.state === 'closed'
  const articles = story.events.flatMap(eventArticles)
  const [filter, setFilter] = useState<CoverageFilter | null>(null)

  const main = (
    <>
      {closed && <ClosedNote />}
      <StoryHeader
        story={{...top, theme: top.theme ? themeName(top.theme) : null}}
        stats={
          <StoryStats
            top={top}
            timeline={timeline}
            articles={articles}
            filter={filter}
            onFilter={setFilter}
          />
        }
      />
      {!gtTablet && aside}
      {video}
      <Coverage
        story={story}
        filter={filter}
        onClearFilter={() => setFilter(null)}
      />
      <RelatedStories
        stories={related ? relatedStories(related, story.key) : []}
      />
    </>
  )

  return (
    <OutletAvatarsProvider articles={articles}>
      {gtTablet ? (
        <View style={[a.flex_row, a.align_start, a.gap_3xl]}>
          <View style={[a.flex_1, a.gap_3xl, {maxWidth: MAIN_MAX_WIDTH}]}>
            {main}
          </View>
          {aside && (
            <View
              style={[
                {width: ASIDE_WIDTH},
                web({position: 'sticky', top: 16}),
              ]}>
              {aside}
            </View>
          )}
        </View>
      ) : (
        <View style={[a.gap_3xl]}>{main}</View>
      )}
    </OutletAvatarsProvider>
  )
}

/**
 * Coverage by event, newest first. With a filter, only the events with a
 * matching article, and a chip that says so and clears it.
 */
function Coverage({
  story,
  filter,
  onClearFilter,
}: {
  story: DutchThread
  filter: CoverageFilter | null
  onClearFilter: () => void
}) {
  const t = useTheme()
  const surfaces = useNewsSurfaces()
  const {t: l} = useLingui()
  const filterName = useFilterName()
  const [showAll, setShowAll] = useState(false)
  const events = sortEventsNewestFirst(story.events).filter(event =>
    eventArticles(event).some(article => matchesFilter(article, filter)),
  )
  const shown = showAll ? events : events.slice(0, EVENTS_SHOWN)
  if (events.length === 0 && !filter) return null
  return (
    <View testID="storyCoverage" style={[a.gap_3xl]}>
      <SectionTitle
        title={l({
          message: 'Coverage by event',
          context: 'story page section: the articles, grouped by event',
        })}
      />
      {filter && (
        <View
          style={[
            a.flex_row,
            a.align_center,
            a.flex_wrap,
            a.gap_sm,
            a.px_md,
            a.py_sm,
            a.rounded_md,
            {backgroundColor: surfaces.card},
          ]}>
          <Text style={[a.flex_1, a.text_sm, t.atoms.text]}>
            <Trans>
              Showing coverage from{' '}
              <Text style={[a.text_sm, a.font_bold, t.atoms.text]}>
                {filterName(filter)}
              </Text>
            </Trans>
          </Text>
          <Button
            testID="storyCoverageClearFilter"
            label={l`Show all coverage`}
            color="secondary"
            size="tiny"
            onPress={onClearFilter}>
            <ButtonText>
              <Trans>Show all</Trans>
            </ButtonText>
          </Button>
        </View>
      )}
      {shown.map(event => (
        <EventCoverage key={event.key} event={event} filter={filter} />
      ))}
      {!showAll && events.length > EVENTS_SHOWN && (
        <Button
          label={l`Show all ${events.length} events`}
          color="secondary"
          size="small"
          style={[a.self_start]}
          onPress={() => setShowAll(true)}>
          <ButtonText>
            <Trans>Show more events</Trans>
          </ButtonText>
        </Button>
      )}
    </View>
  )
}

/**
 * Up to six stories on the same topic: those with a picture as small cards,
 * three across (two on phones), the rest as list cards in a panel, so no
 * card shows an empty frame.
 */
function RelatedStories({stories}: {stories: DutchThread[]}) {
  const {t: l} = useLingui()
  const {gtMobile} = useBreakpoints()
  const {contentLanguages} = useLanguagePrefs()
  const themeName = useThemeName()
  const cards = stories
    .map(story => toStoryCardModel(story, contentLanguages, themeName))
    .filter((card): card is StoryCardModel => !!card)
  if (cards.length === 0) return null
  const pictured = cards.filter(card => !!card.imageUrl)
  const rest = cards.filter(card => !card.imageUrl)
  return (
    <View testID="storyRelated" style={[a.gap_lg]}>
      <SectionTitle
        title={l({
          message: 'Related stories',
          context: 'story page section: other stories on the same topic',
        })}
      />
      {pictured.length > 0 && (
        <CardGrid columns={gtMobile ? 3 : 2}>
          {pictured.map(card => (
            <StoryCard key={card.key} story={card} size="small" />
          ))}
        </CardGrid>
      )}
      <ListPanel>
        {rest.map(card => (
          <StoryCard key={card.key} story={card} size="list" />
        ))}
      </ListPanel>
    </View>
  )
}

/** A quiet note above the story. */
function StoryNoteText({children}: {children: React.ReactNode}) {
  const t = useTheme()
  return (
    <Text
      style={[
        a.px_md,
        a.py_sm,
        a.rounded_sm,
        a.self_start,
        a.text_sm,
        a.leading_snug,
        t.atoms.bg_contrast_25,
        t.atoms.text_contrast_high,
      ]}>
      {children}
    </Text>
  )
}

function ClosedNote() {
  return (
    <StoryNoteText>
      <Trans>This story is no longer developing.</Trans>
    </StoryNoteText>
  )
}

/**
 * A story the service archived: its headline and its days are left, its
 * articles and posts are not.
 */
export function ArchivedStoryBody({story}: {story: DutchArchivedThread}) {
  const t = useTheme()
  const {gtMobile} = useBreakpoints()
  const {i18n} = useLingui()
  const days = [...(story.events ?? [])].sort((x, y) =>
    x.day < y.day ? 1 : x.day > y.day ? -1 : 0,
  )
  return (
    <View testID="storyArchived" style={[a.gap_xl, {maxWidth: 760}]}>
      <StoryNoteText>
        <Trans>
          This story has been archived. Its articles and posts are no longer
          kept.
        </Trans>
      </StoryNoteText>
      {story.headline && (
        <Text
          emoji
          accessibilityRole="header"
          style={[
            gtMobile ? a.text_5xl : a.text_3xl,
            a.font_bold,
            a.leading_tight,
            t.atoms.text,
          ]}>
          {story.headline}
        </Text>
      )}
      {days.length > 0 && (
        <View>
          {days.map(event => (
            <View
              key={event.key}
              style={[
                a.py_sm,
                a.gap_2xs,
                a.border_t,
                t.atoms.border_contrast_low,
              ]}>
              <Text style={[a.text_xs, t.atoms.text_contrast_medium]}>
                {i18n.date(new Date(`${event.day}T12:00:00Z`), {
                  day: 'numeric',
                  month: 'short',
                  year: 'numeric',
                })}
              </Text>
              {event.headline && (
                <Text emoji style={[a.text_md, a.leading_snug, t.atoms.text]}>
                  {event.headline}
                </Text>
              )}
            </View>
          ))}
        </View>
      )}
    </View>
  )
}

/** The story isn't there: an unknown or mistyped key. */
export function StoryNotFound() {
  const t = useTheme()
  return (
    <View testID="storyNotFound" style={[a.py_2xl, a.gap_sm, {maxWidth: 560}]}>
      <Text style={[a.text_lg, a.font_bold, t.atoms.text]}>
        <Trans>This story isn’t available</Trans>
      </Text>
      <Text style={[a.text_md, a.leading_snug, t.atoms.text_contrast_medium]}>
        <Trans>
          It may have been merged into another story, or the link is wrong.
        </Trans>
      </Text>
    </View>
  )
}
