/*
 * Sample data for the Today preview. There is no weather, sport-results or
 * podcast source yet, and no way to follow a story or see what the people you
 * follow are discussing, so the preview shows these made-up values in
 * development builds only. Real sources: EUR-774 (weather), EUR-775 (sport
 * results), EUR-776 (podcasts and audio), EUR-777 (the reader's place).
 */

/*
 * HOOK(today-samples): every sample in this file is gated by this flag. Remove
 * each sample, and its use in screens/TodayScreen, once its real source is
 * wired; delete the file when none are left.
 */
/** Sample data only appears in development builds. */
export const SHOW_TODAY_SAMPLES = __DEV__

/*
 * HOOK(onboarding, EUR-777): hardcoded Berlin. Comes from the reader's saved
 * place.
 */
/** Where the sample weather is for, until onboarding asks (EUR-777). */
export const SAMPLE_WEATHER_PLACE = 'Berlin'

/*
 * HOOK(weather, EUR-774): WeatherCondition and SampleWeather are the shape
 * WeatherCard draws. Keep them (renamed) as the weather client's output and map
 * the provider's conditions onto them.
 */
export type WeatherCondition = 'sun' | 'partCloud' | 'cloud' | 'rain' | 'snow'

export type SampleWeather = {
  place: string
  temperature: number
  condition: WeatherCondition
  high: number
  low: number
  /** The next hours, from the current one. */
  hours: {hour: number; temperature: number; condition: WeatherCondition}[]
}

export const SAMPLE_WEATHER: SampleWeather = {
  place: SAMPLE_WEATHER_PLACE,
  temperature: 3,
  condition: 'partCloud',
  high: 5,
  low: -1,
  hours: [
    {hour: 0, temperature: 3, condition: 'partCloud'},
    {hour: 1, temperature: 4, condition: 'partCloud'},
    {hour: 2, temperature: 5, condition: 'sun'},
    {hour: 3, temperature: 4, condition: 'cloud'},
    {hour: 4, temperature: 2, condition: 'rain'},
  ],
}

/*
 * HOOK(sport, EUR-775): the shape SportResults draws. Map the sport-results
 * source onto it.
 */
export type SampleResult = {
  key: string
  competition: string
  home: string
  away: string
  homeScore: number
  awayScore: number
  /** "FT", "HT" or a minute such as "67′". */
  status: string
}

/** Top results for the reader's country and big international events. */
export const SAMPLE_RESULTS: {title: string; results: SampleResult[]}[] = [
  {
    title: 'Germany',
    results: [
      {
        key: 'bl-1',
        competition: 'Bundesliga',
        home: 'Bayer Leverkusen',
        away: 'VfB Stuttgart',
        homeScore: 2,
        awayScore: 1,
        status: 'FT',
      },
      {
        key: 'bl-2',
        competition: 'Bundesliga',
        home: 'RB Leipzig',
        away: 'SC Freiburg',
        homeScore: 0,
        awayScore: 0,
        status: 'FT',
      },
    ],
  },
  {
    title: 'International',
    results: [
      {
        key: 'cl-1',
        competition: 'Champions League',
        home: 'Bayern Munich',
        away: 'Inter',
        homeScore: 3,
        awayScore: 2,
        status: 'FT',
      },
      {
        key: 'cl-2',
        competition: 'Champions League',
        home: 'Ajax',
        away: 'Atlético Madrid',
        homeScore: 1,
        awayScore: 1,
        status: 'FT',
      },
    ],
  },
]

/*
 * HOOK(podcasts, EUR-776): the shape AudioCard draws. Real episodes will also
 * need artwork and an audio URL or link in place of `hue`.
 */
export type SampleEpisode = {
  key: string
  show: string
  title: string
  minutes: number
  /** Hue of the artwork tile, 0 to 360. */
  hue: number
}

export const SAMPLE_EPISODES: SampleEpisode[] = [
  {
    key: 'ep-1',
    show: 'Europe Tonight',
    title: 'What the budget deal means for the next five years',
    minutes: 24,
    hue: 210,
  },
  {
    key: 'ep-2',
    show: 'The Climate Desk',
    title: 'Why Europe’s winters are getting harder to forecast',
    minutes: 31,
    hue: 160,
  },
  {
    key: 'ep-3',
    show: 'Tech in Ten',
    title: 'Who owns your data once it crosses a border?',
    minutes: 10,
    hue: 270,
  },
]

/*
 * HOOK(social, EUR-762): made-up names. See the HOOK on the discussing lines in
 * screens/TodayScreen.
 */
/** Names of people you follow, for “discussing this” on a few cards. */
export const SAMPLE_DISCUSSING = [
  ['Anna', 'Jonas'],
  ['Lea'],
  ['Mila', 'Tom', 'Sofie'],
] as const

/** Which positions in an edition get a sample “discussing this” line. */
export const SAMPLE_DISCUSSING_POSITIONS = [0, 3, 8] as const
