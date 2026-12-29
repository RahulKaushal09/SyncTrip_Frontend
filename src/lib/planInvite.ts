import type { PlanPreview } from "@/types";
import { cap, isCity, istDay, tidyCity, venue, words } from "@/lib/agenda";
import { photoUrl } from "@/utils/photoUrl";

export type PlanType = "sports" | "riders" | "outing" | "movies";
export const isPlanType = (t: string): t is PlanType => ["sports", "riders", "outing", "movies"].includes(t);

type Photo = { src: string; alt: string; credit?: { text: string; url: string }; /** Film posters are shown whole. */ whole?: boolean };

const INVITED: Record<PlanType, string> = {
  outing: "You are invited to an outing",
  movies: "You are invited to a movie",
  sports: "You are invited to play",
  riders: "You are invited on a ride",
};
const TIME: Record<string, string> = { morning: "In the morning", afternoon: "In the afternoon", evening: "In the evening", night: "At night" };
export const WHO: Record<string, string> = { mixed: "Men and women welcome", female: "Women only", women: "Women only", male: "Men only", men: "Men only" };
const NCR = ["Gurgaon", "Delhi", "Noida", "Faridabad", "Ghaziabad"];

const EMOJI = /[\p{Extended_Pictographic}\p{Regional_Indicator}\u{1F3FB}-\u{1F3FF}\u200D\uFE0F\u20E3]+/gu;
const flat = (t: string) => t.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "");
const TITLE_MAX = 90;

/**
 * People sometimes paste the whole plan into its title. The heading keeps the first line,
 * without emoji; whatever else was there moves to the description unless it repeats it.
 */
export function splitTitle(raw: string, description: string | null): { title: string; about: string } {
  const text = (description ?? "").trim();
  const lines = (raw ?? "").split(/\n+/).map((l) => l.trim()).filter(Boolean);
  const first = (lines[0] ?? "").replace(EMOJI, " ").replace(/\s+/g, " ").trim() || "A plan on SyncTrip";
  let title = cap(first);
  const extra = lines.slice(1);
  if (title.length > TITLE_MAX) {
    const cut = title.slice(0, TITLE_MAX);
    title = `${cut.slice(0, Math.max(cut.lastIndexOf(" "), 40)).replace(/[\s,.;:-]+$/, "")}...`;
    extra.unshift(lines[0]);
  }
  const known = flat(text);
  const missing = extra.filter((l) => !known.includes(flat(l)));
  // Mostly the same words as the description: a couple of reworded lines are not worth repeating.
  const repeats = text && missing.length < extra.length / 2;
  return { title, about: repeats || !missing.length ? text : [missing.join("\n"), text].filter(Boolean).join("\n\n") };
}

const commons = (author: string, license: string, url: string) => ({ text: `${author}, ${license}`, url });
const g = "/city-guides/";
/** Photos we already use on the guides, matched on the plan's place or activity. */
const PHOTOS: [RegExp, Photo][] = [
  [/cyber\s?hub/i, { src: `${g}gurgaon-cyber-hub.jpg`, alt: "DLF Cyber Hub, Gurgaon, at night", credit: commons("Slyronit", "CC BY-SA 4.0", "https://commons.wikimedia.org/wiki/File:DLF_Cyber_Hub,_Gurgaon.jpg") }],
  [/rose garden/i, { src: `${g}landmark-rose-garden.jpg`, alt: "Zakir Hussain Rose Garden, Chandigarh", credit: commons("Harvinder Chandigarh", "CC BY-SA 4.0", "https://commons.wikimedia.org/wiki/File:Rose_Garden_,Chandigarh,India.jpg") }],
  [/neemrana/i, { src: `${g}gurgaon-neemrana.jpg`, alt: "Neemrana Fort-Palace lit up at dusk" }],
  [/pickle\s?ball/i, { src: `${g}activity-pickleball.jpg`, alt: "", credit: commons("Picklerpeej", "CC BY-SA 4.0", "https://commons.wikimedia.org/wiki/File:Pickleball_Pros.jpg") }],
  [/go.?kart/i, { src: `${g}activity-go-karting.jpg`, alt: "", credit: commons("Henryk Borawski", "CC BY-SA 4.0", "https://commons.wikimedia.org/wiki/File:Go_Karting_track_in_Bia%C5%82ystok_(Carrefou).jpg") }],
  [/cricket|football|\bturf\b/i, { src: `${g}chandigarh-box-cricket.jpg`, alt: "" }],
  [/\b(running|marathon|jog(ging)?)\b/i, { src: `${g}gurgaon-running.jpg`, alt: "" }],
];
const BY_TYPE: Record<PlanType, Photo | null> = {
  outing: { src: `${g}activity-cafe-friends.jpg`, alt: "" },
  movies: { src: `${g}faridabad-movie.webp`, alt: "" },
  riders: { src: `${g}faridabad-road.webp`, alt: "", credit: commons("Akash Bhairav Gupta, brightened", "CC BY-SA 3.0", "https://commons.wikimedia.org/w/index.php?curid=21866727") },
  // No photo that fits every sport: the page shows an icon.
  sports: null,
};

export type InviteData = {
  title: string; about: string; invited: string; state: "open" | "full" | "started" | "over";
  day: string; shortDay: string; time: string; where: string; mapUrl: string | null; who: string; left: number | null;
  photo: Photo | null; city: string; area: "ncr" | "tricity" | null;
  /** Trips only: the person who posted it approves each request. */
  asks?: boolean;
  /** Trips only. */
  likes?: string[];
};

/** A plan's preview, tidied for the invite page and its link preview. */
export function planInvite(plan: PlanPreview, type: PlanType): InviteData {
  const city = tidyCity(plan.locationName, plan.venueName);
  const rawPlace = venue(plan.venueName);
  const place = isCity(rawPlace, city) ? "" : rawPlace;
  const split = splitTitle(plan.title, plan.description);
  const sport = words(split.title);
  const title = type === "sports" ? (place ? `${sport} at ${place}` : city ? `${sport} in ${city}` : sport) : split.title;

  const at = plan.scheduleDate && !Number.isNaN(Date.parse(plan.scheduleDate)) ? plan.scheduleDate : null;
  const max = plan.maxMembers ?? 0;
  const left = max > 0 ? Math.max(0, max - (plan.membersCount ?? 0)) : null;
  const state: "open" | "full" | "over" = at && istDay(at) < istDay(Date.now()) ? "over" : left === 0 ? "full" : "open";

  const found = PHOTOS.find(([re]) => re.test(`${plan.venueName ?? ""} ${title}`))?.[1] ?? BY_TYPE[type];
  const photo: Photo | null = plan.image
    ? type === "movies"
      ? { src: photoFit(plan.image), alt: `Poster of ${title}`, whole: true }
      : { src: photoUrl(plan.image, 1160, 620), alt: "" }
    : found;

  const day = (o: Intl.DateTimeFormatOptions) => (at ? new Date(at).toLocaleDateString("en-IN", { ...o, timeZone: "Asia/Kolkata" }).replace(/,/g, "") : "");
  const where = [place, city].filter(Boolean).join(", ");
  return {
    title,
    about: split.about,
    invited: INVITED[type],
    state,
    day: day({ weekday: "long", day: "numeric", month: "long" }),
    shortDay: day({ weekday: "short", day: "numeric", month: "short" }),
    time: plan.scheduleTime ? TIME[plan.scheduleTime.toLowerCase()] ?? cap(plan.scheduleTime.toLowerCase()) : "",
    where: type === "riders" && where ? `Starts from ${where}` : where,
    mapUrl: place ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent([plan.venueName, city].filter(Boolean).join(", "))}` : null,
    // The ride preview always says "mixed", whatever the person chose.
    who: type === "riders" ? "" : WHO[(plan.genderPreference ?? "").toLowerCase()] ?? "",
    left,
    photo,
    city,
    area: NCR.includes(city) ? "ncr" as const : city === "Chandigarh" ? "tricity" as const : null,
  };
}

const photoFit = (src: string) => (src.includes("gumlet.io") ? `${src.split("?")[0]}?h=760&q=75&format=auto` : src);
export const inArea = (city: string, area: "ncr" | "tricity") => (area === "ncr" ? NCR.includes(city) : city === "Chandigarh");

/** One line for link previews and Google: "Thu 31 Dec, DLF CyberHub, Gurgaon. Looking for..." */
export function inviteSummary(x: InviteData): string {
  const lead = [x.shortDay, x.where].filter(Boolean).join(", ");
  const text = x.about.replace(EMOJI, " ").replace(/[*_~`]/g, "").replace(/\s+/g, " ").trim();
  const full = [lead, text || "Open it on SyncTrip to join."].filter(Boolean).join(". ");
  return full.length > 155 ? `${full.slice(0, 152).replace(/\s+\S*$/, "")}...` : full;
}
