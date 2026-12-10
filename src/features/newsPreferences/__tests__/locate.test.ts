import {describe, expect, it} from '@jest/globals'

import {nearestCountry} from '../locate'

describe('nearestCountry', () => {
  it('finds the country of a city', () => {
    expect(nearestCountry(52.37, 4.9)).toBe('nl')
    expect(nearestCountry(48.86, 2.35)).toBe('fr')
  })

  it('gets western Germany right next to the Dutch border', () => {
    expect(nearestCountry(51.23, 6.78)).toBe('de')
  })

  it('says nothing in the middle of the ocean', () => {
    expect(nearestCountry(40, -40)).toBeUndefined()
  })
})
