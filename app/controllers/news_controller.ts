import type { HttpContext } from '@adonisjs/core/http'

interface NewsArticle {
  title: string
  description: string
  url: string
  publishedAt: string
  source: { name: string }
}

const FALLBACK_ALERTS: NewsArticle[] = [
  {
    title: 'Heavy monsoon rainfall warning issued across Assam river basins',
    description:
      'State disaster management teams placed on standby for low-lying flood evacuation and medical kit pre-positioning.',
    url: 'https://ndma.gov.in',
    publishedAt: new Date().toISOString(),
    source: { name: 'NDMA Advisory' },
  },
  {
    title: 'Coastal cyclone preparedness drill activated for Odisha shoreline',
    description:
      'Local response units coordinating shelter logistics, drinking water distribution, and emergency communications.',
    url: 'https://ndma.gov.in',
    publishedAt: new Date().toISOString(),
    source: { name: 'Relief Monitor' },
  },
  {
    title: 'Landslide clearance and medical relief update in Uttarakhand hills',
    description:
      'Emergency teams assisting stranded travelers with first aid and alternate route guidance.',
    url: 'https://ndma.gov.in',
    publishedAt: new Date().toISOString(),
    source: { name: 'Emergency Bulletin' },
  },
]

let cachedArticles: NewsArticle[] | null = null
let cachedAt = 0
const CACHE_TTL_MS = 10 * 60 * 1000

export default class NewsController {
  async index({ response }: HttpContext) {
    if (cachedArticles && Date.now() - cachedAt < CACHE_TTL_MS) {
      return response.ok({ articles: cachedArticles, source: 'cache' })
    }

    try {
      const controller = new AbortController()
      const timeout = setTimeout(() => controller.abort(), 5000)
      const res = await fetch(
        'https://newsapi.org/v2/everything?q=(India OR Assam OR Uttarakhand OR Bihar OR Kerala OR Odisha) AND (earthquake OR flood OR cyclone OR landslide)&language=en&sortBy=publishedAt&apiKey=60b5954d65694e3182b0aeffa60036e6',
        { signal: controller.signal }
      )
      clearTimeout(timeout)

      if (res.ok) {
        const data = (await res.json()) as { articles?: NewsArticle[] }
        if (Array.isArray(data.articles) && data.articles.length > 0) {
          cachedArticles = data.articles
          cachedAt = Date.now()
          return response.ok({ articles: cachedArticles, source: 'newsapi' })
        }
      }
    } catch {
      // Fallback gracefully below
    }

    return response.ok({
      articles: cachedArticles || FALLBACK_ALERTS,
      source: 'fallback',
    })
  }
}
