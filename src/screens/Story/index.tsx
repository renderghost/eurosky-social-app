import {useEffect} from 'react'
import {ActivityIndicator, View} from 'react-native'
import {useLingui} from '@lingui/react/macro'
import {type NativeStackScreenProps} from '@react-navigation/native-stack'
import {useQueryClient} from '@tanstack/react-query'

import {useSetTitle} from '#/lib/hooks/useSetTitle'
import {type CommonNavigatorParams} from '#/lib/routes/types'
import {atoms as a} from '#/alf'
import * as Layout from '#/components/Layout'
import {useNewsSurfaces} from '#/components/news/surfaces'
import {ShareButton} from '#/features/stories/components/ShareButton'
import {StoriesError} from '#/features/stories/components/StoriesMessage'
import {StoriesWidth} from '#/features/stories/components/StoriesWidth'
import {
  StoryConversation,
  StoryVideos,
} from '#/features/stories/components/StoryConversation'
import {linkedPostUris, publisherDids} from '#/features/stories/conversation'
import {isNewsNotFoundError} from '#/features/stories/errors'
import {storyHref} from '#/features/stories/links'
import {
  createStoryQueryKey,
  useStoriesFirstPageQueries,
  useStoryQuery,
} from '#/features/stories/queries'
import {isArchivedStory} from '#/features/stories/story'
import {eventArticles} from '#/features/stories/storyPage'
import {ArchivedStoryBody, StoryBody, StoryNotFound} from './StoryBody'

type Props = NativeStackScreenProps<CommonNavigatorParams, 'Story'>

/** Related stories asked for: six, plus this one if it comes back. */
const RELATED_LIMIT = 7

/** One story: what happened, who is covering it, every event's coverage. */
export function StoryScreen({route, navigation}: Props) {
  const {t: l} = useLingui()
  const {key} = route.params
  const queryClient = useQueryClient()
  const story = useStoryQuery({key})
  const data = story.data
  const thread = data?.thread
  const live = thread && !isArchivedStory(thread) ? thread : undefined
  const topic = live?.topics?.[0]?.slug
  const [related] = useStoriesFirstPageQueries({
    lists: topic ? [{sort: 'burst', topic, limit: RELATED_LIMIT}] : [],
  })
  useSetTitle(thread?.headline ?? l`Story`)

  /*
   * A key another story took over answers with its successor: put the
   * successor under its own key and move the address there.
   */
  const successor = data?.supersededBy?.to
  useEffect(() => {
    if (!data || !successor || successor === key) return
    queryClient.setQueryData(createStoryQueryKey({key: successor}), {
      ...data,
      supersededBy: undefined,
    })
    navigation.setParams({key: successor})
  }, [data, successor, key, navigation, queryClient])

  const surfaces = useNewsSurfaces()
  return (
    <Layout.Screen
      testID="storyScreen"
      noCenterBorders
      style={{backgroundColor: surfaces.page}}>
      <Layout.Header.Outer>
        <Layout.Header.BackButton />
        <Layout.Header.Content>
          <Layout.Header.TitleText>{l`Story`}</Layout.Header.TitleText>
        </Layout.Header.Content>
        <Layout.Header.Slot />
      </Layout.Header.Outer>
      <Layout.Content>
        <View style={[a.pt_lg, a.pb_5xl]}>
          <StoriesWidth>
            {story.isError ? (
              isNewsNotFoundError(story.error) ? (
                <StoryNotFound />
              ) : (
                <StoriesError
                  error={story.error}
                  onRetry={() => void story.refetch()}
                />
              )
            ) : !thread ? (
              <View style={[a.py_5xl, a.align_center]}>
                <ActivityIndicator />
              </View>
            ) : isArchivedStory(thread) ? (
              <ArchivedStoryBody story={thread} />
            ) : (
              <StoryBody
                story={thread}
                related={related?.data}
                aside={
                  <StoryConversation
                    uris={linkedPostUris(thread.events)}
                    publishers={publisherDids(
                      thread.events.flatMap(eventArticles),
                    )}
                    header={
                      <ShareButton
                        kind="story"
                        href={storyHref(thread.key)}
                        title={thread.headline ?? l`Story`}
                      />
                    }
                  />
                }
                video={<StoryVideos uris={linkedPostUris(thread.events)} />}
              />
            )}
          </StoriesWidth>
        </View>
      </Layout.Content>
    </Layout.Screen>
  )
}
