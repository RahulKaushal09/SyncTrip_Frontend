import type { Metadata } from "next";
import { appStoreUrl, playStoreUrl } from "@/lib/storeLinks";
import ItineraryView, { type SharedItinerary } from "./ItineraryView";
import s from "./itinerary.module.css";

/**
 * synctrip.in/itinerary/<code> - an itinerary someone shared from the SyncTrip app (My itineraries
 * → Share). Map (OpenStreetMap, no Google cost), day tabs and the timeline with times and notes.
 * Only plans their owner shared; no personal details.
 */
export const revalidate = 300;
type Params = Promise<{ shareId: string }>;
const BASE = process.env.NEXT_PUBLIC_BACKEND_BASE_URL || "https://synctrip.in/api";

async function load(code: string): Promise<SharedItinerary | null> {
  try {
    const res = await fetch(`${BASE}/itinerary/public/${encodeURIComponent(code)}`, { next: { revalidate } });
    if (!res.ok) return null;
    return (await res.json())?.itinerary ?? null;
  } catch { return null; }
}

const fmt = (d?: string | null) => (d ? new Date(d).toLocaleDateString("en-IN", { day: "numeric", month: "short", timeZone: "Asia/Kolkata" }) : "");

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const it = await load((await params).shareId);
  if (!it) return { title: { absolute: "Itinerary · SyncTrip" }, robots: { index: false, follow: false } };
  const title = `${it.title || `${it.locationName} itinerary`} · SyncTrip`;
  const description = `${it.days.length}-day plan for ${it.locationName}: ${it.days.reduce((n, d) => n + d.stops.length, 0)} stops with timings, on a map. Made on SyncTrip.`;
  return {
    title: { absolute: title }, description,
    robots: { index: false, follow: true }, // shared links stay out of search
    openGraph: { title, description, siteName: "SyncTrip", type: "article", images: [{ url: it.cover || "https://synctrip.in/og-home.png" }] },
  };
}

export default async function SharedItineraryPage({ params }: { params: Params }) {
  const it = await load((await params).shareId);
  if (!it) {
    return (
      <main className={s.page}>
        <div className={s.missing}>
          <h1>This itinerary isn&apos;t shared any more</h1>
          <p>Ask your friend for a new link, or plan your own trip with AI on SyncTrip.</p>
          <a className={s.cta} href="https://synctrip.in">Go to SyncTrip</a>
        </div>
      </main>
    );
  }
  const stops = it.days.reduce((n, d) => n + d.stops.length, 0);
  const dates = it.startDate ? `${fmt(it.startDate)}${it.endDate && fmt(it.endDate) !== fmt(it.startDate) ? ` - ${fmt(it.endDate)}` : ""}` : "";
  return (
    <main className={s.page}>
      <header className={s.head}>
        <div className={s.headCard}>
          <div className={s.headPhoto}>
            <img src={it.cover || "/itinerary/place.png"} alt="" />
          </div>
          <div className={s.headInfo}>
            <span className={s.chip}>Shared itinerary</span>
            <h1>{it.title || `${it.locationName} itinerary`}</h1>
            <ul className={s.facts}>
              <li><b>{it.locationName}</b></li>
              <li>{it.days.length} day{it.days.length > 1 ? "s" : ""}{dates ? ` · ${dates}` : ""}</li>
              <li>{stops} stops</li>
            </ul>
          </div>
        </div>
      </header>

      <ItineraryView it={it} />

      {!!it.tips?.length && (
        <section className={s.tips}>
          <h2>Good to know</h2>
          <ul>{it.tips.map((t) => <li key={t}>{t}</li>)}</ul>
        </section>
      )}

      <section className={s.promo}>
        <div>
          <h2>Plan your own trip in seconds</h2>
          <p>Pick a place and dates. SyncTrip&apos;s AI plans every day on a map, and you can make it a trip so others can join you.</p>
        </div>
        <div className={s.stores}>
          <a href={playStoreUrl({ campaign: "itinerary_share", term: "itinerary", content: "promo" })}>Google Play</a>
          <a href={appStoreUrl({ campaign: "itinerary_share", term: "itinerary", content: "promo" })}>App Store</a>
        </div>
      </section>
      <p className={s.note}>Made with AI on SyncTrip. Timings and opening hours can be wrong, check before you go.</p>
    </main>
  );
}
