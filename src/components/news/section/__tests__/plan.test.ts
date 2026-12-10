import {describe, expect, it} from '@jest/globals'

import {
  type Block,
  planSection,
  shelfItemWidth,
  splitColumns,
  widthClassFor,
} from '../plan'

const PHONE = 358
const TABLET = 760
const DESKTOP = 1216
const WIDE = 1536

const pics = (n: number, without: number[] = []) =>
  Array.from({length: n}, (_, i) => !without.includes(i))

/** Every item index the blocks place, in order of appearance. */
function placed(blocks: Block[]) {
  return blocks.flatMap(block => {
    switch (block.type) {
      case 'large':
        return [block.index]
      case 'split':
        return [block.lead, ...block.under, ...block.rows]
      default:
        return block.indices
    }
  })
}

const shape = (blocks: Block[]) =>
  blocks.map(block =>
    block.type === 'grid'
      ? `${block.size}x${block.indices.length}/${block.columns}`
      : block.type === 'rows'
        ? `rows${block.indices.length}/${block.columns}`
        : block.type === 'shelf'
          ? `shelf-${block.size}x${block.indices.length}`
          : block.type,
  )

describe('widthClassFor', () => {
  it('uses the section width breakpoints', () => {
    expect(widthClassFor(599)).toBe('phone')
    expect(widthClassFor(600)).toBe('tablet')
    expect(widthClassFor(960)).toBe('desktop')
    expect(widthClassFor(1440)).toBe('wide')
  })
})

describe('planSection', () => {
  it('places every item exactly once, in every layout and width', () => {
    const layouts = [
      'priority',
      'leadList',
      'mediumRow',
      'smallRow',
      'ranked',
      'shelf',
      'list',
      'single',
      'column',
    ] as const
    for (const layout of layouts) {
      for (const width of [PHONE, TABLET, DESKTOP, WIDE]) {
        for (const hasPicture of [pics(10), pics(10, [2, 5, 6]), pics(1)]) {
          const indices = placed(planSection({layout, width, hasPicture}))
          expect([...indices].sort((x, y) => x - y)).toEqual(
            hasPicture.map((_, i) => i),
          )
        }
      }
    }
  })

  it('returns nothing for no items', () => {
    expect(
      planSection({layout: 'priority', width: WIDE, hasPicture: []}),
    ).toEqual([])
  })

  describe('priority', () => {
    it('is 1, 3, 6 when wide', () => {
      expect(
        shape(
          planSection({layout: 'priority', width: WIDE, hasPicture: pics(10)}),
        ),
      ).toEqual(['large', 'mediumx3/3', 'smallx6/6'])
    })

    it('is 1, 3, 3+3 on desktop', () => {
      expect(
        shape(
          planSection({
            layout: 'priority',
            width: DESKTOP,
            hasPicture: pics(10),
          }),
        ),
      ).toEqual(['large', 'mediumx3/3', 'smallx6/3'])
    })

    it('hands surplus down to rows on tablet and phone', () => {
      expect(
        shape(
          planSection({
            layout: 'priority',
            width: TABLET,
            hasPicture: pics(10),
          }),
        ),
      ).toEqual(['large', 'mediumx2/2', 'smallx3/3', 'rows4/2'])
      expect(
        shape(
          planSection({layout: 'priority', width: PHONE, hasPicture: pics(10)}),
        ),
      ).toEqual(['large', 'smallx4/2', 'rows5/1'])
    })

    it('keeps the lead first without a picture, and gives picture slots only to pictured items', () => {
      const blocks = planSection({
        layout: 'priority',
        width: WIDE,
        hasPicture: pics(10, [0, 2]),
      })
      expect(blocks[0]).toEqual({type: 'large', index: 0})
      const grids = blocks.filter(b => b.type === 'grid')
      expect(grids.flatMap(b => b.indices)).not.toContain(2)
      const last = blocks.at(-1)
      expect(last?.type === 'rows' && last.indices[0]).toBe(2)
    })

    it('fills picture tiers in whole rows only', () => {
      // 4 pictured after the lead: 3 medium, and 1 small cannot fill a row.
      const blocks = planSection({
        layout: 'priority',
        width: WIDE,
        hasPicture: pics(10, [5, 6, 7, 8, 9]),
      })
      expect(shape(blocks)).toEqual(['large', 'mediumx3/3', 'rows6/2'])
    })
  })

  it('splits lead and list on desktop and stacks it below', () => {
    expect(
      shape(
        planSection({layout: 'leadList', width: DESKTOP, hasPicture: pics(6)}),
      ),
    ).toEqual(['split'])
    expect(
      shape(
        planSection({layout: 'leadList', width: TABLET, hasPicture: pics(6)}),
      ),
    ).toEqual(['large', 'rows5/2'])
  })

  it('fills the space under a split lead with medium cards, in pairs', () => {
    const split = (count: number, width: number, without: number[] = []) => {
      const [block] = planSection({
        layout: 'leadList',
        width,
        hasPicture: pics(count, without),
      })
      return block.type === 'split' ? block : null
    }
    /* A lead and nine rows: two of them move under the lead, as 1x2. */
    expect(split(10, 1400)).toMatchObject({
      under: [1, 2],
      rows: [3, 4, 5, 6, 7, 8, 9],
    })
    /* Few rows: the list already matches the lead. */
    expect(split(5, 1400)?.under).toEqual([])
    /* Only pictured stories move, the most important first. */
    expect(split(10, 1400, [1, 3])?.under).toEqual([2, 4])
    /* Nothing pictured, nothing moves. */
    expect(split(10, 1400, [1, 2, 3, 4, 5, 6, 7, 8, 9])?.under).toEqual([])
    /* A long list takes a 2x2. */
    expect(split(16, WIDE)?.under).toHaveLength(4)
  })

  it('turns rows into shelves when narrow', () => {
    expect(
      shape(
        planSection({layout: 'mediumRow', width: PHONE, hasPicture: pics(4)}),
      ),
    ).toEqual(['shelf-mediumx4'])
    expect(
      shape(
        planSection({layout: 'mediumRow', width: DESKTOP, hasPicture: pics(4)}),
      ),
    ).toEqual(['mediumx3/3', 'rows1/2'])
    expect(
      shape(
        planSection({layout: 'mediumRow', width: WIDE, hasPicture: pics(4)}),
      ),
    ).toEqual(['mediumx4/4'])
    expect(
      shape(
        planSection({layout: 'smallRow', width: 1000, hasPicture: pics(6)}),
      ),
    ).toEqual(['shelf-smallx6'])
    expect(
      shape(
        planSection({layout: 'smallRow', width: DESKTOP, hasPicture: pics(6)}),
      ),
    ).toEqual(['smallx6/6'])
    expect(
      shape(
        planSection({layout: 'smallRow', width: WIDE, hasPicture: pics(6)}),
      ),
    ).toEqual(['smallx6/6'])
  })

  it('ranks in one column on phones and two from tablet', () => {
    expect(
      planSection({layout: 'ranked', width: PHONE, hasPicture: pics(10)}),
    ).toEqual([
      {
        type: 'rows',
        columns: 1,
        indices: pics(10).map((_, i) => i),
        ranked: true,
      },
    ])
    expect(
      planSection({layout: 'ranked', width: TABLET, hasPicture: pics(10)})[0],
    ).toMatchObject({columns: 2, ranked: true})
  })

  it('gives a column its first pictured item as a small card', () => {
    expect(
      planSection({layout: 'column', width: 300, hasPicture: pics(4, [0])}),
    ).toEqual([
      {type: 'grid', size: 'small', columns: 1, indices: [1]},
      {type: 'rows', columns: 1, indices: [0, 2, 3], ranked: false},
    ])
  })
})

describe('splitColumns', () => {
  it('fills each column before the next', () => {
    expect(splitColumns([1, 2, 3, 4, 5, 6, 7, 8, 9, 10], 2)).toEqual([
      [1, 2, 3, 4, 5],
      [6, 7, 8, 9, 10],
    ])
    expect(splitColumns([1, 2], 3)).toEqual([[1], [2]])
  })
})

describe('shelfItemWidth', () => {
  it('shows the peeking fraction and never goes below the minimum', () => {
    expect(shelfItemWidth(358, 1.15, 12)).toBeCloseTo((358 - 12) / 1.15)
    expect(shelfItemWidth(300, 6, 12)).toBe(160)
  })
})

describe('cover layouts', () => {
  const run = (
    layout: 'coverRow' | 'coverGrid',
    n: number,
    width: number,
    coverSize: 'small' | 'medium' | 'large',
  ) =>
    planSection({
      layout,
      width,
      hasPicture: pics(n),
      coverSize,
    })

  it('keeps one size and never more than five in a row', () => {
    for (const size of ['small', 'medium', 'large'] as const) {
      const blocks = run('coverGrid', 12, WIDE, size)
      expect(blocks).toHaveLength(1)
      const [block] = blocks
      expect(block.type).toBe('grid')
      if (block.type !== 'grid') return
      expect(block.size).toBe(size)
      expect(block.columns).toBeLessThanOrEqual(5)
      expect(block.fill).toBe(true)
      expect(placed(blocks)).toHaveLength(12)
    }
  })

  it('shows a row when everyone fits, and a shelf that peeks when not', () => {
    expect(run('coverRow', 3, DESKTOP, 'medium')[0].type).toBe('grid')
    const [shelf] = run('coverRow', 12, PHONE, 'medium')
    expect(shelf.type).toBe('shelf')
    if (shelf.type !== 'shelf') return
    expect(shelf.size).toBe('medium')
    expect(shelf.perView % 1).toBeCloseTo(0.3)
    expect(shelf.itemWidth).toBeGreaterThan(0)
  })
})
