import {Trans, useLingui} from '@lingui/react/macro'

import {useSetTitle} from '#/lib/hooks/useSetTitle'
import {atoms as a} from '#/alf'
import * as Layout from '#/components/Layout'
import {usePageGeometry} from '#/features/product/layout/usePageGeometry'
import {PublisherCard} from '#/features/publishers/PublisherCard'
import {PUBLISHERS} from '#/features/publishers/publishers'
import {PublisherGrid} from './Grid'

/** Content width from which the grid has room for three cards across. */
const THREE_COLUMN_MIN_WIDTH = 1080

/**
 * Publisher cards in a hairline grid, like Discover. Cards use real profile
 * data; story queries start only after a publisher is opened.
 */
export function PublisherDirectoryScreen() {
  const {t: l} = useLingui()
  const {wide, width} = usePageGeometry()
  const columns = width >= THREE_COLUMN_MIN_WIDTH ? 3 : wide ? 2 : 1
  useSetTitle(l`Publishers`)
  return (
    <Layout.Screen testID="publisherDirectoryScreen">
      <Layout.Header.Outer>
        <Layout.Header.BackButton />
        <Layout.Header.Content>
          <Layout.Header.TitleText>
            <Trans>Publishers</Trans>
          </Layout.Header.TitleText>
        </Layout.Header.Content>
      </Layout.Header.Outer>
      <Layout.Content webPageScroll contentContainerStyle={[a.pb_4xl]}>
        <PublisherGrid columns={columns}>
          {PUBLISHERS.map(publisher => (
            <PublisherCard key={publisher.id} did={publisher.did} />
          ))}
        </PublisherGrid>
      </Layout.Content>
    </Layout.Screen>
  )
}
