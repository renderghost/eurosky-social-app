import {type DutchEventPost} from '#/features/news/dutch/types'
import {
  chunk,
  hasVideo,
  inRequestedOrder,
  linkedPostUris,
} from '../conversation'

function post(uri: string, how: DutchEventPost['how']): DutchEventPost {
  return {uri, did: 'did:plc:a', handle: null, text: '', createdAt: '', how}
}

describe('linkedPostUris', () => {
  it('keeps link matches only, newest event first, each once', () => {
    const uris = linkedPostUris([
      {day: '2026-12-07', posts: [post('at://old', 'link')]},
      {
        day: '2026-12-09',
        posts: [
          post('at://new-1', 'link'),
          post('at://kw', 'keywords'),
          post('at://new-2', 'link'),
          post('at://none', null),
        ],
      },
      {day: '2026-12-08', posts: [post('at://new-1', 'link')]},
    ])
    expect(uris).toEqual(['at://new-1', 'at://new-2', 'at://old'])
  })

  it('handles events without posts', () => {
    expect(linkedPostUris([{day: '2026-12-09'}])).toEqual([])
  })
})

describe('inRequestedOrder', () => {
  it('orders by the request and drops posts that did not come back', () => {
    const posts = [{uri: 'b'}, {uri: 'a'}]
    expect(inRequestedOrder(['a', 'gone', 'b'], posts)).toEqual([
      {uri: 'a'},
      {uri: 'b'},
    ])
  })
})

describe('hasVideo', () => {
  it('finds a video on its own and beside a quoted post', () => {
    const video = {$type: 'app.bsky.embed.video#view', cid: 'c', playlist: 'p'}
    expect(hasVideo({embed: video} as never)).toBe(true)
    expect(
      hasVideo({
        embed: {
          $type: 'app.bsky.embed.recordWithMedia#view',
          record: {
            $type: 'app.bsky.embed.record#view',
            record: {
              $type: 'app.bsky.embed.record#viewNotFound',
              uri: 'x',
              notFound: true,
            },
          },
          media: video,
        },
      } as never),
    ).toBe(true)
    expect(hasVideo({embed: undefined})).toBe(false)
  })
})

describe('chunk', () => {
  it('splits into groups of a size', () => {
    expect(chunk([1, 2, 3, 4, 5], 2)).toEqual([[1, 2], [3, 4], [5]])
  })
})
