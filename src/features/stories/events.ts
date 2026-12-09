import {type DutchEvent} from '#/features/news/dutch/types'

/**
 * A story's events, newest day first. The service documents day order but
 * has sent most recent first too, so the app sorts. Events of the same day
 * keep the order they came in.
 */
export function sortEventsNewestFirst<T extends Pick<DutchEvent, 'day'>>(
  events: readonly T[],
): T[] {
  return events
    .map((event, index) => ({event, index}))
    .sort(
      (x, y) =>
        (x.event.day < y.event.day ? 1 : x.event.day > y.event.day ? -1 : 0) ||
        x.index - y.index,
    )
    .map(({event}) => event)
}
