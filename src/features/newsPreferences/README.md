# News preferences

What the reader has told us about the news they want: where they live, other
places they follow, the languages in which they read the news, the topics they want
more of, and the name Today greets them by. The first run asks for all of it
on one page (`src/screens/TodaySetup`), and the same form is a sheet over Today
(“Change what’s in Today”) and a page in Settings (`/settings/today`).

Publications are not stored here. Following one is a real Bluesky follow, and
Today reads follows from the publication profiles.

## Where it lives

`useNewsPreferences()` in `index.ts` is the only way in. It returns the
preferences, `update(partial)` and `reset()`.

**Interim: on this device only.** Preferences are kept in the device's account
storage (`src/storage/schema.ts`, key `newsPreferences`, per account DID).
They do not follow the reader to another device, and signing in on a new device
runs the first run again.

We chose this over a Bluesky record because a record in the reader's
repository is public, and it would say where they live. Moving them to the
account, privately, is **EUR-787**. Only `index.ts` needs to change: keep the
hook's shape and read and write the new store there. Look for
`HOOK(onboarding, EUR-787)`.

## Files

| File | What it does |
| --- | --- |
| `types.ts` | The stored shape and its defaults (EU and English) |
| `places.ts` | Countries, continents, the EU and global; place and language suggestions and search |
| `names.ts` | Place and language names in the reader's language, from `Intl.DisplayNames` |
| `suggest.ts` | Suggested publications, as Local and specialist and Widely read |
| `today.ts` | Which places get a Today section, and the setup page's progress |
| `components/PreferencesForm.tsx` | The questions, shared by the first run, the sheet and Settings |
| `components/PlacePickers.tsx` | Place search (wide screens) and the place sheet (phones) |
| `components/Preparing.tsx` | The one-time moment between the questions and Today |
| `components/PreferencesSheet.tsx` | The form over Today |
| `components/StartOnboardingLink.tsx` | **Temporary.** Sidebar link that restarts the first run, for testing. Remove before release (EUR-778) |

## How Today uses them

- **Home** is the Your place section and boosts local stories in Top stories.
- **Other places** each get a section after Your place. Countries are filtered
  by the news service; the EU is filtered on the device from the day's
  stories. Global and continents are saved but add no section until the news
  service can filter by region (`HOOK(onboarding, EUR-777)`).
- **Languages** are sent as `lang`, so each story leads with an article the
  reader can read. Before the first run, Today uses Bluesky's content languages.
- **Topics** each get a section, all of them. Before the reader chooses, Today
  shows the three busiest themes.
- **Followed publications** are sent as `boost`, and their stories rank higher.
- **Name** greets the reader. Empty means no name; not set means the first word
  of the Bluesky display name.

`onboarded` is `done` or `skipped` once the first run ends, and `welcomed`
is false until the reader leaves their first Today, which shows a welcome
instead of the usual greeting.
