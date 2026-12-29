import { withBuyablePrices } from "@/lib/buyablePrice";
import { cache } from "react";
import { Club, ClubEvent, ClubMedia, MegaEvent } from "@/types";
import apiClient from "./apiClient";
import { pickPasses, pickSale } from "./eventTickets";

/**
 * Public reads for the shared club / event pages.
 *
 * Two rules hold everywhere in this file:
 *
 * 1. No token is ever attached. These pages are rendered for whoever opened a
 *    shared link, so they must show exactly what a logged-out caller sees -
 *    sending an auth header would let viewer-specific state into a response
 *    that Next then caches for everyone.
 *
 * 2. Every response is passed through a whitelist before it leaves this file.
 *    The club APIs also return attendee samples, host phone numbers and the
 *    caller's own booking. Not rendering them is NOT enough: React serializes
 *    the props of the server component tree into the RSC payload embedded in
 *    the HTML, so an un-stripped field ships to the browser in plain text and
 *    is readable with View Source. Dropping it here is the only place that
 *    actually removes it.
 */

/**
 * Every read here goes through `apiClient`, the same axios instance the rest of
 * the app uses, so base URL, timeout and headers stay in one place.
 *
 * It MUST stay wrapped in try/catch. axios rejects on 4xx/5xx as well as on
 * network failure, and these are public pages reached by a shared link: a club
 * that was deleted, an event id someone mistyped, or a backend that is briefly
 * down all have to render notFound() or a degraded page — never an unhandled
 * AggregateError that turns into a 500 for whoever opened the link.
 *
 * Paths are relative: `apiClient` already carries the /api base URL, so passing
 * an absolute one here would only work by accident.
 */
async function getJson<T>(path: string): Promise<T | null> {
  try {
    const res = await apiClient.get<T>(path);
    return res.data ?? null;
  } catch (error) {
    const status =
      typeof error === "object" && error !== null && "response" in error
        ? (error as { response?: { status?: number } }).response?.status
        : undefined;
    // A 404 is the normal "this link is dead" case and not worth a stack trace.
    if (status === 404) return null;
    console.error(`Club API request failed: ${path}`, status ?? error);
    return null;
  }
}

/**
 * For the one thing a page is about (the club or the event itself). null only when the
 * API says it does not exist. A slow or broken API throws instead: Next then keeps serving
 * the last good page, or answers with an error Google retries. Returning null here would
 * save "not found" over a club that is fine.
 */
async function getMain<T>(path: string): Promise<T | null> {
  try {
    const res = await apiClient.get<T>(path, { timeout: 20000 });
    return res.data ?? null;
  } catch (error) {
    const status = (error as { response?: { status?: number } } | null)?.response?.status;
    if (status === 400 || status === 404 || status === 410) return null;
    throw new Error(`Club API request failed: ${path} (${status ?? "no answer"})`);
  }
}

/** Untyped JSON straight off the wire - narrowed field by field by the pickers below. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Raw = Record<string, any>;

const str = (v: unknown): string | null => (typeof v === "string" && v.trim() ? v : null);
const num = (v: unknown): number | undefined => (typeof v === "number" && Number.isFinite(v) ? v : undefined);
const strList = (v: unknown): string[] =>
  Array.isArray(v) ? v.filter((item): item is string => typeof item === "string" && !!item.trim()) : [];

const pickGeo = (v: Raw | null | undefined) =>
  v && (num(v.lat) !== undefined || num(v.lng) !== undefined)
    ? { lat: num(v.lat) ?? null, lng: num(v.lng) ?? null }
    : null;

const pickMedia = (v: unknown): ClubMedia[] =>
  Array.isArray(v)
    ? v
      .filter((m): m is Raw => !!m && typeof m === "object" && typeof m.url === "string")
      .map((m) => ({
        type: m.type === "video" ? "video" : "image",
        url: m.url as string,
        thumbnailUrl: str(m.thumbnailUrl),
      }))
    : [];

/** Club profile, minus its leaders - no named people on a page anyone can open. */
function toPublicClub(raw: Raw | null | undefined): Club | null {
  if (!raw || typeof raw.id !== "string" || typeof raw.name !== "string") return null;

  return {
    id: raw.id,
    slug: str(raw.slug),
    name: raw.name,
    tagline: str(raw.tagline),
    description: str(raw.description),
    logoUrl: str(raw.logoUrl),
    coverImageUrl: str(raw.coverImageUrl),
    gallery: pickMedia(raw.gallery),
    categories: strList(raw.categories),
    cityId: str(raw.cityId),
    locality: str(raw.locality),
    address: str(raw.address),
    location: pickGeo(raw.location),
    isVerified: !!raw.isVerified,
    contact: {
      instagram: str(raw.contact?.instagram),
      website: str(raw.contact?.website),
    },
    stats: {
      followerCount: num(raw.stats?.followerCount) ?? 0,
      eventsHosted: num(raw.stats?.eventsHosted) ?? 0,
      avgRating: num(raw.stats?.avgRating) ?? null,
      ratingCount: num(raw.stats?.ratingCount) ?? 0,
    },
    recurringSchedule: Array.isArray(raw.recurringSchedule)
      ? raw.recurringSchedule
        .filter((slot: Raw) => !!slot && typeof slot.dayLabel === "string")
        .map((slot: Raw) => ({
          dayLabel: slot.dayLabel as string,
          startTime: str(slot.startTime),
          endTime: str(slot.endTime),
          venueName: str(slot.venueName),
          venueAddress: str(slot.venueAddress),
          imageUrl: str(slot.imageUrl),
        }))
      : [],
    whatWeDo: Array.isArray(raw.whatWeDo)
      ? raw.whatWeDo
        .filter((item: Raw) => !!item && typeof item.title === "string")
        .map((item: Raw) => ({
          title: item.title as string,
          description: str(item.description),
          icon: str(item.icon),
        }))
      : [],
    perks: strList(raw.perks),
    faqs: Array.isArray(raw.faqs)
      ? raw.faqs
        .filter((faq: Raw) => !!faq && typeof faq.question === "string" && typeof faq.answer === "string")
        .map((faq: Raw) => ({ question: faq.question as string, answer: faq.answer as string }))
      : [],
  };
}

/**
 * Club event, minus every person-level field the API sends: `attendeesSample`,
 * `totalAttendees`, `hosts` (which carries a host's WhatsApp number for
 * entitled callers), `myBooking` and the viewer flags.
 */
function toPublicClubEvent(raw: Raw | null | undefined): ClubEvent | null {
  if (!raw || typeof raw.id !== "string" || typeof raw.title !== "string") return null;

  return {
    id: raw.id,
    clubId: typeof raw.clubId === "string" ? raw.clubId : "",
    club: {
      name: str(raw.club?.name),
      logoUrl: str(raw.club?.logoUrl),
      isVerified: !!raw.club?.isVerified,
    },
    title: raw.title,
    subtitle: str(raw.subtitle),
    description: str(raw.description),
    media: pickMedia(raw.media),
    coverImageUrl: str(raw.coverImageUrl),
    category: str(raw.category),
    tags: strList(raw.tags),
    venue: raw.venue
      ? {
        name: str(raw.venue.name),
        address: str(raw.venue.address),
        locality: str(raw.venue.locality),
        cityId: str(raw.venue.cityId),
        location: pickGeo(raw.venue.location),
      }
      : null,
    startsAt: typeof raw.startsAt === "string" ? raw.startsAt : new Date(raw.startsAt ?? 0).toISOString(),
    endsAt: str(raw.endsAt),
    doorsOpenAt: str(raw.doorsOpenAt),
    pricing: {
      isFree: !!raw.pricing?.isFree,
      ticketPrice: num(raw.pricing?.sale?.price) ?? num(raw.pricing?.ticketPrice) ?? 0,
      sale: pickSale(raw.pricing?.sale),
      currency: str(raw.pricing?.currency) ?? "INR",
      maxSeatsPerBooking: num(raw.pricing?.maxSeatsPerBooking) ?? 4,
    },
    capacity: num(raw.capacity) ?? 0,
    seatsLeft: num(raw.seatsLeft) ?? 0,
    isFillingFast: !!raw.isFillingFast,
    status: str(raw.status) ?? "published",
    whatToExpect: strList(raw.whatToExpect),
    whatsIncluded: strList(raw.whatsIncluded),
    rules: strList(raw.rules),
    ageMin: num(raw.ageMin) ?? null,
    languages: strList(raw.languages),
    rating: num(raw.rating) ?? null,
    cancellation: raw.cancellation
      ? {
        reason: str(raw.cancellation.reason),
        cancelledAt: str(raw.cancellation.cancelledAt),
        wasLate: !!raw.cancellation.wasLate,
      }
      : null,
    tierInfo: pickTierInfo(raw.pricing?.tierInfo),
    refundPolicyLines: strList(raw.refundPolicyLines),
    refundTiers: (raw.refundPolicy?.mode === "tiered" && Array.isArray(raw.refundPolicy.tiers) ? raw.refundPolicy.tiers as Raw[] : [])
      .map((t) => ({ hoursBefore: num(t?.hoursBefore) ?? 0, refundPercent: num(t?.refundPercent) ?? 0 }))
      .sort((a, b) => b.hoursBefore - a.hoursBefore),
    passes: pickPasses(raw.passes),
    questions: Array.isArray(raw.questions)
      ? raw.questions
        .filter((q: Raw) => typeof q?.id === "string" && typeof q?.label === "string")
        .map((q: Raw) => ({
          id: q.id as string,
          label: q.label as string,
          helpText: str(q.helpText) ?? null,
          type: q.type,
          options: strList(q.options),
          required: q.required !== false,
          passIds: strList(q.passIds),
        }))
      : [],
    collectAttendeeNames: !!raw.collectAttendeeNames,
    // Identity only. `whatsapp` and `userId` are dropped here on purpose.
    hosts: Array.isArray(raw.hosts)
      ? raw.hosts
        .filter((h: Raw) => typeof h?.name === "string" && h.name)
        .map((h: Raw) => ({ name: h.name as string, role: str(h.role), avatarUrl: str(h.avatarUrl) }))
      : [],
    totalAttendees: num(raw.totalAttendees) ?? 0,
  };
}

/** The price ladder, field by field - nothing else from pricing leaves here. */
function pickTierInfo(raw: Raw | null | undefined): ClubEvent["tierInfo"] {
  if (!raw || !Array.isArray(raw.tiers) || !raw.current) return null;
  const state = (v: unknown) => (v === "ended" || v === "current" ? v : "upcoming") as "ended" | "current" | "upcoming";
  return {
    tiers: raw.tiers.map((t: Raw) => ({
      id: String(t.id ?? ""),
      label: String(t.label ?? ""),
      price: num(t.price) ?? 0,
      untilSeatsSold: num(t.untilSeatsSold) ?? null,
      endsAt: str(t.endsAt),
      state: state(t.state),
      seatsLeft: num(t.seatsLeft) ?? null,
    })),
    current: {
      index: num(raw.current.index) ?? 0,
      label: String(raw.current.label ?? ""),
      price: num(raw.current.price) ?? 0,
      seatsLeft: num(raw.current.seatsLeft) ?? null,
      endsAt: str(raw.current.endsAt),
      nextPrice: num(raw.current.nextPrice) ?? null,
      nextLabel: str(raw.current.nextLabel),
      isFirst: !!raw.current.isFirst,
      isLast: !!raw.current.isLast,
    },
  };
}

/** Mega event, minus `attendeesSample` - the aggregate count is public, the faces are not. */
function toPublicMegaEvent(raw: Raw | null | undefined): MegaEvent | null {
  if (!raw || typeof raw.id !== "string" || typeof raw.title !== "string") return null;

  return {
    id: raw.id,
    title: raw.title,
    subtitle: str(raw.subtitle),
    description: str(raw.description),
    image: str(raw.image) ?? "",
    organisedBy: str(raw.organisedBy) ?? "SyncTrip",
    ctaLabel: str(raw.ctaLabel),
    venueName: str(raw.venueName),
    venueLocation: pickGeo(raw.venueLocation),
    startsAt: typeof raw.startsAt === "string" ? raw.startsAt : new Date(raw.startsAt ?? 0).toISOString(),
    endsAt: str(raw.endsAt),
    capacity: num(raw.capacity) ?? null,
    registeredCount: num(raw.registeredCount) ?? 0,
  };
}

/**
 * Each read is wrapped in React's `cache()`.
 *
 * generateMetadata and the page component both need the same record, and axios
 * — unlike `fetch` — is not deduplicated by Next. Without this every share page
 * would hit the backend twice per render.
 */

/** GET /clubs/:idOrSlug - accepts a uuid or a slug, so shared links resolve either way. */
const getClub = cache(async (idOrSlug: string): Promise<Club | null> => {
  const data = await getMain<{ club: Raw }>(`/clubs/${encodeURIComponent(idOrSlug)}`);
  return toPublicClub(data?.club);
});

/**
 * GET /clubs/:clubId/events?filter=upcoming
 *
 * Only the club's own next few events, for its own page. The cross-club
 * listing is /events (getUpcomingEventCards below).
 */
const getClubUpcomingEvents = cache(async (clubId: string, limit = 6): Promise<ClubEvent[]> => {
  const data = await getJson<{ events: Raw[] }>(
    `/clubs/${encodeURIComponent(clubId)}/events?filter=upcoming&limit=${limit}`
  );
  return (data?.events ?? [])
    .map(toPublicClubEvent)
    .filter((event): event is ClubEvent => event !== null);
});

/** GET /club-events/:id */
const getClubEvent = cache(async (eventId: string): Promise<ClubEvent | null> => {
  const data = await getMain<{ event: Raw }>(`/club-events/${encodeURIComponent(eventId)}`);
  return toPublicClubEvent(data?.event);
});

/** GET /megaEvents/:id - note the camelCase mount path on the backend. */
const getMegaEvent = cache(async (eventId: string): Promise<MegaEvent | null> => {
  const data = await getMain<{ event: Raw }>(`/megaEvents/${encodeURIComponent(eventId)}`);
  return toPublicMegaEvent(data?.event);
});

/**
 * The slim, public shape used for event cards on the club page timeline, the
 * organiser card and /events. Built field by field like everything else here:
 * no seat counts, no attendees, no hosts.
 */
export type EventCard = {
  id: string;
  title: string;
  startsAt: string;
  category: string | null;
  imageUrl: string | null;
  venueName: string | null;
  locality: string | null;
  lat: number | null;
  lng: number | null;
  clubId: string;
  clubName: string | null;
  clubLogoUrl: string | null;
  clubVerified: boolean;
  isFree: boolean;
  /** Lowest price a person pays; 0 when free or unknown. */
  price: number;
  /** The usual price, only while a discount runs. */
  wasPrice: number | null;
};

function toEventCard(raw: Raw | null | undefined): EventCard | null {
  if (!raw || typeof raw.id !== "string" || typeof raw.title !== "string") return null;
  const firstImage = Array.isArray(raw.media) ? raw.media.find((m: Raw) => m?.type !== "video" && typeof m?.url === "string") : null;
  // The cheapest ticket type still on sale: the stored price can be an early bird that has ended.
  const open = (pickPasses(raw.passes) ?? []).filter((p) => p.state === "on_sale" && p.price > 0).sort((a, b) => a.price - b.price)[0];
  const sale = raw.sale ?? raw.pricing?.sale;
  const was = open ? open.wasPrice : num(sale?.wasPrice);
  const price = open?.price ?? num(sale?.price) ?? num(raw.ticketPrice) ?? num(raw.pricing?.ticketPrice) ?? 0;
  const isFree = !!(raw.isFree ?? raw.pricing?.isFree);
  return {
    id: raw.id,
    title: raw.title,
    startsAt: typeof raw.startsAt === "string" ? raw.startsAt : new Date(raw.startsAt ?? 0).toISOString(),
    category: str(raw.category),
    imageUrl: str(raw.coverImageUrl) ?? str(firstImage?.url),
    venueName: str(raw.venue?.name),
    locality: str(raw.venue?.locality),
    lat: num(raw.venue?.location?.lat) ?? null,
    lng: num(raw.venue?.location?.lng) ?? null,
    clubId: typeof raw.clubId === "string" ? raw.clubId : "",
    clubName: str(raw.club?.name),
    clubLogoUrl: str(raw.club?.logoUrl),
    clubVerified: !!raw.club?.isVerified,
    isFree: isFree || price <= 0,
    price: isFree ? 0 : price,
    wasPrice: !isFree && was && was > price ? was : null,
  };
}

const toCards = (list: Raw[] | undefined | null): EventCard[] =>
  (list ?? []).map(toEventCard).filter((e): e is EventCard => e !== null);

/** GET /clubs/:clubId/events?filter=past - newest first. Cancelled events are dropped. */
const getClubPastEvents = cache(async (clubId: string, limit = 24): Promise<EventCard[]> => {
  const data = await getJson<{ events: Raw[] }>(
    `/clubs/${encodeURIComponent(clubId)}/events?filter=past&limit=${limit}`
  );
  return toCards((data?.events ?? []).filter((e) => e?.status !== "cancelled"));
});

/** The club's next events as slim cards, soonest first. */
const getClubUpcomingCards = cache(async (clubId: string, limit = 7): Promise<EventCard[]> => {
  const data = await getJson<{ events: Raw[] }>(
    `/clubs/${encodeURIComponent(clubId)}/events?filter=upcoming&limit=${limit}`
  );
  return toCards((data?.events ?? []).filter((e) => e?.status !== "cancelled")).sort((a, b) => a.startsAt.localeCompare(b.startsAt));
});

/** GET /club-events/feed - every upcoming public club event, soonest first. */
const getUpcomingEventCards = cache(async (limit = 50): Promise<EventCard[]> => {
  const data = await getJson<{ events: Raw[] }>(`/club-events/feed?limit=${limit}`);
  return withBuyablePrices(toCards(data?.events).sort((a, b) => a.startsAt.localeCompare(b.startsAt)));
});

export type ClubCard = {
  id: string;
  name: string;
  logoUrl: string | null;
  coverImageUrl: string | null;
  locality: string | null;
  tagline: string | null;
  categories: string[];
  isVerified: boolean;
};

/** GET /clubs/discovery/clubs - the public club directory. */
const getPublicClubs = cache(async (limit = 50): Promise<ClubCard[]> => {
  const data = await getJson<{ clubs: Raw[] }>(`/clubs/discovery/clubs?limit=${limit}`);
  return (data?.clubs ?? [])
    .filter((c) => typeof c?.id === "string" && typeof c?.name === "string")
    .map((c) => ({
      id: c.id as string,
      name: c.name as string,
      logoUrl: str(c.logoUrl),
      coverImageUrl: str(c.coverImageUrl),
      locality: str(c.locality),
      tagline: str(c.tagline),
      categories: strList(c.categories),
      isVerified: !!c.isVerified,
    }));
});

export type EventMoment = {
  id: string;
  type: "image" | "video" | "youtube";
  url: string;
  thumbnailUrl: string | null;
  youtubeId: string | null;
  portrait: boolean;
  caption: string | null;
};

export type EventReview = {
  id: string;
  rating: number;
  comment: string;
  /** First name only, as the API sends it. */
  name: string;
  avatarUrl: string | null;
  eventDate: string | null;
};

export type EventProof = {
  /** "series" = earlier runs of this same event, "club" = everything the club has hosted. */
  scope: "series" | "club";
  rating: { average: number; count: number } | null;
  moments: EventMoment[];
  reviews: EventReview[];
};

/**
 * GET /event-feedback/event/:id/proof - photos and reviews from earlier events.
 * null when the backend doesn't have it (yet) or there is nothing to show, and
 * the page then leaves those sections out.
 */
const getEventProof = cache(async (eventId: string): Promise<EventProof | null> => {
  const data = await getJson<Raw>(`/event-feedback/event/${encodeURIComponent(eventId)}/proof`);
  if (!data) return null;
  const moments: EventMoment[] = (Array.isArray(data.moments) ? data.moments : [])
    .filter((m: Raw) => typeof m?.id === "string" && typeof m?.url === "string" && ["image", "video", "youtube"].includes(m.type))
    .map((m: Raw) => ({
      id: m.id, type: m.type, url: m.url, thumbnailUrl: str(m.thumbnailUrl),
      youtubeId: str(m.youtubeId), portrait: !!m.portrait, caption: str(m.caption),
    }));
  const reviews: EventReview[] = (Array.isArray(data.reviews) ? data.reviews : [])
    .filter((r: Raw) => typeof r?.id === "string" && !!str(r.comment) && (num(r.rating) ?? 0) > 0)
    .map((r: Raw) => ({
      id: r.id, rating: num(r.rating)!, comment: (r.comment as string).trim(),
      name: str(r.reviewer?.name) ?? "Guest", avatarUrl: str(r.reviewer?.avatarUrl), eventDate: str(r.eventDate),
    }));
  const average = num(data.rating?.average);
  const count = num(data.rating?.count) ?? 0;
  const rating = average && count > 0 ? { average, count } : null;
  if (!rating && !moments.length && !reviews.length) return null;
  return { scope: data.scope === "series" ? "series" : "club", rating, moments, reviews };
});

/**
 * GET /event-feedback/club/:id/reviews - what guests of any of the club's events
 * wrote, with the club's own photos and videos as the moments.
 */
const getClubProof = cache(async (club: Club): Promise<EventProof | null> => {
  const data = await getJson<Raw>(`/event-feedback/club/${encodeURIComponent(club.id)}/reviews?limit=30`);
  const reviews: EventReview[] = (Array.isArray(data?.reviews) ? data.reviews : [])
    .filter((r: Raw) => typeof r?.id === "string" && !!str(r.comment) && (num(r.rating) ?? 0) > 0)
    .map((r: Raw) => ({
      id: r.id, rating: num(r.rating)!, comment: (r.comment as string).trim(),
      // This endpoint sends full names; a public page gets the first one only.
      name: str(r.reviewer?.name)?.trim().split(/\s+/)[0] ?? "Guest",
      avatarUrl: str(r.reviewer?.avatarUrl), eventDate: str(r.event?.startsAt),
    }));
  const average = num(data?.rating?.average) ?? club.stats?.avgRating;
  const count = num(data?.rating?.count) ?? club.stats?.ratingCount ?? 0;
  const moments: EventMoment[] = (club.gallery ?? []).map((m, i) => ({
    id: `${i}-${m.url}`, type: m.type, url: m.url, thumbnailUrl: m.thumbnailUrl ?? null,
    youtubeId: null, portrait: false, caption: null,
  }));
  const rating = average && count > 0 ? { average, count } : null;
  if (!rating && !moments.length && !reviews.length) return null;
  return { scope: "club", rating, moments, reviews };
});

export class ClubApiService {
  static getClubProof = getClubProof;
  static getEventProof = getEventProof;
  static getClubUpcomingCards = getClubUpcomingCards;
  static getClub = getClub;
  static getClubUpcomingEvents = getClubUpcomingEvents;
  static getClubPastEvents = getClubPastEvents;
  static getUpcomingEventCards = getUpcomingEventCards;
  static getPublicClubs = getPublicClubs;
  static getClubEvent = getClubEvent;
  static getMegaEvent = getMegaEvent;
}
