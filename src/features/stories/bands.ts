import {type StoryCardModel} from './card'

/** A group's cards as `StoryBands` lays them out. */
export type StoryBandLayout = {
  hero: StoryCardModel | undefined
  two: StoryCardModel[]
  three: StoryCardModel[]
  rows: StoryCardModel[]
}

/**
 * Places a group's cards, most important first. The hero is always the most
 * important story, with or without a picture. The two bands are picture-led,
 * so they hold only the next stories that have one, and a story without one
 * never sits beside a picture. When no story after the hero has a picture,
 * the bands are all text. The rest become rows, in importance order.
 */
export function arrangeStoryBands(
  cards: readonly StoryCardModel[],
): StoryBandLayout {
  const [hero, ...rest] = cards
  const withImage = rest.filter(card => !!card.imageUrl)
  const bandable = withImage.length > 0 ? withImage : rest
  const banded = new Set(bandable.slice(0, 5).map(card => card.key))
  /* Keep importance order within the bands. */
  const inBands = rest.filter(card => banded.has(card.key))
  return {
    hero,
    two: inBands.slice(0, 2),
    three: inBands.slice(2, 5),
    rows: rest.filter(card => !banded.has(card.key)),
  }
}
