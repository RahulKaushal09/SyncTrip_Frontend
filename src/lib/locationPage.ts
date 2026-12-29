import { API_CONFIG } from "@/constants/config";
import type { Location, PlacesToVisit } from "@/types";

/**
 * Data and rules for /location/<slug>. The page's robots tag and the sitemap both use
 * `isIndexable`, so they can never disagree about which destinations Google should see.
 */

const BASE = API_CONFIG.BACKEND_BASE_URL;
const isBuild = () => process.env.NEXT_PHASE === "phase-production-build";

/** Edits in the panel refresh a page at once (/refresh-location); this is the fallback. */
export const LOCATION_INDEX_TAG = "location-index";

/* ---------------- Fetching ---------------- */

/**
 * null only when the API says there is no such location. Any other failure throws, so Next.js keeps
 * serving the last good page; returning null for a short API outage would cache a 404 over it.
 */
export async function fetchLocationBySlug(slug: string): Promise<Location | null> {
  try {
    const res = await fetch(`${BASE}/locations/slug/${encodeURIComponent(slug)}`);
    if (res.status === 404) return null;
    if (!res.ok) throw new Error(`location ${slug}: ${res.status}`);
    return await res.json();
  } catch (err) {
    if (isBuild()) return null;
    throw err;
  }
}

/** `summary` is our own text (see the API); the copied descriptions never reach the website. */
export type GuidePlace = PlacesToVisit & { summary?: string };

export async function fetchPlaces(ids: string[]): Promise<GuidePlace[]> {
  if (!ids.length) return [];
  try {
    const res = await fetch(`${BASE}/places/getPlacesByIds`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ placeIds: ids }),
    });
    if (!res.ok) throw new Error(`places: ${res.status}`);
    const places: GuidePlace[] = await res.json();
    // Keep the order set in the panel.
    const at = new Map(ids.map((id, i) => [id, i]));
    return places.sort((a, b) => (at.get(a.id) ?? 0) - (at.get(b.id) ?? 0));
  } catch (err) {
    if (isBuild()) return [];
    throw err;
  }
}

export type HappeningEvent = {
  id: string;
  title: string;
  startsAt: string;
  endsAt: string;
  venueName: string;
  locality: string;
  clubName: string;
  price: number;
  soldOut: boolean;
  image: string | null;
  url: string;
};
/** Free member plans: dates only. They open in the app, never on the website. */
export type HappeningPlan = { startDate: string; endDate: string };
export type Happening = { events: HappeningEvent[]; plans: HappeningPlan[] };

export async function fetchHappening(locationId: string): Promise<Happening> {
  try {
    const res = await fetch(`${BASE}/locations/happening/${locationId}`, { next: { revalidate: 900 } });
    if (!res.ok) return { events: [], plans: [] };
    const data = await res.json();
    return { events: data?.events || [], plans: data?.plans || [] };
  } catch {
    return { events: [], plans: [] };
  }
}

export type LocationIndexRow = {
  title: string;
  slug: string;
  state?: string | null;
  country?: string | null;
  description?: string;
  placesToVisit?: string[];
};

/** Every location in one light list: for the sitemap, state names and "nearby" links. */
export async function fetchLocationIndex(): Promise<LocationIndexRow[]> {
  const res = await fetch(`${BASE}/locations/getAllLocationsDynamicByFields`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ skip: 0, limit: 5000, fields: ["title", "slug", "state", "country", "description", "placesToVisit"] }),
    next: { revalidate: 3600, tags: [LOCATION_INDEX_TAG] },
  });
  if (!res.ok) throw new Error(`location index: ${res.status}`);
  const data = await res.json();
  return (data?.locations || []).filter((l: LocationIndexRow) => l.slug && l.title);
}

/* ---------------- Indexing ---------------- */

/**
 * India-first: a young domain cannot spend its crawl budget on Basel and Pigeon Forge. These two are
 * abroad but asked for by users and written properly. Add others only when their pages are complete.
 */
const ABROAD_INDEXED = new Set(["phuket", "bangkok"]);
const MIN_DESCRIPTION_WORDS = 30;

const words = (s?: string) => (s || "").trim().split(/\s+/).filter(Boolean).length;
const isIndia = (country?: string | null) => (country ?? "India").trim().toLowerCase() === "india";

/** A destination may have no places yet, but it must say something about itself. */
export function isIndexable(l: { title?: string; country?: string | null; description?: string }): boolean {
  const known = isIndia(l.country) || ABROAD_INDEXED.has((l.title || "").trim().toLowerCase());
  return known && words(l.description) >= MIN_DESCRIPTION_WORDS;
}

/* ---------------- Text ---------------- */

const STATE_NAMES: Record<string, string> = {
  "maharashtra goa": "Maharashtra",
  chattisgarh: "Chhattisgarh",
  "jammu and-kashmir": "Jammu and Kashmir",
  "jammu & kashmir": "Jammu and Kashmir",
};

/** The state as people write it (a few are stored with old spellings). */
export function stateName(state?: string | null, title?: string): string {
  const s = (state || "").trim();
  if (s.toLowerCase() === "maharashtra goa" && /goa/i.test(title || "")) return "Goa";
  return STATE_NAMES[s.toLowerCase()] || s;
}

/** "Himachal Pradesh, India", without repeating the place itself. */
export function areaName(l: { title?: string; state?: string | null; country?: string | null }): string {
  const parts = [stateName(l.state, l.title), (l.country || "India").trim()];
  return parts.filter((p, i) => p && p !== l.title && parts.indexOf(p) === i).join(", ");
}

const ENTITIES: Record<string, string> = { "&nbsp;": " ", "&amp;": "&", "&quot;": '"', "&#39;": "'", "&lt;": "<", "&gt;": ">" };

/** Plain paragraphs from stored text that may hold HTML. */
export function paragraphs(text?: string): string[] {
  return (text || "")
    .replace(/<\/(p|div|li|h\d)>|<br\s*\/?>/gi, "\n")
    .replace(/<[^>]*>/g, "")
    .replace(/&(nbsp|amp|quot|#39|lt|gt);/g, (m) => ENTITIES[m])
    .split(/\n+/)
    .map((p) => p.replace(/\s+/g, " ").trim())
    .filter(Boolean);
}

/** Search text written before this date describes the old swipe-to-match app, so it is not used. */
const SEO_TEXT_SINCE = Date.parse("2026-06-01");

export function currentSeo(l: Location): NonNullable<Location["seo"]> {
  const at = l.seo?.lastUpdatedAt ? +new Date(l.seo.lastUpdatedAt) : null;
  return !l.seo || (at !== null && at < SEO_TEXT_SINCE) ? {} : l.seo;
}

/** Same-state places after this one in A-Z order, wrapping round, so every page gets linked to. */
export function nearbyLocations(all: LocationIndexRow[], slug: string, count = 8): LocationIndexRow[] {
  const self = all.find((l) => l.slug === slug);
  if (!self) return [];
  const inIndia = isIndia(self.country);
  const area = (l: LocationIndexRow) => (inIndia ? stateName(l.state, l.title) : l.country || "").toLowerCase();
  if (!area(self)) return [];
  const same = all
    .filter((l) => l.slug === slug || (area(l) === area(self) && isIndia(l.country) === inIndia && (!inIndia || isIndexable(l))))
    .sort((a, b) => a.title.localeCompare(b.title));
  const i = same.findIndex((l) => l.slug === slug);
  return [...same.slice(i + 1), ...same.slice(0, i)].slice(0, count);
}

const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];

/**
 * Months (0-11) named in text such as "October to March" or "Mid May to June, September - October".
 * Empty when it names none, or covers the whole year, when a calendar would say nothing.
 */
export function bestMonths(text?: string | null): number[] {
  const found = [...(text || "").toLowerCase().matchAll(/\b(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*/g)];
  const set = new Set<number>();
  found.forEach((m, i) => {
    const at = MONTHS.indexOf(m[1]);
    set.add(at);
    const next = found[i + 1];
    if (!next) return;
    const between = text!.slice(m.index! + m[0].length, next.index).replace(/\b(mid|early|late)\b-?/gi, "").trim();
    if (!/^(to|-|\u2013)$/i.test(between)) return;
    for (let k = at; k !== MONTHS.indexOf(next[1]); k = (k + 1) % 12) set.add(k);
  });
  return set.size === 12 ? [] : [...set].sort((a, b) => a - b);
}

export { photoUrl } from "@/utils/photoUrl";
