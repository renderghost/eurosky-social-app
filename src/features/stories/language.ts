import {type DutchArticle, type DutchThread} from '#/features/news/dutch/types'

/** The article a story is shown by, and the image to show with it. */
export type ReaderArticle = {
  article: DutchArticle
  imageUrl: string | null
}

/** `en-GB` and `en` are the same language for picking an article. */
function primaryLanguage(code: string | null | undefined): string | undefined {
  return code ? code.split(/[-_]/)[0].toLowerCase() : undefined
}

/**
 * The story's articles in the order the pick looks at them: the story's lead,
 * then each event's lead and articles, in the order the service sent them.
 */
function candidates(story: Pick<DutchThread, 'lead' | 'events'>) {
  const articles: DutchArticle[] = []
  if (story.lead) articles.push(story.lead)
  for (const event of story.events) {
    if (event.lead) articles.push(event.lead)
    articles.push(...event.articles)
  }
  return articles
}

/*
 * HOOK(onboarding, EUR-781): every caller passes Bluesky's content languages.
 * Pass the news languages chosen in onboarding once stored.
 */
/**
 * The article a reader sees a story by: the first titled article in the first
 * of their content languages that has one, else the story's lead. Its image,
 * else the lead's, else the first image any other outlet has on the story.
 *
 * The service can pick this itself (`lang`, `leadIn`) but drops the stories
 * with no article in those languages, so the app picks instead.
 */
export function pickReaderArticle(
  story: Pick<DutchThread, 'lead' | 'events'>,
  contentLanguages: readonly string[],
): ReaderArticle | null {
  const lead = story.lead
  const articles = candidates(story)
  let picked: DutchArticle | undefined
  for (const language of contentLanguages) {
    const wanted = primaryLanguage(language)
    picked = articles.find(
      article => !!article.title && primaryLanguage(article.lang) === wanted,
    )
    if (picked) break
  }
  const article = picked ?? lead ?? articles.find(a => !!a.title)
  if (!article) return null
  return {
    article,
    imageUrl:
      article.imageUrl ||
      lead?.imageUrl ||
      articles.find(other => !!other.imageUrl)?.imageUrl ||
      null,
  }
}
