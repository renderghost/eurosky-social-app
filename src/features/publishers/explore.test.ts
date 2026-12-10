import {
  byFollowers,
  exploreSections,
  matchesSearch,
  MAX_SECTION_SIZE,
} from './explore'
import {type Publisher} from './registry'

function publisher(id: string, extra: Partial<Publisher> = {}): Publisher {
  return {id, name: id, domain: `${id}.test`, did: `did:plc:${id}`, ...extra}
}

const at = ['a1', 'a2', 'a3'].map(id =>
  publisher(id, {country: 'at', language: 'de', kind: 'national daily'}),
)
const nl = ['n1', 'n2', 'n3', 'n4'].map(id =>
  publisher(id, {
    country: 'nl',
    language: 'nl',
    kind: 'National daily',
    themes: {climate: 2},
  }),
)
const gb = ['g1', 'g2'].map(id =>
  publisher(id, {country: 'gb', language: 'en', themes: {climate: 1}}),
)
const all = [...at, ...nl, ...gb]
const followers = new Map(all.map((p, i) => [p.did, (i + 1) * 100]))

it('orders by followers, unknown counts last in registry order', () => {
  const ranked = byFollowers(
    [publisher('x'), publisher('y'), publisher('z')],
    new Map([['did:plc:z', 5]]),
  )
  expect(ranked.map(p => p.id)).toEqual(['z', 'x', 'y'])
})

it('groups by facts, with the reader’s country first and same-size groups', () => {
  const sections = exploreSections({
    publishers: all,
    followers,
    country: 'AT',
    language: 'en',
  })
  expect(sections.map(s => s.key)).toEqual([
    'mostFollowed',
    'country-at',
    'theme-climate',
    'kind-national daily',
    'country-nl',
  ])
  expect(sections.map(s => s.size)).toEqual([
    'medium',
    'small',
    'medium',
    'small',
    'small',
  ])
  /* Most followed first in every group, and kinds match whatever the case. */
  expect(sections[0].publishers[0].id).toBe('g2')
  expect(sections[3].publishers).toHaveLength(7)
  expect(sections[3].publishers[0].id).toBe('n4')
})

it('leaves out groups too small to be a section, or that hold everyone', () => {
  const sections = exploreSections({
    publishers: nl,
    followers,
    language: 'nl',
  })
  /* Every publisher is Dutch, from the Netherlands, a daily: nothing to add. */
  expect(sections.map(s => s.key)).toEqual(['mostFollowed'])
})

it('adds a section in the reader’s language when some publishers write in it', () => {
  const sections = exploreSections({
    publishers: all,
    followers,
    language: 'de',
  })
  expect(sections.map(s => s.key)).toContain('language-de')
})

it('drops the groups a filter already narrows to', () => {
  const sections = exploreSections({
    publishers: all,
    followers,
    language: 'de',
    filtered: {country: true, language: true},
  })
  expect(sections.some(s => s.group.type === 'country')).toBe(false)
  expect(sections.some(s => s.group.type === 'language')).toBe(false)
})

it('waits for follower counts before calling anyone most followed', () => {
  const sections = exploreSections({publishers: all, followers: new Map()})
  expect(sections.some(s => s.key === 'mostFollowed')).toBe(false)
})

it('caps a section, leaving the rest to the grid of everyone', () => {
  const many = Array.from({length: 20}, (_, i) =>
    publisher(`p${i}`, {country: i < 15 ? 'fr' : 'be'}),
  )
  const sections = exploreSections({
    publishers: many,
    followers: new Map(many.map((p, i) => [p.did, i])),
  })
  expect(sections.find(s => s.key === 'country-fr')?.publishers).toHaveLength(
    MAX_SECTION_SIZE,
  )
})

it('searches names and domains, ignoring case and spaces around', () => {
  const p = publisher('derstandard', {name: 'DER STANDARD'})
  expect(matchesSearch(p, ' standard ')).toBe(true)
  expect(matchesSearch(p, 'derstandard.test')).toBe(true)
  expect(matchesSearch(p, 'falter')).toBe(false)
  expect(matchesSearch(p, '')).toBe(true)
})
