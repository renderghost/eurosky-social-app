import {useState} from 'react'
import {View} from 'react-native'
import {plural} from '@lingui/core/macro'
import {Trans, useLingui} from '@lingui/react/macro'

import {useGetTimeAgo} from '#/lib/hooks/useTimeAgo'
import {atoms as a, useTheme, web} from '#/alf'
import {Button, ButtonText} from '#/components/Button'
import {Link} from '#/components/Link'
import {Text} from '#/components/Typography'
import {type DutchArticle, type DutchEvent} from '#/features/news/dutch/types'
import {EVENT_ARTICLES_SHOWN, eventArticles} from '../storyPage'

/** The in-app article page for an article address. */
export function articleHref(uri: string) {
  return `/article?url=${encodeURIComponent(uri)}`
}

/** "Reuters · GB · EN · 2h": who, where, in what language, when. */
function ArticleMeta({article}: {article: DutchArticle}) {
  const t = useTheme()
  const timeAgo = useGetTimeAgo()
  const parts = [
    article.outlet?.country?.toUpperCase(),
    article.lang?.toUpperCase(),
    timeAgo(article.publishedAt, Date.now()),
  ].filter(Boolean)
  return (
    <Text
      emoji
      numberOfLines={1}
      style={[a.text_xs, a.leading_snug, t.atoms.text_contrast_medium]}>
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
      {article.outlet?.name ? ' · ' : ''}
      {parts.join(' · ')}
    </Text>
  )
}

/** One article of an event: a link to its article page. */
function ArticleRow({article}: {article: DutchArticle}) {
  const t = useTheme()
  const title = article.title || article.uri
  return (
    <Link
      testID={`storyArticle-${article.uri}`}
      to={articleHref(article.uri)}
      label={title}
      style={[a.flex_col, a.align_stretch, a.w_full, web({cursor: 'pointer'})]}>
      <View
        style={[a.py_md, a.gap_2xs, a.border_t, t.atoms.border_contrast_low]}>
        <ArticleMeta article={article} />
        <Text
          emoji
          numberOfLines={3}
          style={[a.text_md, a.font_semi_bold, a.leading_snug, t.atoms.text]}>
          {title}
        </Text>
      </View>
    </Link>
  )
}

/**
 * One event of a story: its headline, day and counts, then its articles,
 * the first ten until "Show more".
 */
export function EventCoverage({event}: {event: DutchEvent}) {
  const t = useTheme()
  const {t: l, i18n} = useLingui()
  const [expanded, setExpanded] = useState(false)
  const articles = eventArticles(event)
  const shown = expanded ? articles : articles.slice(0, EVENT_ARTICLES_SHOWN)
  const headline = event.headline || event.lead?.title
  const articleCount = event.counts?.articles ?? articles.length
  const outletCount =
    event.counts?.outlets ??
    new Set(articles.map(article => article.outlet?.slug)).size
  const day = i18n.date(new Date(`${event.day}T12:00:00Z`), {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  })
  return (
    <View testID={`storyEvent-${event.key}`} style={[a.gap_sm]}>
      <View style={[a.gap_2xs]}>
        <Text
          style={[a.text_sm, a.font_semi_bold, t.atoms.text_contrast_medium]}>
          {day}
          {' · '}
          {l`${plural(articleCount, {one: '# article', other: '# articles'})}`}
          {' · '}
          {l`${plural(outletCount, {one: '# outlet', other: '# outlets'})}`}
        </Text>
        {headline && (
          <Text
            emoji
            style={[a.text_xl, a.font_bold, a.leading_snug, t.atoms.text]}>
            {headline}
          </Text>
        )}
      </View>
      <View>
        {shown.map(article => (
          <ArticleRow key={article.uri} article={article} />
        ))}
      </View>
      {!expanded && articles.length > EVENT_ARTICLES_SHOWN && (
        <Button
          label={l`Show all ${articles.length} articles`}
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
