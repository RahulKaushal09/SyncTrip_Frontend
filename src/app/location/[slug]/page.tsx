// src/app/location/[slug]/page.tsx
import { cache } from 'react';
import { Metadata } from 'next';
import { notFound, permanentRedirect } from 'next/navigation';
import LocationGuide from '@/components/LocationGuide/LocationGuide';
import GuideLinksStrip, { guideCitiesIn } from '@/components/CityGuide/GuideLinksStrip';
import { getPlaces, stateCounts } from '@/lib/explorePlaces';
import { mapPreviousIdsWithNew } from '@/constants/mapPreviousIdsWithNew';
import {
    areaName, currentSeo, fetchHappening, fetchLocationBySlug, fetchLocationIndex, fetchPlaces, isIndexable, nearbyLocations,
} from '@/lib/locationPage';
import { ApiService } from '@/utils/api.utils';
import { locationJsonLd } from './jsonLd';

interface Props {
    params: Promise<{ slug: string }>;
}

export const viewport = {
    width: 'device-width',
    initialScale: 1,
};

/** Panel edits refresh a page at once through /refresh-location; a day is only the fallback. */
export const revalidate = 86400;
export const dynamicParams = true;

/**
 * One lookup per slug, shared by generateMetadata and the page: the location, or the address an old
 * link should move to. Old links are:
 *   - an address the location had before it was renamed (the API answers with its current slug);
 *   - "<uuid>_<words>", the first shape these URLs had;
 *   - underscores where the slug now has hyphens (yulla_kanda).
 * An underscore on its own does not make a link old: if the slug exists, it is the page.
 */
const getLocation = cache(async (slug: string) => {
    const location = await fetchLocationBySlug(slug);
    if (location) return location.slug && location.slug !== slug ? { moveTo: location.slug } : { location };
    if (!slug.includes('_')) return null;

    const hyphens = slug.replace(/_+/g, '-');
    if (await fetchLocationBySlug(hyphens)) return { moveTo: hyphens };

    const id = mapPreviousIdsWithNew(slug.split('_')[0]);
    if (!/^[0-9a-f-]{20,}$/i.test(id)) return null;
    const byId = await ApiService.fetchLocationByIdServerWithSpecificFields(id, ['slug']);
    return byId?.slug ? { moveTo: byId.slug } : null;
});

const getIndex = cache(() => fetchLocationIndex().catch(() => []));

/** Fit `text` into `max` chars on a word boundary. */
const clip = (text: string, max: number) => {
    if (text.length <= max) return text;
    const cut = text.slice(0, max - 1);
    return `${cut.slice(0, cut.lastIndexOf(' ')).replace(/[,:;\u2013-]+$/, '')}…`;
};

// ✅ pre-build all location slugs at deploy time
export async function generateStaticParams() {
    try {
        const res = await fetch(`${process.env.NEXT_PUBLIC_BACKEND_BASE_URL}/locations/slugs`, { cache: 'force-cache' });
        const slugs: string[] = await res.json();
        return slugs.map((slug) => ({ slug }));
    } catch (err) {
        console.error('generateStaticParams /location failed:', err);
        return [];
    }
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
    const { slug } = await params;
    const found = await getLocation(slug);
    const location = found && 'location' in found ? found.location : null;
    // Never publish a title or canonical for a page that cannot name its own destination.
    if (!location?.title) return { title: 'Destination not found', robots: { index: false, follow: true } };

    const name = location.title;
    const seo = currentSeo(location);
    const places = location.placesToVisit?.length ?? 0;

    // At most 49 characters: the root layout appends " | SyncTrip".
    const withCount = `Things to Do in ${name}: ${places} Places to Visit`;
    const customTitle = seo.title?.replace(/\s*[|\u2013-]\s*SyncTrip\s*$/i, '').trim();
    const title = clip(customTitle || (places >= 5 && withCount.length <= 49 ? withCount : `Things to Do in ${name}`), 49);
    const description = clip(
        seo.metaDescription?.trim()
        || `${places > 0 ? `${places} places to visit in ${name}` : `Plan a trip to ${name}`}`
        + `${location.best_time ? `, best time: ${location.best_time}` : ''}.`
        + ` See the top sights and find travel buddies heading to ${name} on SyncTrip.`,
        155,
    );
    const url = `https://synctrip.in/location/${slug}`;
    const image = location.images?.[0] ?? location.photos?.[0] ?? 'https://synctrip.in/logo_1200.png';

    return {
        title,
        description,
        ...(seo.keywords?.length ? { keywords: seo.keywords.join(', ') } : {}),
        alternates: { canonical: url },
        openGraph: { title, description, url, siteName: 'SyncTrip', locale: 'en_IN', type: 'website', images: [{ url: image, alt: `${name} travel guide` }] },
        twitter: { card: 'summary_large_image', title, description, images: [image], site: '@synctrip', creator: '@synctrip' },
        robots: { index: isIndexable(location), follow: true, 'max-snippet': -1, 'max-image-preview': 'large', 'max-video-preview': -1 },
    };
}

export default async function LocationPage({ params }: Props) {
    const { slug } = await params;
    const found = await getLocation(slug);
    if (!found) return notFound();
    if ('moveTo' in found) permanentRedirect(`/location/${found.moveTo}`);

    const { location } = found;
    const [places, happening, index, explore] = await Promise.all([
        fetchPlaces((location.placesToVisit || []) as string[]),
        fetchHappening(location.id),
        getIndex(),
        getPlaces().catch(() => []),
    ]);
    const here = explore.find((p) => p.slug === slug);
    const stateLink = stateCounts(explore).find((x) => x.name === here?.state && x.href.startsWith('/explore/')) ?? null;
    const state = location.state ?? index.find((l) => l.slug === slug)?.state;

    return (
        <>
            <script
                type="application/ld+json"
                // "<" is escaped so stored text can never close the script tag.
                dangerouslySetInnerHTML={{ __html: JSON.stringify(locationJsonLd({ location, slug, area: areaName({ title: location.title, state, country: location.country }), places, happening })).replace(/</g, '\\u003c') }}
            />
            <LocationGuide location={location} slug={slug} state={state} places={places} happening={happening} nearby={nearbyLocations(index, slug)}
                stateLink={stateLink} cityLinks={<GuideLinksStrip citySlugs={guideCitiesIn(slug.replace(/-/g, ' '))} />} />
        </>
    );
}
