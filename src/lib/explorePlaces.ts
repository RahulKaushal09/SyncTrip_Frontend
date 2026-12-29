import { API_CONFIG } from "@/constants/config";
import NEARBY from "@/data/nearbyPlaces.json";
import { fixPhoto } from "@/lib/cityGuideApi";
import { fetchHappening, LOCATION_INDEX_TAG } from "@/lib/locationPage";
import { photoUrl } from "@/utils/photoUrl";

/** The places on /explore: people pick one, post a plan for it and find others to go with. */

export type ExplorePlace = { id: string; name: string; slug: string; /** "" when we don't know it, or it is outside India. */ state: string; country: string; sights: number; photo: string | null };

type Row = { id?: string; title?: string; slug?: string; state?: string | null; country?: string | null; images?: string[]; placesToVisit?: string[] };

/** The same state is saved under several spellings, and some places have none. */
const STATE_NAMES: Record<string, string> = {
  "orissa": "Odisha",
  "chattisgarh": "Chhattisgarh",
  "maharashtra goa": "Maharashtra",
  "jammu and kashmir": "Jammu & Kashmir",
  "jammu and-kashmir": "Jammu & Kashmir",
  "ncr": "Delhi NCR",
  "pondicherry": "Puducherry",
  "union territory": "",
};
const PLACE_STATES: Record<string, string> = {
  "Goa": "Goa",
  "Ladakh": "Ladakh", "Nubra Valley": "Ladakh", "Kargil": "Ladakh",
  "Andaman and Nicobar Islands": "Andaman & Nicobar", "Port Blair": "Andaman & Nicobar", "Havelock Island": "Andaman & Nicobar", "Neil Island": "Andaman & Nicobar",
  "Lakshadweep": "Lakshadweep",
  "Pondicherry": "Puducherry",
  "Chandigarh": "Chandigarh",
  "Diu": "Daman & Diu", "Daman": "Daman & Diu", "Silvassa": "Dadra & Nagar Haveli",
};

export const areaSlug = (name: string) => name.toLowerCase().replace(/&/g, "and").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
export const placeHref = (p: { slug: string }) => `/location/${p.slug}`;

export async function getPlaces(): Promise<ExplorePlace[]> {
  try {
    const res = await fetch(`${API_CONFIG.BACKEND_BASE_URL}/locations/getAllLocationsDynamicByFields`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ skip: 0, limit: 5000, fields: ["id", "title", "slug", "state", "country", "images", "placesToVisit"] }),
      next: { revalidate: 3600, tags: [LOCATION_INDEX_TAG] },
    });
    if (!res.ok) throw new Error(`explore places: ${res.status}`);
    const rows: Row[] = (await res.json())?.locations || [];
    return rows.filter((r) => r.title && r.slug).map((r) => {
      const title = r.title!.trim();
      const saved = (r.state || "").trim();
      const country = (r.country || "").trim() || "Other places";
      return {
        id: r.id || "",
        name: title.charAt(0).toUpperCase() + title.slice(1),
        slug: r.slug!,
        state: country === "India" ? PLACE_STATES[title] ?? STATE_NAMES[saved.toLowerCase()] ?? saved : "",
        country,
        sights: r.placesToVisit?.length || 0,
        photo: r.images?.[0] ? photoUrl(fixPhoto(r.images[0]), 640, 480) : null,
      };
    });
  } catch (err) {
    // A deploy must not fail on this. Any other time, throwing keeps the last good page up.
    if (process.env.NEXT_PHASE === "phase-production-build") return [];
    throw err;
  }
}

/* ---------------- Kinds of place ---------------- */

type Kind = { slug: string; title: string; line: string; all: string; /** Shown first, by name. */ top: string[]; /** The full list: named places, or whole states. */ names?: string[]; states?: string[] };

export const HILLS = [
  { state: "Himachal Pradesh", top: ["Manali", "Shimla", "Mcleodganj", "Bir Billing", "Dalhousie", "Kasol", "Parvati Valley", "Solan"] },
  { state: "Uttarakhand", top: ["Rishikesh", "Haridwar", "Nainital", "Mussoorie", "Jim Corbett National Park", "Almora", "Auli", "Char Dham Yatra"] },
];

export const KINDS: Kind[] = [
  { slug: "beaches", title: "Beaches", line: "Salt air, slow mornings, no alarm.", all: "See all beaches",
    top: ["Goa", "Varkala", "Gokarna", "Andaman and Nicobar Islands", "Puri"],
    names: ["Goa", "Varkala", "Gokarna", "Andaman and Nicobar Islands", "Puri", "Pondicherry", "Kovalam", "Alibaug", "Havelock Island", "Neil Island", "Lakshadweep", "Tarkarli", "Ganpatipule", "Mahabalipuram", "Murudeshwar", "Udupi", "Karwar", "Kanyakumari", "Digha", "Diu", "Daman"] },
  { slug: "south", title: "Down south", line: "Tea hills, backwaters and old stone temples.", all: "See all in the south",
    top: ["Hampi", "Munnar", "Alleppey", "Coorg", "Ooty"],
    states: ["Karnataka", "Kerala", "Tamil Nadu", "Andhra Pradesh", "Telangana", "Puducherry"] },
  { slug: "rajasthan", title: "Forts and desert", line: "Rajasthan is best from October to March.", all: "See all in Rajasthan",
    top: ["Jaisalmer", "Udaipur", "Jodhpur", "Pushkar", "Chittorgarh"],
    states: ["Rajasthan"] },
  { slug: "northeast", title: "Northeast", line: "Further to go, and quieter when you get there.", all: "See all in the northeast",
    top: ["Gangtok", "Shillong", "Cherrapunji", "Tawang", "Majuli"],
    states: ["Sikkim", "Meghalaya", "Arunachal Pradesh", "Assam", "Nagaland", "Manipur", "Mizoram", "Tripura"] },
];

/** In the order given. A place missing from the database is skipped. */
export const pick = (places: ExplorePlace[], names: string[]) =>
  names.map((n) => places.find((p) => p.name === n && p.country === "India")).filter((p): p is ExplorePlace => !!p);

export function stateCounts(places: ExplorePlace[]) {
  const count = new Map<string, ExplorePlace[]>();
  for (const p of places) if (p.state) count.set(p.state, [...(count.get(p.state) || []), p]);
  return [...count].sort((a, b) => a[0].localeCompare(b[0]))
    .map(([name, list]) => ({ name, count: list.length, href: list.length === 1 ? placeHref(list[0]) : `/explore/${areaSlug(name)}` }));
}

const mostToSee = (list: ExplorePlace[]) => [...list].sort((a, b) => b.sights - a.sights || a.name.localeCompare(b.name));

export type Area = { title: string; lead: string; groups: { name: string; places: ExplorePlace[] }[]; total: number; /** Names only: too many photos to load. */ plain?: boolean };

/** What /explore/<slug> lists: a kind of place, a state, or everything outside India. */
export function findArea(places: ExplorePlace[], slug: string): Area | null {
  const make = (title: string, lead: string, groups: Area["groups"], plain?: boolean): Area | null => {
    const full = groups.filter((g) => g.places.length);
    return full.length ? { title, lead, groups: full, total: full.reduce((n, g) => n + g.places.length, 0), plain } : null;
  };
  if (slug === "outside-india") {
    const abroad = places.filter((p) => p.country !== "India");
    const countries = [...new Set(abroad.map((p) => p.country))].sort((a, b) => Number(a === "Other places") - Number(b === "Other places") || a.localeCompare(b));
    return make("Outside India", "Pick a country, then a place.", countries.map((c) => ({ name: c, places: abroad.filter((p) => p.country === c).sort((a, b) => a.name.localeCompare(b.name)) })), true);
  }
  const inState = (s: string) => mostToSee(places.filter((p) => p.state === s));
  const kind = KINDS.find((k) => k.slug === slug);
  if (kind) return make(kind.states?.length === 1 ? kind.states[0] : kind.title, kind.line, kind.names ? [{ name: "", places: pick(places, kind.names) }] : kind.states!.map((s) => ({ name: kind.states!.length > 1 ? s : "", places: inState(s) })));
  const state = places.find((p) => p.state && areaSlug(p.state) === slug)?.state;
  return state ? make(state, "Pick a place to see what's there and when to go.", [{ name: "", places: inState(state) }]) : null;
}

/* ---------------- Near your city ---------------- */

export type NearPlace = { name: string; href: string; state: string; photo: string | null };
/** [place number, hours one way, kilometres] */
export type NearStop = [number, number, number];
export type NearCity = { name: string; /** For a day, a weekend, a long weekend, a week. */ times: NearStop[][] };

/**
 * Trips can start anywhere, so this covers 45 cities. data/nearbyPlaces.json holds road distances
 * (OSRM) with hours stretched for Indian roads: x1.4 on the plains, x1.8 in the hills. Each list is
 * the places people plan most, nearest first. A place no longer in the database is skipped.
 */
export function nearbyFrom(places: ExplorePlace[]): { places: NearPlace[]; cities: NearCity[] } {
  const bySlug = new Map(places.map((p) => [p.slug, p]));
  const used = new Map<string, number>();
  const list: NearPlace[] = [];
  const cities = Object.entries(NEARBY as unknown as Record<string, [string, number, number][][]>).map(([name, times]) => ({
    name,
    times: times.map((stops) => stops.flatMap(([slug, hours, km]): NearStop[] => {
      const p = bySlug.get(slug);
      if (!p) return [];
      if (!used.has(slug)) { used.set(slug, list.length); list.push({ name: p.name, href: placeHref(p), state: p.state, photo: p.photo }); }
      return [[used.get(slug)!, hours, km]];
    })),
  }));
  return { places: list, cities };
}

/* ---------------- Trips people have posted ---------------- */

export type OpenTrip = { name: string; href: string; dates: string };

/** Where people plan most, so the page asks about these and not all 700. */
const ASK_ABOUT = ["Goa", "Manali", "Rishikesh", "Kasol", "Spiti Valley", "Ladakh", "Mcleodganj", "Shimla", "Kashmir", "Dharamshala", "Bir Billing", "Varanasi", "Udaipur", "Kinnaur", "Nainital", "Mussoorie", "Munnar", "Jibhi", "Darjeeling", "Dehradun", "Pondicherry", "Varkala", "Gangtok", "Auli", "Gokarna", "Jaipur", "Chamba", "Chakrata", "Hampi", "Tawang"];

/** The soonest open trip to each place, soonest first. Dates only: who is going stays in the app. */
export async function getOpenTrips(places: ExplorePlace[], max: number): Promise<OpenTrip[]> {
  const ask = pick(places, ASK_ABOUT);
  const found: (OpenTrip & { from: number })[] = [];
  for (let i = 0; i < ask.length; i += 6) {
    await Promise.all(ask.slice(i, i + 6).map(async (p) => {
      const { plans } = await fetchHappening(p.id);
      const next = plans.map((t) => ({ from: +new Date(t.startDate), to: +new Date(t.endDate) })).filter((t) => t.from > Date.now()).sort((a, b) => a.from - b.from)[0];
      if (next) found.push({ name: p.name, href: `${placeHref(p)}#happening`, from: next.from, dates: tripDates(next.from, next.to) });
    }));
  }
  return found.sort((a, b) => a.from - b.from).slice(0, max).map(({ name, href, dates }) => ({ name, href, dates }));
}

/** "2 to 5 Jan", "31 Dec to 3 Jan". Trip days are saved as midnight UTC. */
function tripDates(from: number, to: number) {
  const month = (d: number) => new Date(d).toLocaleDateString("en-IN", { month: "short", timeZone: "UTC" });
  const day = (d: number) => new Date(d).getUTCDate();
  if (to - from < 864e5) return `${day(from)} ${month(from)}`;
  return `${day(from)}${month(from) === month(to) ? "" : ` ${month(from)}`} to ${day(to)} ${month(to)}`;
}
