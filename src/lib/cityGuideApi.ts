import { IMAGE_BASE_URL } from "@/constants/images";
import { API_CONFIG } from "@/constants/config";
import { withBuyablePrices } from "@/lib/buyablePrice";
import type { ActivityGuide, GuideFeedFilter } from "@/data/cityGuides";

/** Public venue shape returned by GET /api/city-guide/:city/venues */
export type GuideVenue = {
  id: string;
  slug: string;
  name: string;
  area: string;
  locality: string;
  activities: string[];
  pages: string[];
  description: string;
  priceNote: string;
  hours: string;
  bestFor: string[];
  photos: { src: string; alt: string }[];
  syncTripHosted: boolean;
  featured: boolean;
  mapsUrl: string | null;
  plan: {
    locationId: string;
    venueName: string;
    googlePlaceId: string | null;
    category: "sports" | "outing";
    sportType: string | null;
    outingType: string | null;
  };
};

export type GuideEvent = {
  id: string;
  title: string;
  startsAt: string;
  endsAt: string;
  venueName: string;
  locality: string;
  clubName: string;
  activity: string;
  skillLevel: string;
  isFree: boolean;
  price: number;
  /** Missing on older API responses. */
  capacity?: number;
  seatsLeft: number;
  soldOut: boolean;
  image: string | null;
  url: string;
};

export type GuidePlan = {
  id: string;
  type: "outing" | "sports";
  kind: string;
  title: string;
  date: string;
  time: string;
  venueName: string;
  spotsLeft: number;
  going: number;
  url: string;
};

export type GuideFeed = { events: GuideEvent[]; plans: GuidePlan[] };

/** House style: "9 AM-11 PM", never a long dash. */
const dashes = (t: string | null | undefined) => (t ?? "").replace(/\s*\u2014\s*/g, " - ").replace(/\u2013/g, "-");

/** A server without its image address set sends "undefined/photo.jpg"; the photo itself is on our CDN. */
export const fixPhoto = (src: string) => src.replace(/^(?:undefined|null)\//, `${IMAGE_BASE_URL}/`);

const BASE = API_CONFIG.BACKEND_BASE_URL;

/** Venues change only when edited in the panel. */
const VENUES_REVALIDATE = 1800;
/** Events and plans fill up through the day. */
const FEED_REVALIDATE = 600;

/**
 * Throws on API failure at request/revalidation time, so Next.js keeps serving the
 * last good page instead of caching an empty (and therefore noindex) one. During
 * `next build` it returns [] so a backend blip can't fail a deploy.
 */
export async function getCityVenues(citySlug: string): Promise<GuideVenue[]> {
  const isBuild = process.env.NEXT_PHASE === "phase-production-build";
  try {
    const res = await fetch(`${BASE}/city-guide/${encodeURIComponent(citySlug)}/venues`, {
      next: { revalidate: VENUES_REVALIDATE, tags: [`city-guide-venues-${citySlug}`] },
    });
    if (!res.ok) throw new Error(`city-guide venues ${res.status}`);
    const data = await res.json();
    const venues: GuideVenue[] = Array.isArray(data?.venues) ? data.venues : [];
    // Only what the pages show: the API also sends a photo credit, which we don't display.
    return venues.map((v) => ({ ...v, hours: dashes(v.hours), priceNote: dashes(v.priceNote), description: dashes(v.description), photos: (v.photos || []).filter((p) => p.src).map(({ src, alt }) => ({ src: fixPhoto(src), alt })) }));
  } catch (err) {
    // The testing server has no venues, so local pages show their "no places yet" state.
    if (isBuild || process.env.NODE_ENV === "development") return [];
    throw err;
  }
}

export async function getCityFeed(citySlug: string, filter: GuideFeedFilter = {}, limit = 8): Promise<GuideFeed> {
  const params = new URLSearchParams({ days: "21", limit: String(limit) });
  if (filter.activities?.length) params.set("activities", filter.activities.join(","));
  if (filter.sports?.length) params.set("sports", filter.sports.join(","));
  if (filter.outings?.length) params.set("outings", filter.outings.join(","));
  try {
    const res = await fetch(`${BASE}/city-guide/${encodeURIComponent(citySlug)}/feed?${params}`, {
      next: { revalidate: FEED_REVALIDATE },
    });
    if (!res.ok) return { events: [], plans: [] };
    const data = await res.json();
    return {
      events: await withBuyablePrices(((data?.events || []) as GuideEvent[]).map((e) => ({ ...e, image: e.image ? fixPhoto(e.image) : null }))),
      plans: data?.plans || [],
    };
  } catch {
    return { events: [], plans: [] };
  }
}

/** Venues for one activity page: tagged with the page, or sharing one of its activities. */
export function venuesForGuide(all: GuideVenue[], guide: ActivityGuide): GuideVenue[] {
  const pages = new Set(guide.venuePages);
  const acts = new Set(guide.venueActivities || []);
  const primary = all.filter((v) => v.pages.some((p) => pages.has(p)));
  const secondary = all.filter((v) => !primary.includes(v) && v.activities.some((a) => acts.has(a)));
  return [...primary, ...secondary];
}

/* ───────────────────────── Venue pages (/places/<slug>) ───────────────────────── */

/** Every venue across the guide cities, tagged with its city guide slug. */
export async function getAllGuideVenues(citySlugs: string[]): Promise<{ citySlug: string; venue: GuideVenue }[]> {
  const lists = await Promise.all(citySlugs.map((c) => getCityVenues(c).catch(() => [] as GuideVenue[])));
  return lists.flatMap((venues, i) => venues.map((venue) => ({ citySlug: citySlugs[i], venue })));
}

/** Upcoming events/plans at one venue, matched on the venue name the host typed. */
export function feedAtVenue(feed: GuideFeed, venue: GuideVenue): GuideFeed {
  const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
  const name = norm(venue.name);
  const first = name.split(" ").slice(0, 2).join(" ");
  const match = (v: string) => {
    const n = norm(v || "");
    return !!n && (n.includes(name) || name.includes(n) || (first.length > 4 && n.includes(first)));
  };
  return { events: feed.events.filter((e) => match(e.venueName)), plans: feed.plans.filter((p) => match(p.venueName)) };
}
