import {type DutchThread} from '#/features/news/dutch/types'
import {editionAt, firstName} from '../edition'
import {isBreaking, planTodayEdition, rankWithLocalBoost} from '../plan'

const NOW = new Date(2026, 11, 10, 9, 0).getTime()
const HOUR = 60 * 60 * 1000

function story(
  key: string,
  {
    outlets = 4,
    posts = 10,
    countries = ['fr'],
    ageHours = 2,
    firstAgeHours = 20,
  }: {
    outlets?: number
    posts?: number
    countries?: string[]
    ageHours?: number
    firstAgeHours?: number
  } = {},
): DutchThread {
  return {
    key,
    countries,
    counts: {events: 1, posts, articles: outlets, outlets},
    lastSeen: new Date(NOW - ageHours * HOUR).toISOString(),
    firstSeen: new Date(NOW - firstAgeHours * HOUR).toISOString(),
  } as DutchThread
}

describe('editionAt', () => {
  it('is the morning edition from 05:00, next at 17:00', () => {
    const e = editionAt(new Date(2026, 11, 10, 5, 0))
    expect(e.kind).toBe('morning')
    expect(e.dayPart).toBe('morning')
    expect(e.next.getHours()).toBe(17)
    expect(e.next.getDate()).toBe(10)
  })
  it('greets the afternoon within the morning edition', () => {
    const e = editionAt(new Date(2026, 11, 10, 14, 30))
    expect(e.kind).toBe('morning')
    expect(e.dayPart).toBe('afternoon')
  })
  it('is the evening edition from 17:00, next at 05:00 tomorrow', () => {
    const e = editionAt(new Date(2026, 11, 10, 17, 0))
    expect(e.kind).toBe('evening')
    expect(e.next.getDate()).toBe(11)
    expect(e.next.getHours()).toBe(5)
  })
  it('is still the evening edition before 05:00, next the same day', () => {
    const e = editionAt(new Date(2026, 11, 11, 3, 0))
    expect(e.kind).toBe('evening')
    expect(e.next.getDate()).toBe(11)
    expect(e.next.getHours()).toBe(5)
  })
})

describe('firstName', () => {
  it('takes the first word', () => {
    expect(firstName('  Barry Prendergast ')).toBe('Barry')
    expect(firstName('')).toBeUndefined()
    expect(firstName(undefined)).toBeUndefined()
  })
})

describe('rankWithLocalBoost', () => {
  it('lifts a local story past a slightly bigger foreign one', () => {
    const foreign = story('foreign', {outlets: 10})
    const local = story('local', {outlets: 8, countries: ['de']})
    expect(
      rankWithLocalBoost([foreign, local], 'de', NOW).map(s => s.key),
    ).toEqual(['local', 'foreign'])
  })
  it('does not lift a local story past a much bigger one', () => {
    const big = story('big', {outlets: 30})
    const local = story('local', {outlets: 8, countries: ['DE']})
    expect(rankWithLocalBoost([local, big], 'de', NOW)[0].key).toBe('big')
  })
})

describe('isBreaking', () => {
  it('needs a new and widely covered story', () => {
    expect(isBreaking(story('a', {outlets: 12, firstAgeHours: 1}), NOW)).toBe(
      true,
    )
    expect(isBreaking(story('b', {outlets: 12, firstAgeHours: 6}), NOW)).toBe(
      false,
    )
    expect(isBreaking(story('c', {outlets: 3, firstAgeHours: 1}), NOW)).toBe(
      false,
    )
  })
})

describe('planTodayEdition', () => {
  it('shows each story once, in its first section, in page order', () => {
    const shared = story('shared', {outlets: 20, countries: ['de']})
    const plan = planTodayEdition({
      top: [shared, story('t1'), story('t2')],
      place: [
        shared,
        story('p1', {countries: ['de']}),
        story('p2', {countries: ['fr']}),
      ],
      country: 'de',
      topics: [{slug: 'climate', stories: [story('t1'), story('c1')]}],
      discussed: [story('c1'), story('d1')],
      sport: [story('s1')],
      different: [
        {slug: 'science', stories: [story('d1')]},
        {slug: 'arts', stories: [story('a1')]},
      ],
      now: NOW,
    })
    expect(plan.breaking).toBeNull()
    expect(
      plan.sections.map(s => [s.id.kind, s.stories.map(x => x.key)]),
    ).toEqual([
      ['top', ['shared', 't1', 't2']],
      ['place', ['p1']],
      ['topic', ['c1']],
      ['discussed', ['d1']],
      ['sport', ['s1']],
      ['different', ['a1']],
    ])
  })
  it('gives each other place its own section, after Your place', () => {
    const plan = planTodayEdition({
      top: [story('t1')],
      place: [story('nl1', {countries: ['nl']})],
      country: 'nl',
      places: [
        {country: 'ie', stories: [story('ie1', {countries: ['ie']})]},
        {
          country: 'eu',
          stories: [
            story('us1', {countries: ['us']}),
            story('be1', {countries: ['be']}),
          ],
        },
      ],
      topics: [],
      discussed: [],
      sport: [],
      different: [],
      now: NOW,
    })
    expect(
      plan.sections
        .filter(s => s.id.kind === 'place')
        .map(s => [
          s.id.kind === 'place' && s.id.country,
          s.stories.map(x => x.key),
        ]),
    ).toEqual([
      ['nl', ['nl1']],
      ['ie', ['ie1']],
      ['eu', ['be1']],
    ])
  })

  it('pins a breaking lead above Top stories', () => {
    const plan = planTodayEdition({
      top: [story('news', {outlets: 15, firstAgeHours: 1}), story('t1')],
      place: [],
      country: 'de',
      topics: [],
      discussed: [],
      sport: [],
      different: [],
      now: NOW,
    })
    expect(plan.breaking?.key).toBe('news')
    expect(plan.sections[0].stories.map(s => s.key)).toEqual(['t1'])
  })
})
