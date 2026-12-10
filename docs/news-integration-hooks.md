# News integration hooks

The news app (Today, Stories, the story and article pages, Publications) was built
ahead of several data sources. Where hardcoded, sample or stand-in data takes
the place of a future integration, the code carries a comment tagged:

```
HOOK(<area>, <Linear ticket>): what is stubbed. What replaces it and where the data should come from.
```

Find them all with:

```bash
grep -rn "HOOK(" src
```

or one area, e.g. `grep -rn "HOOK(weather" src`. Line numbers drift, so this
index lists files, not lines. When you wire an integration, delete its HOOK
comments (and any sample data they point to) in the same change, and update
this file.

Sample data on Today only shows in development builds (`SHOW_TODAY_SAMPLES` in
`src/features/today/sample.ts`); production builds leave those sections out.

## Areas

### `onboarding` – the reader's choices (epic EUR-778, saved by EUR-787, editable in EUR-786)

| Choice | Ticket | Stand-in today | Files |
| --- | --- | --- | --- |
| Name for the greeting | EUR-780 | First word of the Bluesky display name | `src/screens/TodayScreen/index.tsx` |
| Place (country, city) | EUR-777 | Germany / Berlin, a local country pill that is not saved, a fixed country list | `src/screens/TodayScreen/index.tsx`, `src/features/today/components/PlaceMenu.tsx`, `src/features/today/sample.ts` |
| News languages | EUR-781 | Bluesky's content-language setting | `src/screens/TodayScreen/index.tsx`, `src/screens/Stories/index.tsx`, `src/features/stories/language.ts` (used by every story card, story and article page) |
| Topics | EUR-782 | The themes with the most stories today | `src/screens/TodayScreen/index.tsx`, `src/features/today/plan.ts`, `src/screens/Stories/index.tsx` |
| Trusted outlets | EUR-783 | Not applied anywhere | `src/screens/TodayScreen/index.tsx` (and the Stories theme groups) |
| Followed stories | EUR-784, EUR-763 | A slice of Top stories, dev builds only | `src/screens/TodayScreen/index.tsx` |
| Publications by the reader's choices | EUR-790, EUR-802 | Device country, Bluesky content languages, the themes with the most stories today | `src/screens/Publisher/Directory.tsx` |

### `social` – Bluesky signals from the reader's network (EUR-762, EUR-758)

- “Anna and Jonas are discussing this” on Today cards is made up:
  `src/screens/TodayScreen/index.tsx`, `src/features/today/sample.ts`,
  `src/features/today/components/TodayStorySlot.tsx`.
- Most discussed (Today and the Stories tab) uses the news service's own
  `discussed` sort, not the reader's network:
  `src/screens/TodayScreen/index.tsx`, `src/screens/Stories/index.tsx`.
- The conversation's People you follow tier only sees posts the service
  linked to the coverage: `src/features/stories/conversation.ts`.

### `weather` – EUR-774

Sample Berlin weather in the Today welcome or sidebar:
`src/features/today/sample.ts`, `src/features/today/components/WeatherCard.tsx`,
`src/screens/TodayScreen/index.tsx`. Depends on the reader's place (EUR-777).

### `sport` – EUR-775

Sample results above the Sport section:
`src/features/today/sample.ts`, `src/features/today/components/SportResults.tsx`,
`src/screens/TodayScreen/index.tsx`.

### `podcasts` – EUR-776

Sample episodes in Listen. The section is hidden for now (`SHOW_LISTEN = false`
in the Today screen); turn it on when real episodes arrive:
`src/features/today/sample.ts`, `src/features/today/components/AudioCard.tsx`,
`src/screens/TodayScreen/index.tsx`.

### `video` – EUR-580, EUR-766

The news API does not mark articles as video, so Watch reads video posts from
publishers' Bluesky accounts, with no duration: `src/screens/TodayScreen/index.tsx`,
`src/features/stories/conversation.ts`.

### `live` – no ticket yet

`VideoCard` can draw a live stream with viewer counts, but nothing produces one:
`src/components/news/types.ts`.

### `outlets` – Publications data from the news service (EUR-797, EUR-803)

- Follower counts and follows come from loading every publisher profile:
  `src/screens/Publisher/Directory.tsx`.
- Kind and reach (local, national, international) are guessed from the API's
  free-text kind; there is no ownership data, so nothing is marked
  independent: `src/features/publishers/publications.ts`.
- The full list filters and searches the whole registry on the device:
  `src/screens/Publisher/AllPublications.tsx`.

### `today-samples`

The flag that gates every Today sample: `src/features/today/sample.ts`. Delete
the file once nothing uses it.

## Not hooks

The dev-only design previews (`src/screens/Stories/Preview.tsx`,
`SectionsPreview.tsx`, `ComponentSheet.tsx`, with
`src/features/stories/preview/`) use fixtures on purpose and are not shipped.
