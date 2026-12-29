import { MetadataRoute } from 'next'
import { CITY_PAGES } from '@/data/cityPages'
import { CITY_GUIDES, MIN_INDEXABLE_VENUES } from '@/data/cityGuides'
import { GAMES } from '@/data/games'
import { ClubApiService } from '@/utils/club.api.utils'
import { fetchLocationIndex, isIndexable } from '@/lib/locationPage'
import { getAllGuideVenues, getCityFeed, getCityVenues, venuesForGuide } from '@/lib/cityGuideApi'

const base = 'https://synctrip.in'

// Category subdomains (src/middleware.ts serves them from src/app/hangouts/*).
// Listed here because each subdomain serves THIS robots.txt / sitemap.xml: the middleware
// skips paths with a file extension. The property is the Domain property
// (sc-domain:synctrip.in), so these other-host URLs are allowed; if Search Console warns
// about them, use URL Inspection > Request indexing instead. /joined pages are noindex.
const SUBDOMAIN_PAGES: MetadataRoute.Sitemap = [
    { url: 'https://movies.synctrip.in/', lastModified: new Date(), changeFrequency: 'weekly', priority: 0.9 },
    { url: 'https://hangouts.synctrip.in/', lastModified: new Date(), changeFrequency: 'weekly', priority: 0.9 },
    { url: 'https://sports.synctrip.in/', lastModified: new Date(), changeFrequency: 'weekly', priority: 0.9 },
    // Overlaps synctrip.in/events, which already has its own SEO. Lower priority until it's decided
    // which of the two should be the main one.
    { url: 'https://events.synctrip.in/', lastModified: new Date(), changeFrequency: 'daily', priority: 0.6 },
]

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
    // Fetch blog slugs
    let blogUrls: MetadataRoute.Sitemap = []
    try {
        const res = await fetch(`${process.env.NEXT_PUBLIC_BACKEND_BASE_URL}/blogs/slugs`, { cache: 'force-cache' })
        const slugs: string[] = await res.json()
        blogUrls = slugs.map(slug => ({
            url: `${base}/blogs/${slug}`,
            lastModified: new Date(),
            changeFrequency: 'monthly',
            priority: 0.7,
        }))
    } catch { }

    // Destinations: the same rule as the page's robots tag. A failed fetch throws so the last good
    // sitemap stays up, except while building, where it must not stop a deploy.
    const locations = await fetchLocationIndex().catch((err) => {
        if (process.env.NEXT_PHASE === 'phase-production-build') return []
        throw err
    })
    const locationUrls: MetadataRoute.Sitemap = locations
        .filter(isIndexable)
        .map(l => ({ url: `${base}/location/${l.slug}`, changeFrequency: 'monthly', priority: 0.6 }))

    // Delhi NCR launch cluster - the pages we are actively trying to rank.
    const guideCities = new Set(CITY_GUIDES.map(g => g.citySlug))
    const cityUrls: MetadataRoute.Sitemap = CITY_PAGES.filter(city => !guideCities.has(city.slug)).map(city => ({
        url: `${base}/city/${city.slug}`,
        lastModified: new Date(),
        changeFrequency: 'weekly',
        priority: 0.9,
    }))

    // City guides: hub + activity pages. Activity pages only once they have enough
    // venues to be worth indexing (same rule as their robots meta).
    const guideUrls: MetadataRoute.Sitemap = []
    for (const guide of CITY_GUIDES) {
        guideUrls.push({ url: `${base}/city/${guide.citySlug}`, lastModified: new Date(), changeFrequency: 'daily', priority: 0.9 })
        const venues = await getCityVenues(guide.citySlug).catch(() => [])
        for (const activity of guide.activities) {
            if (venuesForGuide(venues, activity).length < MIN_INDEXABLE_VENUES) continue
            guideUrls.push({ url: `${base}/city/${guide.citySlug}/${activity.slug}`, lastModified: new Date(), changeFrequency: 'daily', priority: 0.85 })
        }
    }

    // One page per venue (/places/<slug>), only once it has real copy.
    const venueUrls: MetadataRoute.Sitemap = (await getAllGuideVenues(CITY_GUIDES.map(g => g.citySlug)).catch(() => []))
        .filter(({ venue }) => (venue.description || '').split(/\s+/).length >= 25)
        .map(({ venue }) => ({ url: `${base}/places/${venue.slug}`, lastModified: new Date(), changeFrequency: 'weekly' as const, priority: 0.7 }))

    // Upcoming SyncTrip club events (/share/club-event/<id>): indexable pages with Event
    // JSON-LD that answer "events today / this weekend" searches. Past events drop out of the
    // feed, so they leave the sitemap on their own.
    const eventFeeds = await Promise.all(CITY_GUIDES.map(g => getCityFeed(g.citySlug, {}, 30).catch(() => ({ events: [], plans: [] }))))
    const eventUrls: MetadataRoute.Sitemap = [...new Set(eventFeeds.flatMap(f => f.events.map(e => e.url)).filter(u => u?.startsWith('/share/club-event/')))]
        .map(u => ({ url: `${base}${u}`, lastModified: new Date(), changeFrequency: 'daily' as const, priority: 0.8 }))

    // Every public club profile (/share/club/<id>): club info plus its past-events timeline.
    const clubUrls: MetadataRoute.Sitemap = (await ClubApiService.getPublicClubs().catch(() => []))
        .map(c => ({ url: `${base}/share/club/${c.id}`, lastModified: new Date(), changeFrequency: 'weekly' as const, priority: 0.7 }))

    return [
        { url: base, lastModified: new Date(), changeFrequency: 'weekly', priority: 1.0 },
        { url: `${base}/explore`, lastModified: new Date(), changeFrequency: 'daily', priority: 0.9 },
        { url: `${base}/explore/plans`, lastModified: new Date(), changeFrequency: 'daily', priority: 0.9 },
        ...cityUrls,
        ...guideUrls,
        ...venueUrls,
        ...eventUrls,
        ...clubUrls,
        { url: `${base}/events`, lastModified: new Date(), changeFrequency: 'daily', priority: 0.9 },
        { url: `${base}/games`, lastModified: new Date(), changeFrequency: 'weekly', priority: 0.8 },
        ...GAMES.map(g => ({ url: `${base}/games/${g.slug}`, lastModified: new Date(), changeFrequency: 'monthly' as const, priority: 0.7 })),
        { url: `${base}/friendship-app`, lastModified: new Date(), changeFrequency: 'weekly', priority: 0.9 },
        { url: `${base}/blogs`, lastModified: new Date(), changeFrequency: 'daily', priority: 0.8 },
        { url: `${base}/about`, lastModified: new Date(), changeFrequency: 'monthly', priority: 0.5 },
        ...SUBDOMAIN_PAGES,
        ...blogUrls,
        ...locationUrls,
    ]
}
