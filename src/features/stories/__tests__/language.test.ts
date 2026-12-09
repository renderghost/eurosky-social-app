import {pickReaderArticle} from '../language'
import {article, event, story} from './fixtures'

const lead = article({uri: 'https://lead', lang: 'nl', imageUrl: 'lead.jpg'})

describe('pickReaderArticle', () => {
  it('uses the story lead when it is in the reader’s language', () => {
    const picked = pickReaderArticle(story({lead}), ['nl'])
    expect(picked?.article.uri).toBe('https://lead')
    expect(picked?.imageUrl).toBe('lead.jpg')
  })

  it('looks in each event’s lead, then its articles', () => {
    const s = story({
      lead,
      events: [
        event({
          lead: article({uri: 'https://e1-lead', lang: 'fr'}),
          articles: [article({uri: 'https://e1-de', lang: 'de'})],
        }),
        event({
          key: 'e2',
          lead: article({uri: 'https://e2-lead', lang: 'de'}),
          articles: [],
        }),
      ],
    })
    expect(pickReaderArticle(s, ['de'])?.article.uri).toBe('https://e1-de')
    expect(pickReaderArticle(s, ['fr'])?.article.uri).toBe('https://e1-lead')
  })

  it('tries the reader’s languages in order', () => {
    const s = story({
      lead,
      events: [
        event({
          lead: article({uri: 'https://fr', lang: 'fr'}),
          articles: [article({uri: 'https://de', lang: 'de'})],
        }),
      ],
    })
    expect(pickReaderArticle(s, ['es', 'de', 'fr'])?.article.uri).toBe(
      'https://de',
    )
  })

  it('skips articles without a title', () => {
    const s = story({
      lead,
      events: [
        event({
          lead: article({uri: 'https://untitled', lang: 'en', title: null}),
          articles: [article({uri: 'https://titled', lang: 'en'})],
        }),
      ],
    })
    expect(pickReaderArticle(s, ['en'])?.article.uri).toBe('https://titled')
  })

  it('matches regional variants by their language', () => {
    const s = story({
      lead,
      events: [event({lead: article({uri: 'https://en', lang: 'en-GB'})})],
    })
    expect(pickReaderArticle(s, ['en-US'])?.article.uri).toBe('https://en')
  })

  it('falls back to the story lead when no article is in the reader’s languages', () => {
    expect(pickReaderArticle(story({lead}), ['ja'])?.article.uri).toBe(
      'https://lead',
    )
    expect(pickReaderArticle(story({lead}), [])?.article.uri).toBe(
      'https://lead',
    )
  })

  it('uses the lead’s image when the picked article has none', () => {
    const s = story({
      lead,
      events: [event({lead: article({uri: 'https://en', imageUrl: null})})],
    })
    const picked = pickReaderArticle(s, ['en'])
    expect(picked?.article.uri).toBe('https://en')
    expect(picked?.imageUrl).toBe('lead.jpg')
  })

  it('keeps the picked article’s own image', () => {
    const s = story({
      lead,
      events: [event({lead: article({uri: 'https://en', imageUrl: 'en.jpg'})})],
    })
    expect(pickReaderArticle(s, ['en'])?.imageUrl).toBe('en.jpg')
  })

  it('has no image when neither has one', () => {
    const s = story({lead: article({imageUrl: null, lang: 'en'})})
    expect(pickReaderArticle(s, ['en'])?.imageUrl).toBeNull()
  })

  it('returns null for a story with no articles left', () => {
    expect(pickReaderArticle(story({lead: null, events: []}), ['en'])).toBe(
      null,
    )
  })

  it('falls back to another outlet’s image when the picked and lead have none', () => {
    const s = story({
      lead: article({uri: 'https://lead', imageUrl: null, lang: 'nl'}),
      events: [
        event({
          lead: article({uri: 'https://en', imageUrl: null, lang: 'en'}),
          articles: [article({uri: 'https://other', imageUrl: 'other.jpg'})],
        }),
      ],
    })
    expect(pickReaderArticle(s, ['en'])?.imageUrl).toBe('other.jpg')
  })
})
