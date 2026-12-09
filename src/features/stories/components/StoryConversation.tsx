import {useState} from 'react'
import {ActivityIndicator, ScrollView, View} from 'react-native'
import {moderatePost} from '@bsky/sdk/moderation'
import {Trans, useLingui} from '@lingui/react/macro'

import {useModerationOpts} from '#/state/preferences/moderation-opts'
import {Post} from '#/view/com/post/Post'
import {atoms as a, useBreakpoints, useTheme} from '#/alf'
import {Button, ButtonText} from '#/components/Button'
import {Text} from '#/components/Typography'
import {type app} from '#/lexicons'
import {hasVideo} from '../conversation'
import {useStoryPostsQuery} from '../queries'

/**
 * Posts shown before "Show more": fewer on phones, where the conversation
 * sits above the coverage.
 */
const POSTS_SHOWN = 10
const POSTS_SHOWN_PHONE = 3
/** Width of a post in the video row. */
const VIDEO_CARD_WIDTH = 320

/**
 * The posts moderation lets through for lists: anything the reader's
 * settings filter out of feeds stays out here too.
 */
function useVisiblePosts(posts: app.bsky.feed.defs.PostView[] | undefined) {
  const moderationOpts = useModerationOpts()
  if (!posts || !moderationOpts) return undefined
  return posts.filter(
    post => !moderatePost(post, moderationOpts).ui('contentList').filter,
  )
}

/** A conversation section's heading: the Stories rule, smaller. */
function ConversationHeading({title}: {title: string}) {
  const t = useTheme()
  return (
    <View
      style={[
        a.pt_md,
        a.border_t,
        t.atoms.border_contrast_high,
        {borderTopWidth: 2},
      ]}>
      <Text
        accessibilityRole="header"
        style={[a.text_lg, a.font_bold, a.leading_snug, t.atoms.text]}>
        {title}
      </Text>
    </View>
  )
}

/**
 * "Posts linking to the coverage": the posts the news service matched by a
 * link, looked up on Bluesky, shown with the app's own post component, so
 * moderation, likes, reposts, replies and inline video all work as anywhere
 * else. `pinnedUri` puts one post first under its own label (the
 * publisher's own post, on the article page).
 */
export function StoryConversation({
  uris,
  pinnedUri,
  header,
}: {
  uris: string[]
  pinnedUri?: string | null
  /** Shown above the heading: Share story, on the story page. */
  header?: React.ReactNode
}) {
  const ordered = pinnedUri
    ? [pinnedUri, ...uris.filter(uri => uri !== pinnedUri)]
    : uris
  const query = useStoryPostsQuery({uris: ordered})
  const posts = useVisiblePosts(query.data)
  return (
    <ConversationList
      posts={posts}
      loading={
        ordered.length > 0 && (query.isLoading || (!!query.data && !posts))
      }
      failed={query.isError}
      onRetry={() => void query.refetch()}
      pinnedUri={pinnedUri}
      header={header}
    />
  )
}

/** The conversation's look, from posts already looked up and moderated. */
export function ConversationList({
  posts,
  loading = false,
  failed = false,
  onRetry,
  pinnedUri,
  header,
}: {
  posts: app.bsky.feed.defs.PostView[] | undefined
  loading?: boolean
  failed?: boolean
  onRetry?: () => void
  pinnedUri?: string | null
  header?: React.ReactNode
}) {
  const t = useTheme()
  const {t: l} = useLingui()
  const {gtTablet} = useBreakpoints()
  const [expanded, setExpanded] = useState(false)
  const limit = gtTablet ? POSTS_SHOWN : POSTS_SHOWN_PHONE
  const all = posts ?? []
  const shown = expanded ? all : all.slice(0, limit)
  return (
    <View testID="storyConversation" style={[a.gap_md]}>
      {header}
      <ConversationHeading title={l`Posts linking to the coverage`} />
      {loading ? (
        <View style={[a.py_xl, a.align_center]}>
          <ActivityIndicator />
        </View>
      ) : failed ? (
        <View style={[a.gap_sm, a.align_start]}>
          <Text style={[a.text_sm, t.atoms.text_contrast_medium]}>
            <Trans>The posts couldn’t be loaded.</Trans>
          </Text>
          {onRetry && (
            <Button
              label={l`Try again`}
              color="secondary"
              size="small"
              onPress={onRetry}>
              <ButtonText>
                <Trans>Try again</Trans>
              </ButtonText>
            </Button>
          )}
        </View>
      ) : all.length === 0 ? (
        <Text style={[a.text_sm, a.leading_snug, t.atoms.text_contrast_medium]}>
          <Trans>No posts link to this coverage yet.</Trans>
        </Text>
      ) : (
        <View>
          {shown.map((post, index) => (
            <View key={post.uri}>
              {post.uri === pinnedUri && (
                <Text
                  style={[
                    a.text_xs,
                    a.font_semi_bold,
                    a.pt_sm,
                    t.atoms.text_contrast_medium,
                    {letterSpacing: 0.6, textTransform: 'uppercase'},
                  ]}>
                  <Trans>From the publisher</Trans>
                </Text>
              )}
              <Post post={post} hideTopBorder={index === 0} />
            </View>
          ))}
          {!expanded && all.length > limit && (
            <Button
              label={l`Show all ${all.length} posts`}
              color="secondary"
              size="small"
              style={[a.self_start, a.mt_md]}
              onPress={() => setExpanded(true)}>
              <ButtonText>
                <Trans>Show more</Trans>
              </ButtonText>
            </Button>
          )}
        </View>
      )}
    </View>
  )
}

/**
 * "Video": the conversation's posts that carry a video, side by side,
 * playing in place. Nothing at all when there are none.
 */
export function StoryVideos({uris}: {uris: string[]}) {
  const query = useStoryPostsQuery({uris})
  const posts = useVisiblePosts(query.data)
  return <VideoRow posts={posts?.filter(hasVideo) ?? []} />
}

export function VideoRow({posts}: {posts: app.bsky.feed.defs.PostView[]}) {
  const t = useTheme()
  const {t: l} = useLingui()
  const {gtMobile} = useBreakpoints()
  if (posts.length === 0) return null
  return (
    <View testID="storyVideos" style={[a.gap_md]}>
      <ConversationHeading
        title={l({
          message: 'Video',
          context: 'story page section: videos from posts',
        })}
      />
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={gtMobile}
        contentContainerStyle={[a.gap_md]}>
        {posts.map(post => (
          <View
            key={post.uri}
            style={[
              a.rounded_sm,
              a.border,
              a.overflow_hidden,
              t.atoms.border_contrast_low,
              {width: VIDEO_CARD_WIDTH},
            ]}>
            <Post post={post} hideTopBorder />
          </View>
        ))}
      </ScrollView>
    </View>
  )
}
