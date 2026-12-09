import {
  eventArticles,
  relatedStories,
  storyTimeline,
  toStoryTopLine,
} from '../storyPage'
import {article, event, story} from './fixtures'

describe('toStoryTopLine', () => {
  it('uses the reader’s-language article and the story’s numbers', () => {
    const top = toStoryTopLine(
      story({
        lead: article({uri: 'https://nl', lang: 'nl', title: 'NL'}),
        events: [
          event({
            lead: article({
              uri: 'https://en',
              lang: 'en',
              title: 'EN',
              summary: 'English summary',
            }),
          }),
        ],
        countries: ['gb', 'nl', 'de'],
        languages: ['en', 'nl'],
        counts: {events: 1, posts: 4, articles: 12, outlets: 5},
      }),
      ['en'],
    )
    expect(top.headline).toBe('EN')
    expect(top.summary).toBe('English summary')
    expect(top).toMatchObject({
      outlets: 5,
      articles: 12,
      countries: 3,
      languages: 2,
    })
  })

  it('falls back to the lead’s summary', () => {
    const top = toStoryTopLine(
      story({lead: article({summary: 'Lead summary'})}),
      ['en'],
    )
    expect(top.summary).toBe('Lead summary')
  })
})

describe('storyTimeline', () => {
  it('sums each day, keeps its biggest burst, and fills quiet days', () => {
    const timeline = storyTimeline([
      event({day: '2026-12-09', size: 4, burst: 2}),
      event({day: '2026-12-06', size: 3, burst: 1}),
      event({day: '2026-12-09', size: 6, burst: 5}),
    ])
    expect(timeline).toEqual([
      {day: '2026-12-06', articles: 3, burst: 1},
      {day: '2026-12-07', articles: 0, burst: 0},
      {day: '2026-12-08', articles: 0, burst: 0},
      {day: '2026-12-09', articles: 10, burst: 5},
    ])
  })

  it('keeps only the latest days', () => {
    const timeline = storyTimeline(
      [
        event({day: '2026-10-01', size: 1}),
        event({day: '2026-12-09', size: 1}),
      ],
      5,
    )
    expect(timeline.map(d => d.day)).toEqual([
      '2026-12-05',
      '2026-12-06',
      '2026-12-07',
      '2026-12-08',
      '2026-12-09',
    ])
  })

  it('counts the articles it holds when an event has no size', () => {
    const timeline = storyTimeline([
      event({day: '2026-12-09', articles: [article({uri: 'https://b'})]}),
    ])
    expect(timeline[0].articles).toBe(2)
  })

  it('is empty without events', () => {
    expect(storyTimeline([])).toEqual([])
  })
})

describe('eventArticles', () => {
  it('lists the lead first and each article once', () => {
    const lead = article({uri: 'https://lead'})
    const other = article({uri: 'https://other'})
    expect(
      eventArticles({lead, articles: [other, lead]}).map(a => a.uri),
    ).toEqual(['https://lead', 'https://other'])
  })
})

describe('relatedStories', () => {
  it('leaves out this story and keeps at most six', () => {
    const stories = Array.from({length: 9}, (_, i) => story({key: `k${i}`}))
    const related = relatedStories(stories, 'k0')
    expect(related.map(s => s.key)).toEqual([
      'k1',
      'k2',
      'k3',
      'k4',
      'k5',
      'k6',
    ])
  })
})
