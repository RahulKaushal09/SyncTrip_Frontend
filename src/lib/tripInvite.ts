import type { UserTripPreview } from "@/types";
import { istDay } from "@/lib/agenda";
import { getPlaces, placeHref } from "@/lib/explorePlaces";
import { fetchHappening } from "@/lib/locationPage";
import { splitTitle, WHO, type InviteData } from "@/lib/planInvite";
import { photoUrl } from "@/utils/photoUrl";

/** Trip days are saved as midnight UTC, so they are read in UTC. */
const fmt = (d: string | number, o: Intl.DateTimeFormatOptions) => new Date(d).toLocaleDateString("en-IN", { ...o, timeZone: "UTC" }).replace(/,/g, "");
const valid = (d?: string | null) => (d && !Number.isNaN(Date.parse(d)) ? d : null);
const utcDay = (d: string) => new Date(d).toISOString().slice(0, 10);

/** "2 to 5 January", "30 December to 3 January", "31 December" */
function span(from: string, to: string, month: "long" | "short") {
  const one = (d: string) => fmt(d, { day: "numeric", month });
  if (utcDay(from) === utcDay(to)) return one(from);
  const same = fmt(from, { month: "long" }) === fmt(to, { month: "long" });
  return `${same ? fmt(from, { day: "numeric" }) : one(from)} to ${one(to)}`;
}

/** A trip's preview in the same shape as a plan's. Older trips can miss dates, a photo or the group size. */
export function tripInvite(trip: UserTripPreview): InviteData {
  const { title, about } = splitTitle(trip.tripName || `Trip to ${trip.placeName || trip.locationName || "somewhere new"}`, trip.tripDescription ?? null);
  const city = (trip.locationName ?? "").trim();
  const place = (trip.placeName ?? "").trim();
  const from = valid(trip.startDate);
  const to = valid(trip.endDate) ?? from;
  const today = istDay(Date.now());
  const max = trip.maxParticipants ?? 0;
  const left = max > 0 ? Math.max(0, max - (trip.currentParticipants ?? 0)) : null;
  const days = from && to ? Math.round((Date.parse(utcDay(to)) - Date.parse(utcDay(from))) / 864e5) + 1 : 0;
  const status = trip.tripStatus || "open";
  return {
    title,
    about,
    invited: "You are invited on a trip",
    state: to && utcDay(to) < today ? "over" : from && utcDay(from) < today ? "started" : left === 0 || status !== "open" ? "full" : "open",
    day: from && to ? span(from, to, "long") : "",
    shortDay: from && to ? span(from, to, "short") : "",
    time: days > 1 ? `${days} days` : "",
    where: [place, place.toLowerCase() === city.toLowerCase() ? "" : city].filter(Boolean).join(", "),
    mapUrl: place ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent([place, city].filter(Boolean).join(", "))}` : null,
    who: WHO[(trip.genderPreference ?? "").toLowerCase()] ?? "",
    left,
    photo: trip.tripImage ? { src: photoUrl(trip.tripImage, 1160, 620), alt: "" } : null,
    city,
    area: null,
    asks: trip.privacy === "invite only",
    likes: (trip.interests ?? []).filter(Boolean),
  };
}

export type TripPlace = { name: string; href: string; dates: string[] };

/** The guide for where the trip goes, and when other people are going there. */
export async function tripPlace(trip: UserTripPreview): Promise<TripPlace | null> {
  if (!trip.locationId) return null;
  const [places, { plans }] = await Promise.all([getPlaces().catch(() => []), fetchHappening(trip.locationId)]);
  const here = places.find((p) => p.id === trip.locationId);
  if (!here) return null;
  const own = (p: { startDate: string; endDate: string }) => utcDay(p.startDate) === (valid(trip.startDate) && utcDay(trip.startDate)) && utcDay(p.endDate) === (valid(trip.endDate) && utcDay(trip.endDate));
  const dates = plans
    .filter((p) => valid(p.startDate) && valid(p.endDate) && !own(p) && utcDay(p.startDate) >= istDay(Date.now()))
    .sort((a, b) => a.startDate.localeCompare(b.startDate))
    .map((p) => span(p.startDate, p.endDate, "short"));
  return { name: here.name, href: placeHref(here), dates: [...new Set(dates)].slice(0, 4) };
}
