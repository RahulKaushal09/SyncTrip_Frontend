import { ClubApiService } from "@/utils/club.api.utils";
import { ApiService } from "@/utils";
import { cityOf, CITIES } from "@/components/Events/cities";
import { wholePhotoUrl, photoUrl } from "@/utils/photoUrl";
import type { GuideFeed } from "@/lib/cityGuideApi";
import { formatTime } from "@/components/Share/shareFormat";

/** One thing a person can go to: a hosted club event, or a plan someone posted. */
export type AgendaItem = {
  id: string;
  kind: "event" | "movie" | "hangout" | "ride" | "sport";
  title: string;
  /** ISO start. */
  at: string;
  /** Tidy city name: "Gurugram" becomes "Gurgaon", Mohali counts as Chandigarh. */
  city: string;
  /** "7:30 pm at Third Wave Coffee, Sector 7" */
  where: string;
  image: string | null;
  /** Posters are shown whole; photos fill the box. */
  whole: boolean;
  href: string;
  /** Hosted events only. */
  price: number | null;
  wasPrice: number | null;
  full: boolean;
};

const IST = "Asia/Kolkata";
export const istDay = (d: string | number) => new Date(d).toLocaleDateString("en-CA", { timeZone: IST });

export function tidyCity(name: string | null, venue?: string | null): string {
  const key = cityOf({ lat: null, lng: null, venueName: name, locality: null }) ?? cityOf({ lat: null, lng: null, venueName: venue, locality: null });
  return key ? CITIES[key].name : (name ?? "").trim();
}

const TIME: Record<string, string> = { morning: "Morning", afternoon: "Afternoon", evening: "Evening", night: "Night" };
const OUTING: Record<string, string> = { cafe: "Café meetup", mall: "Mall outing", nightlife: "Night out", other: "Hangout" };
export const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
export const words = (s: string) => cap(s.replace(/[_-]+/g, " ").replace(/\s+/g, " ").trim());
/** "DLF CyberHub (Gurugram, Haryana)" → "DLF CyberHub" */
export const venue = (s: string | null) => (s ?? "").replace(/\s*\([^)]*\)\s*$/, "").trim();
export const isCity = (v: string, city: string) => !v || v.toLowerCase() === city.toLowerCase() || /^(gurugram|gurgaon|delhi|new delhi|noida|chandigarh|mohali)$/i.test(v);

/** "Evening, DLF CyberHub, Gurgaon" without repeating the city or an empty part. */
const line = (time: string | null, place: string, city: string) =>
  [time ? TIME[time] ?? time : null, isCity(place, city) ? null : place, city].filter(Boolean).join(", ");

const isFull = (p: { membersCount: number | null; maxMembers: number | null }) =>
  p.maxMembers != null && p.maxMembers > 0 && (p.membersCount ?? 0) >= p.maxMembers;

const small = (src: string | null | undefined) => (src ? photoUrl(src, 480, 360) : null);

/** Everything coming up, soonest first. A source that fails is simply left out. */
export async function getAgenda(): Promise<AgendaItem[]> {
  const [events, rides, movies, sports, hangouts] = await Promise.all([
    ClubApiService.getUpcomingEventCards().catch(() => []),
    ApiService.getRidePlansSSR().catch(() => []),
    ApiService.getMoviesPlansSSR().catch(() => []),
    ApiService.getSportsPlansSSR().catch(() => []),
    ApiService.getHangoutPlansSSR().catch(() => []),
  ]);
  const plan = { price: null, wasPrice: null, whole: false };
  const all: (Omit<AgendaItem, "at"> & { at: string | null })[] = [
    ...events.map((e) => {
      const key = cityOf(e);
      return {
        id: e.id, kind: "event" as const, title: e.title, at: e.startsAt,
        city: key ? CITIES[key].name : e.locality ?? "",
        where: [formatTime(e.startsAt), [e.venueName, e.locality].filter(Boolean).join(", ")].filter(Boolean).join(" at "),
        image: e.imageUrl ? wholePhotoUrl(e.imageUrl, { w: 480 }) : null, whole: true,
        href: `/share/club-event/${e.id}`, price: e.isFree ? 0 : e.price, wasPrice: e.wasPrice, full: false,
      };
    }),
    ...movies.map((p) => {
      const city = tidyCity(p.locationName, p.venueName);
      return { ...plan, id: p.id, kind: "movie" as const, title: cap(p.title.trim()), at: p.scheduleDate, city, where: line(p.scheduleTime, venue(p.venueName), city), image: small(p.movieImage), href: `/invite/movies/${p.id}`, full: isFull(p) };
    }),
    ...hangouts.map((p) => {
      const city = tidyCity(p.locationName, p.venueName), v = venue(p.venueName);
      const name = OUTING[p.outingType] ?? words(p.outingType || "Hangout");
      return { ...plan, id: p.id, kind: "hangout" as const, title: isCity(v, city) ? `${name} in ${city}` : `${name} at ${v}`, at: p.scheduleDate, city, where: line(p.scheduleTime, "", city), image: null, href: `/invite/outing/${p.id}`, full: isFull(p) };
    }),
    ...sports.map((p) => {
      const city = tidyCity(p.locationName, p.venueName), v = venue(p.venueName);
      return { ...plan, id: p.id, kind: "sport" as const, title: isCity(v, city) ? `${words(p.sportType)} in ${city}` : `${words(p.sportType)} at ${v}`, at: p.scheduleDate, city, where: line(p.scheduleTime, "", city), image: null, href: `/invite/sports/${p.id}`, full: isFull(p) };
    }),
    ...rides.map((p) => {
      const city = tidyCity(p.locationName, p.startLocationName);
      const start = venue(p.startLocationName);
      return { ...plan, id: p.id, kind: "ride" as const, title: cap(p.title.trim()), at: p.scheduleDate, city, where: [p.totalDays ? `${p.totalDays} day${p.totalDays > 1 ? "s" : ""}` : null, start ? `starting from ${start}` : city].filter(Boolean).join(", "), image: small(p.rideImage), href: `/invite/riders/${p.id}`, full: isFull(p) };
    }),
  ];
  const today = istDay(Date.now());
  return all
    .filter((x): x is AgendaItem => !!x.at && !Number.isNaN(Date.parse(x.at)) && istDay(x.at) >= today)
    .sort((a, b) => a.at.localeCompare(b.at));
}

/** "Thu 31 Dec" */
export const agendaDay = (at: string) =>
  new Date(at).toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short", timeZone: IST }).replace(",", "");

/** City guide feed in the same shape, for the cards on city, activity and place pages. */
export function feedItems(feed: GuideFeed, city: string): AgendaItem[] {
  return [
    ...feed.events.filter((e) => Date.parse(e.startsAt) > Date.now()).map((e): AgendaItem => ({
      id: e.id, kind: "event", title: e.title, at: e.startsAt, city,
      where: [e.venueName, e.locality].filter(Boolean).join(", "),
      image: e.image ? wholePhotoUrl(e.image, { w: 480 }) : null, whole: false,
      href: e.url, price: e.isFree ? 0 : e.price, wasPrice: null, full: e.soldOut,
    })),
    ...feed.plans.map((p): AgendaItem => ({
      id: p.id, kind: p.type === "sports" ? "sport" : "hangout", title: cap(p.title.trim()), at: p.date, city,
      where: line(p.time, venue(p.venueName), city), image: null, whole: false,
      href: p.url, price: null, wasPrice: null, full: p.spotsLeft <= 0,
    })),
  ].sort((a, b) => a.at.localeCompare(b.at));
}
