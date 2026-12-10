import {useState} from 'react'
import {View} from 'react-native'
import {Image} from 'expo-image'
import {plural} from '@lingui/core/macro'
import {Trans, useLingui} from '@lingui/react/macro'

import {useGetTimeAgo} from '#/lib/hooks/useTimeAgo'
import {atoms as a, useBreakpoints, useTheme, web} from '#/alf'
import {Button, ButtonText} from '#/components/Button'
import {Link} from '#/components/Link'
import {OutletLogo} from '#/components/news/OutletLogo'
import {Text} from '#/components/Typography'
import {type DutchArticle, type DutchEvent} from '#/features/news/dutch/types'
import {
  type CoverageFilter,
  groupByOutlet,
  matchesFilter,
  type OutletGroup,
} from '../coverage'
import {articleHref} from '../links'
import {eventArticles} from '../storyPage'

/** Outlets an event lists before "Show more". */
const OUTLETS_SHOWN = 8

/** The whole block is one link to the article page. */
function ArticleLink({
  article,
  children,
}: {
  article: DutchArticle
  children: React.ReactElement
}) {
  return (
    <Link
      testID={`storyArticle-${article.uri}`}
      to={articleHref(article.uri)}
      label={article.title || article.uri}
      style={[a.flex_col, a.align_stretch, a.w_full, web({cursor: 'pointer'})]}>
      {children}
    </Link>
  )
}

/** "BE · EN · 3h": where, in what language, when. */
function whereWhen(
  article: Pick<DutchArticle, 'outlet' | 'lang' | 'publishedAt'>,
  timeAgo: (date: string, now: number) => string,
) {
  const country = article.outlet?.country?.toUpperCase()
  const lang = article.lang?.toUpperCase()
  return [
    country,
    /* "FR · FR" says nothing twice: the language only when it differs. */
    lang !== country ? lang : undefined,
    timeAgo(article.publishedAt, Date.now()),
  ]
    .filter(Boolean)
    .join(' · ')
}

/** Logo, outlet name in small caps, then where and when. */
function OutletLine({
  article,
  showWhen = true,
}: {
  article: DutchArticle
  showWhen?: boolean
}) {
  const t = useTheme()
  const timeAgo = useGetTimeAgo()
  return (
    <View style={[a.flex_row, a.align_center, a.gap_xs]}>
      <OutletLogo outlet={article.outlet} size={18} />
      <Text
        emoji
        numberOfLines={1}
        style={[
          a.flex_1,
          a.text_xs,
          a.leading_snug,
          t.atoms.text_contrast_medium,
        ]}>
        {article.outlet?.name && (
          <Text
            emoji
            style={[
              a.text_xs,
              a.font_semi_bold,
              t.atoms.text_contrast_high,
              {letterSpacing: 0.6, textTransform: 'uppercase'},
            ]}>
            {article.outlet.name}
          </Text>
        )}
        {showWhen && (
          <>
            {article.outlet?.name ? ' · ' : ''}
            {whereWhen(article, timeAgo)}
          </>
        )}
      </Text>
    </View>
  )
}

/** A small picture beside a row, when the article has one. */
function Thumbnail({uri}: {uri: string}) {
  const t = useTheme()
  const {gtMobile} = useBreakpoints()
  const width = gtMobile ? 112 : 80
  return (
    <View
      style={[
        a.rounded_xs,
        a.overflow_hidden,
        t.atoms.bg_contrast_50,
        {width, aspectRatio: 3 / 2},
      ]}>
      <Image
        source={{uri}}
        style={[a.flex_1]}
        contentFit="cover"
        accessibilityIgnoresInvertColors
        accessible={false}
        aria-hidden
      />
    </View>
  )
}

/**
 * One article as a row: outlet logo and name, where and when, its title and
 * a small picture when it has one. Links to the article page.
 */
export function ArticleRow({article}: {article: DutchArticle}) {
  const t = useTheme()
  return (
    <ArticleLink article={article}>
      <View
        style={[
          a.flex_row,
          a.gap_md,
          a.py_md,
          a.border_t,
          t.atoms.border_contrast_low,
        ]}>
        <View style={[a.flex_1, a.gap_xs]}>
          <OutletLine article={article} />
          <Text
            emoji
            numberOfLines={3}
            style={[a.text_md, a.font_semi_bold, a.leading_snug, t.atoms.text]}>
            {article.title || article.uri}
          </Text>
        </View>
        {article.imageUrl && <Thumbnail uri={article.imageUrl} />}
      </View>
    </ArticleLink>
  )
}

/** An outlet that ran several pieces: its name once, then each title. */
function OutletGroupRows({group}: {group: OutletGroup}) {
  const t = useTheme()
  const timeAgo = useGetTimeAgo()
  if (group.articles.length === 1) {
    return <ArticleRow article={group.articles[0]} />
  }
  const [first] = group.articles
  return (
    <View style={[a.py_md, a.gap_sm, a.border_t, t.atoms.border_contrast_low]}>
      <OutletLine article={first} showWhen={false} />
      {group.articles.map(article => (
        <ArticleLink key={article.uri} article={article}>
          <View style={[a.flex_row, a.gap_md, a.pl_xl]}>
            <View style={[a.flex_1, a.gap_2xs]}>
              <Text
                emoji
                numberOfLines={3}
                style={[
                  a.text_md,
                  a.font_semi_bold,
                  a.leading_snug,
                  t.atoms.text,
                ]}>
                {article.title || article.uri}
              </Text>
              <Text style={[a.text_xs, t.atoms.text_contrast_medium]}>
                {whereWhen({...article, outlet: null}, timeAgo)}
              </Text>
            </View>
            {article.imageUrl && <Thumbnail uri={article.imageUrl} />}
          </View>
        </ArticleLink>
      ))}
    </View>
  )
}

/**
 * The event's main article, given room: picture beside the text from tablet
 * width up, above it on phones, with its summary. No picture, no frame.
 */
function LeadArticle({article}: {article: DutchArticle}) {
  const t = useTheme()
  const {gtMobile} = useBreakpoints()
  return (
    <ArticleLink article={article}>
      <View style={[gtMobile ? a.flex_row : a.flex_col, a.gap_lg, a.w_full]}>
        {article.imageUrl && (
          <View
            style={[
              a.rounded_sm,
              a.overflow_hidden,
              t.atoms.bg_contrast_50,
              gtMobile ? {flex: 2} : a.w_full,
              {aspectRatio: 16 / 9},
            ]}>
            <Image
              source={{uri: article.imageUrl}}
              style={[a.flex_1]}
              contentFit="cover"
              accessibilityIgnoresInvertColors
              accessible={false}
              aria-hidden
            />
          </View>
        )}
        <View style={[a.gap_sm, gtMobile && {flex: 3}]}>
          <OutletLine article={article} />
          <Text
            emoji
            style={[a.text_xl, a.font_bold, a.leading_snug, t.atoms.text]}>
            {article.title || article.uri}
          </Text>
          {article.summary && (
            <Text
              emoji
              numberOfLines={4}
              style={[a.text_md, a.leading_snug, t.atoms.text_contrast_high]}>
              {article.summary}
            </Text>
          )}
        </View>
      </View>
    </ArticleLink>
  )
}

/**
 * One event of a story as a card: its day and counts, its main article with
 * picture and summary, then the other outlets, each once, the first eight
 * until "Show more". With a filter, only the matching articles; nothing
 * when none match.
 */
export function EventCoverage({
  event,
  filter = null,
}: {
  event: DutchEvent
  filter?: CoverageFilter | null
}) {
  const t = useTheme()
  const {t: l, i18n} = useLingui()
  const [expanded, setExpanded] = useState(false)
  const articles = eventArticles(event).filter(article =>
    matchesFilter(article, filter),
  )
  if (articles.length === 0) return null
  const [lead, ...rest] = articles
  const groups = groupByOutlet(rest)
  const shown = expanded ? groups : groups.slice(0, OUTLETS_SHOWN)
  const articleCount = filter
    ? articles.length
    : (event.counts?.articles ?? articles.length)
  const outletCount = filter
    ? groupByOutlet(articles).length
    : (event.counts?.outlets ?? groupByOutlet(articles).length)
  const day = i18n.date(new Date(`${event.day}T12:00:00Z`), {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  })
  const headline = event.headline || lead.title
  return (
    <View testID={`storyEvent-${event.key}`} style={[a.gap_lg]}>
      <View style={[a.gap_2xs]}>
        <Text
          style={[a.text_sm, a.font_semi_bold, t.atoms.text_contrast_medium]}>
          {day}
          {' · '}
          {l`${plural(articleCount, {one: '# article', other: '# articles'})}`}
          {' · '}
          {l`${plural(outletCount, {one: '# outlet', other: '# outlets'})}`}
        </Text>
        {headline && headline !== lead.title && (
          <Text
            emoji
            style={[a.text_lg, a.font_semi_bold, a.leading_snug, t.atoms.text]}>
            {headline}
          </Text>
        )}
      </View>
      <LeadArticle article={lead} />
      {shown.length > 0 && (
        <View>
          {shown.map(group => (
            <OutletGroupRows key={group.key} group={group} />
          ))}
        </View>
      )}
      {!expanded && groups.length > OUTLETS_SHOWN && (
        <Button
          label={l`Show all ${groups.length} outlets`}
          color="secondary"
          size="small"
          style={[a.self_start]}
          onPress={() => setExpanded(true)}>
          <ButtonText>
            <Trans>Show more</Trans>
          </ButtonText>
        </Button>
      )}
    </View>
  )
}
