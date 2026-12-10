import {arrangeStoryBands} from '../bands'
import {type StoryCardModel} from '../card'

function card(key: string, image = true): StoryCardModel {
  return {
    key,
    headline: key,
    imageUrl: image ? `${key}.jpg` : null,
    href: `/stories/${key}`,
    outlet: null,
    outlets: 1,
    countries: 1,
    mentions: 0,
    theme: null,
    lastSeen: null,
    outletNames: [],
    moreOutlets: 0,
    siblings: [],
  }
}

const keys = (cards: StoryCardModel[]) => cards.map(c => c.key)

describe('arrangeStoryBands', () => {
  it('lays out in importance order when every story has a picture', () => {
    const layout = arrangeStoryBands(
      ['a', 'b', 'c', 'd', 'e', 'f', 'g'].map(k => card(k)),
    )
    expect(layout.hero?.key).toBe('a')
    expect(keys(layout.two)).toEqual(['b', 'c'])
    expect(keys(layout.three)).toEqual(['d', 'e', 'f'])
    expect(keys(layout.rows)).toEqual(['g'])
  })

  it('keeps the most important story as hero without a picture', () => {
    const layout = arrangeStoryBands([card('a', false), card('b')])
    expect(layout.hero?.key).toBe('a')
    expect(keys(layout.two)).toEqual(['b'])
  })

  it('gives band places to stories with pictures, the rest to rows', () => {
    const layout = arrangeStoryBands([
      card('a'),
      card('b', false),
      card('c'),
      card('d', false),
      card('e'),
      card('f'),
      card('g'),
      card('h'),
    ])
    expect(keys(layout.two)).toEqual(['c', 'e'])
    expect(keys(layout.three)).toEqual(['f', 'g', 'h'])
    expect(keys(layout.rows)).toEqual(['b', 'd'])
  })

  it('never puts a story without a picture beside one with a picture', () => {
    const layout = arrangeStoryBands([
      card('a'),
      card('b', false),
      card('c'),
      card('d', false),
    ])
    expect(keys(layout.two)).toEqual(['c'])
    expect(layout.three).toEqual([])
    expect(keys(layout.rows)).toEqual(['b', 'd'])
  })

  it('makes all-text bands when nothing after the hero has a picture', () => {
    const layout = arrangeStoryBands(
      ['a', 'b', 'c', 'd'].map(k => card(k, false)),
    )
    expect(keys(layout.two)).toEqual(['b', 'c'])
    expect(keys(layout.three)).toEqual(['d'])
  })

  it('handles an empty group', () => {
    expect(arrangeStoryBands([]).hero).toBeUndefined()
  })
})
