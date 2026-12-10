/**
 * Pure planning for news sections: which item goes in which slot, at which
 * size, for a given section width. Rendering lives in `Section.tsx`.
 *
 * Two rules make every layout responsive. Grids hand the stories that don't
 * fit down a size until they become list rows, so nothing disappears. Rows
 * that can't fit their cards at a readable width become shelves that scroll
 * sideways. Picture slots (medium, small) only take items with a picture, in
 * order; the rest become list rows. The lead keeps its place either way.
 */

/** The sizes a card is asked to render at. */
export type SlotSize = 'large' | 'medium' | 'small' | 'list'

/** The sizes of a cover card, such as a publication's, one size a section. */
export type CoverSize = 'small' | 'medium' | 'large'

/** What a card is told about the slot it fills. */
export type Slot = {
  size: SlotSize
  /** The section's one accented item, if any. */
  accent: boolean
  /** 1-based position in a ranked list; undefined elsewhere. */
  rank?: number
}

export type SectionLayout =
  /** Large, medium row, small row, then list rows. */
  | 'priority'
  /** Large with list rows beside it (or below, when narrow). */
  | 'leadList'
  /** Three (or four, when wide) medium cards; a shelf when narrow. */
  | 'mediumRow'
  /** Six small cards; a shelf until six fit at a readable width. */
  | 'smallRow'
  /** Numbered list rows, in two columns from tablet width. */
  | 'ranked'
  /** Medium cards in a sideways shelf at every width. */
  | 'shelf'
  /** List rows in one to three columns. */
  | 'list'
  /** One large card. */
  | 'single'
  /** One small card, then list rows: a column of a topic grid. */
  | 'column'
  /**
   * Cover cards of one size in a row of up to five; a sideways shelf when
   * there are more than fit at a readable width.
   */
  | 'coverRow'
  /** Cover cards of one size in rows of up to five; every item shown. */
  | 'coverGrid'

/** The section's own width class, not the screen's. */
export type WidthClass = 'phone' | 'tablet' | 'desktop' | 'wide'

export function widthClassFor(width: number): WidthClass {
  if (width < 600) return 'phone'
  if (width < 960) return 'tablet'
  if (width < 1440) return 'desktop'
  return 'wide'
}

/** Space between cards. Page padding and section spacing are in `SPACING`. */
export const SPACING: Record<
  WidthClass,
  {pagePadding: number; gap: number; sectionGap: number}
> = {
  phone: {pagePadding: 16, gap: 12, sectionGap: 40},
  tablet: {pagePadding: 24, gap: 16, sectionGap: 56},
  desktop: {pagePadding: 32, gap: 20, sectionGap: 64},
  wide: {pagePadding: 32, gap: 20, sectionGap: 64},
}

/** The narrowest a cover card of each size gets in a row or grid. */
export const COVER_MIN_WIDTH: Record<CoverSize, number> = {
  small: 112,
  medium: 160,
  large: 260,
}

/** No more than this many covers sit side by side, however wide the page. */
export const MAX_COVER_COLUMNS = 5

/** How much of the next cover peeks into a shelf of covers. */
const COVER_PEEK = 0.3

/** Below this, a small card is too narrow to read; rows become shelves. */
export const MIN_SMALL_WIDTH = 170

/** Cards visible at once in a shelf, the fraction showing the next one. */
const SHELF_PER_VIEW: Record<'medium' | 'small', Record<WidthClass, number>> = {
  medium: {phone: 1.15, tablet: 2.2, desktop: 3.25, wide: 4.25},
  small: {phone: 2.25, tablet: 3.3, desktop: 4.3, wide: 6},
}

/** One block of a planned section, top to bottom. Indices are item indices. */
export type Block =
  | {type: 'large'; index: number}
  | {
      type: 'grid'
      size: 'medium' | 'small' | 'large'
      columns: number
      indices: number[]
      /**
       * A short last row keeps its cards at the width of a full one rather
       * than stretching them.
       */
      fill?: boolean
    }
  | {
      /**
       * Large on two thirds, list rows beside it. `under` are medium cards in
       * two columns below the large one, so the two sides end near level.
       */
      type: 'split'
      lead: number
      under: number[]
      rows: number[]
    }
  | {type: 'rows'; columns: number; indices: number[]; ranked: boolean}
  | {
      type: 'shelf'
      size: 'medium' | 'small' | 'large'
      /** Cards visible at once, including the peeking fraction. */
      perView: number
      indices: number[]
      /** Every card's width, where the layout sets it rather than `perView`. */
      itemWidth?: number
    }

type PlanInput = {
  layout: SectionLayout
  /** The section's content width in pixels. */
  width: number
  /** One entry per item, in importance order. */
  hasPicture: readonly boolean[]
  /** The card size of a cover layout. Medium unless given. */
  coverSize?: CoverSize
}

const range = (from: number, to: number) =>
  Array.from({length: Math.max(0, to - from)}, (_, i) => from + i)

/**
 * Fills picture tiers with the next items that have a picture, whole rows
 * only, and returns the blocks and the items left over, in order.
 */
function fillPictureTiers(
  candidates: number[],
  hasPicture: readonly boolean[],
  tiers: {size: 'medium' | 'small'; columns: number; max: number}[],
) {
  const pictured = candidates.filter(i => hasPicture[i])
  const used = new Set<number>()
  const blocks: Block[] = []
  let next = 0
  for (const tier of tiers) {
    const available = Math.min(tier.max, pictured.length - next)
    const count = Math.floor(available / tier.columns) * tier.columns
    if (count <= 0) continue
    const indices = pictured.slice(next, next + count)
    next += count
    indices.forEach(i => used.add(i))
    blocks.push({type: 'grid', size: tier.size, columns: tier.columns, indices})
  }
  return {blocks, rest: candidates.filter(i => !used.has(i))}
}

function listColumns(widthClass: WidthClass) {
  return widthClass === 'phone' ? 1 : widthClass === 'tablet' ? 1 : 2
}

/** Plans a section's blocks for its width. Every item appears exactly once. */
export function planSection({
  layout,
  width,
  hasPicture,
  coverSize = 'medium',
}: PlanInput): Block[] {
  const count = hasPicture.length
  if (count === 0) return []
  const widthClass = widthClassFor(width)
  const {gap} = SPACING[widthClass]
  const all = range(0, count)
  const shelf = (size: 'medium' | 'small', indices: number[]): Block => ({
    type: 'shelf',
    size,
    perView: SHELF_PER_VIEW[size][widthClass],
    indices,
  })
  const rows = (indices: number[], columns: number, ranked = false): Block[] =>
    indices.length ? [{type: 'rows', columns, indices, ranked}] : []

  switch (layout) {
    case 'single':
      return [{type: 'large', index: 0}, ...rows(range(1, count), 1)]

    case 'priority': {
      const tiers = {
        phone: [{size: 'small' as const, columns: 2, max: 4}],
        tablet: [
          {size: 'medium' as const, columns: 2, max: 2},
          {size: 'small' as const, columns: 3, max: 3},
        ],
        desktop: [
          {size: 'medium' as const, columns: 3, max: 3},
          {size: 'small' as const, columns: 3, max: 6},
        ],
        wide: [
          {size: 'medium' as const, columns: 3, max: 3},
          {size: 'small' as const, columns: 6, max: 6},
        ],
      }[widthClass]
      const {blocks, rest} = fillPictureTiers(all.slice(1), hasPicture, tiers)
      return [
        {type: 'large', index: 0},
        ...blocks,
        ...rows(rest, widthClass === 'phone' ? 1 : 2),
      ]
    }

    case 'leadList': {
      const rest = all.slice(1)
      if (widthClass === 'desktop' || widthClass === 'wide') {
        const under = balanceSplit(
          width,
          SPACING[widthClass].gap,
          rest,
          hasPicture,
        )
        return [
          {
            type: 'split',
            lead: 0,
            under,
            rows: rest.filter(i => !under.includes(i)),
          },
        ]
      }
      return [
        {type: 'large', index: 0},
        ...rows(rest, widthClass === 'tablet' ? 2 : 1),
      ]
    }

    case 'mediumRow': {
      const pictured = all.filter(i => hasPicture[i])
      const rest = all.filter(i => !hasPicture[i])
      if (widthClass === 'phone' || widthClass === 'tablet') {
        return [
          ...(pictured.length ? [shelf('medium', pictured)] : []),
          ...rows(rest, 1),
        ]
      }
      const columns = widthClass === 'wide' && pictured.length >= 4 ? 4 : 3
      const inGrid = pictured.slice(0, columns)
      const left = all.filter(i => !inGrid.includes(i))
      return [
        ...(inGrid.length
          ? [
              {
                type: 'grid' as const,
                size: 'medium' as const,
                columns,
                indices: inGrid,
              },
            ]
          : []),
        ...rows(left, listColumns(widthClass)),
      ]
    }

    case 'smallRow': {
      const pictured = all.filter(i => hasPicture[i])
      const rest = all.filter(i => !hasPicture[i])
      const fitsSix = (width - 5 * gap) / 6 >= MIN_SMALL_WIDTH
      if (fitsSix && pictured.length > 0) {
        const inGrid = pictured.slice(0, 6)
        const left = all.filter(i => !inGrid.includes(i))
        return [
          {type: 'grid', size: 'small', columns: 6, indices: inGrid},
          ...rows(left, listColumns(widthClass)),
        ]
      }
      return [
        ...(pictured.length ? [shelf('small', pictured)] : []),
        ...rows(rest, 1),
      ]
    }

    case 'shelf':
      return [shelf('medium', all)]

    case 'ranked':
      return rows(all, widthClass === 'phone' ? 1 : 2, true)

    case 'list':
      return rows(
        all,
        widthClass === 'wide' ? 3 : widthClass === 'desktop' ? 2 : 1,
      )

    case 'coverRow': {
      const columns = coverColumns(width, gap, coverSize)
      if (count <= columns) {
        return [
          {type: 'grid', size: coverSize, columns, indices: all, fill: true},
        ]
      }
      const perView = columns + COVER_PEEK
      return [
        {
          type: 'shelf',
          size: coverSize,
          perView,
          indices: all,
          itemWidth: (width - gap * columns) / perView,
        },
      ]
    }

    case 'coverGrid':
      return [
        {
          type: 'grid',
          size: coverSize,
          columns: coverColumns(width, gap, coverSize),
          indices: all,
          fill: true,
        },
      ]

    case 'column': {
      const first = all.find(i => hasPicture[i])
      if (first === undefined) return rows(all, 1)
      return [
        {type: 'grid', size: 'small', columns: 1, indices: [first]},
        ...rows(
          all.filter(i => i !== first),
          1,
        ),
      ]
    }
  }
}

/**
 * How many covers of a size fit side by side at their minimum width, from one
 * up to five.
 */
export function coverColumns(width: number, gap: number, size: CoverSize) {
  const fit = Math.floor((width + gap) / (COVER_MIN_WIDTH[size] + gap))
  return Math.max(1, Math.min(MAX_COVER_COLUMNS, fit))
}

/**
 * Splits indices into `columns` runs, filling each column before the next,
 * so a ranked list reads 1-5 then 6-10.
 */
export function splitColumns<T>(items: readonly T[], columns: number): T[][] {
  const per = Math.ceil(items.length / columns)
  return range(0, columns)
    .map(c => items.slice(c * per, (c + 1) * per))
    .filter(column => column.length > 0)
}

/*
 * Rough heights for balancing a split, in pixels: a side-by-side large card
 * runs about 0.4 of its width tall, a medium card is a 16:9 picture plus about
 * 150 of text, and a list row with its 3:2 thumbnail about 100.
 */
const SPLIT_LARGE_RATIO = 0.4
const MEDIUM_TEXT_HEIGHT = 150
const LIST_ROW_HEIGHT = 100
/** A split's list keeps at least this many rows beside the large card. */
const SPLIT_MIN_ROWS = 3

/**
 * How many of a split's items move under the large card as medium cards, in
 * pairs (none, 1x2 or 2x2), so that the large card's column and the list
 * beside it end as close to level as they can. Only pictured items move, most
 * important first.
 */
export function balanceSplit(
  width: number,
  gap: number,
  rest: number[],
  hasPicture: readonly boolean[],
): number[] {
  const leadWidth = ((width - gap) * 2) / 3
  const cellWidth = (leadWidth - gap) / 2
  const leadHeight = leadWidth * SPLIT_LARGE_RATIO
  const mediumHeight = (cellWidth * 9) / 16 + MEDIUM_TEXT_HEIGHT
  const pictured = rest.filter(i => hasPicture[i])
  let best: number[] = []
  let bestGap = Infinity
  for (const count of [0, 2, 4]) {
    if (count > pictured.length || rest.length - count < SPLIT_MIN_ROWS) break
    const left = leadHeight + (count / 2) * (mediumHeight + gap)
    const right = (rest.length - count) * LIST_ROW_HEIGHT
    const difference = Math.abs(left - right)
    if (difference < bestGap) {
      bestGap = difference
      best = pictured.slice(0, count)
    }
  }
  return best
}

/** The width of one shelf card, never narrower than the small minimum. */
export function shelfItemWidth(width: number, perView: number, gap: number) {
  const visibleGaps = Math.floor(perView)
  return Math.max(MIN_SMALL_WIDTH - 10, (width - gap * visibleGaps) / perView)
}
