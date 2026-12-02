import type { Metadata } from "next";
import { getSlots, portrait, type Slot } from "../_lib/api";
import { getPricing, rupees } from "../_lib/pricing";
import { categoryHref, dateUrl } from "../_lib/links";
import JoinWizard from "./JoinWizard";
import { SPORTS } from "../_lib/sports";
import ShareShow from "./ShareShow";
import { CategoryFooter, Nav } from "./Shell";

/**
 * One date's own page, for movies, hangouts and sports (<category>.synctrip.in/date/<id>).
 * Opened from a date card, or a shared link / QR from the app or the site: the date is fixed, so
 * booking starts at the next question.
 */
export type ShowCategory = "movies" | "hangouts" | "sports";

const COPY: Record<ShowCategory, { kicker: string; fallback: string; unit: string; desc: string; all: string; icon: string; per: "person" | "player" }> = {
  movies: { kicker: "Movie night", fallback: "Movie night", unit: "ticket included", per: "person", icon: "movieIcon", all: "All movie nights",
    desc: "Come alone or with a friend. We make a group of 4-6, book your seats together and open your group chat the evening before." },
  hangouts: { kicker: "Hangout", fallback: "SyncTrip hangout", unit: "meal included", per: "person", icon: "outingIcon", all: "All hangouts",
    desc: "Come alone or with a friend. We seat you with 4-6 people at a café we've hosted at and share your group the evening before. Your meal up to ₹250 is included." },
  sports: { kicker: "Game", fallback: "SyncTrip game", unit: "court included", per: "player", icon: "sportIcon", all: "All games",
    desc: "Come alone or with a friend. We make a balanced game for your level, book the court and share your team the evening before." },
};

const sportOf = (slot: Slot) => SPORTS.find((s) => s.key === slot.sport) || null;
const nameOf = (c: ShowCategory, slot: Slot) =>
  (c === "movies" ? slot.movie?.name : null) || slot.title || (c === "sports" ? sportOf(slot)?.name : null) || COPY[c].fallback;

async function load(c: ShowCategory, id: string) {
  const [slots, pricing] = await Promise.all([getSlots(c), getPricing()]);
  return { slot: slots.find((s) => s.id === id) || null, pricing };
}

export async function showMetadata(c: ShowCategory, id: string): Promise<Metadata> {
  const { slot } = await load(c, id);
  if (!slot) return { title: { absolute: `${COPY[c].fallback} · SyncTrip` }, robots: { index: false, follow: true } };
  const name = nameOf(c, slot);
  const title = `${name} · ${slot.label} · SyncTrip`;
  const description = `Join a group of 4-6 people for ${name} on ${slot.label} in Chandigarh Tricity. ${COPY[c].unit[0].toUpperCase() + COPY[c].unit.slice(1)}.`;
  const image = c === "movies" && slot.movie?.image ? portrait(slot.movie.image, 600, 800) : "https://synctrip.in/og-home.png";
  return {
    title: { absolute: title }, description,
    alternates: { canonical: dateUrl(c, slot.id) },
    openGraph: { title, description, url: dateUrl(c, slot.id), siteName: "SyncTrip", locale: "en_IN", type: "website", images: [{ url: image }] },
  };
}

/** Small line icon before each fact (no labels: the icon says what it is). */
const Fi = ({ d }: { d: string }) => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d} /></svg>
);

export default async function ShowPage({ category: c, id }: { category: ShowCategory; id: string }) {
  const { slot, pricing } = await load(c, id);
  const copy = COPY[c];
  const back = categoryHref(c);
  const footer = <CategoryFooter current={c} blurb="Meet new people at fun plans every week in Chandigarh, Mohali & Panchkula." />;

  if (!slot) {
    return (
      <div className={`stl p-${c}`}>
        <Nav category={c} cta="See all dates" links={[]} />
        <section className="show-missing"><div className="wrap">
          <h1 className="h2">This date isn&apos;t open any more</h1>
          <p className="sub">It may have filled up or already happened. Pick another one.</p>
          <a className="sbtn sbtn-primary" href={back}>{copy.all}</a>
        </div></section>
        {footer}
      </div>
    );
  }

  const name = nameOf(c, slot);
  const price = slot.prices?.solo || pricing.prices[c].solo;
  const sport = c === "sports" ? sportOf(slot) : null;
  const art = c === "movies" && slot.movie?.image
    ? <img src={portrait(slot.movie.image, 480, 640)} alt={name} />
    : c === "hangouts"
      // Our own illustration (VectorCraft: café table, coffee, pizza, chat bubbles).
      ? <img className="show-art" src="/hangouts/art/hangout.svg" alt="" />
      : c === "sports"
        // Our own illustration (VectorCraft: court, racquet, shuttlecock, ball, whistle).
        ? <img className="show-art" src="/hangouts/art/sports.svg" alt="" />
        : <div className="show-poster-icon"><img src={`/hangouts/icons/${sport ? `sport-${sport.icon}` : copy.icon}.png`} alt="" /></div>;
  const shareText = c === "movies" ? `Want to watch ${name} with me on ${slot.label}?` : `Come with me to ${name} on ${slot.label}?`;

  return (
    <div className={`stl p-${c}`} id="top">
      <Nav category={c} cta="Book this date" links={[["#join", "Book"]]} />
      <header className="show-hero">
        <div className="wrap show-wrap">
          <a className="show-back" href={back}>← {copy.all}</a>
          <div className="show-top">
            <div className="show-poster">{art}</div>
            <div className="show-head">
              <span className="show-kicker">{sport ? sport.name : copy.kicker} · Tricity</span>
              <h1>{name}</h1>
              <ul className="show-facts">
                <li><Fi d="M7 3v3M17 3v3M4 9h16M5 5h14v15H5z" />{slot.label}</li>
                <li><Fi d="M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11zM12 12.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z" />{[slot.venueName, slot.area].filter(Boolean).join(" · ") || "Near your group"}</li>
                <li><Fi d="M12 7v5l3 2M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z" />Book by {slot.cutoffLabel}</li>
                {!!slot.signedUp && !slot.full && <li className="signed"><Fi d="M16 11a4 4 0 1 0-8 0M4 20a8 8 0 0 1 16 0" /><b>{slot.signedUp} signed up</b>&nbsp;so far</li>}
                <li className="price"><Fi d="M4 9V6h16v3a3 3 0 0 0 0 6v3H4v-3a3 3 0 0 0 0-6zM13 6v12" /><span><b>{rupees(price)}</b> / {copy.per} · {copy.unit}</span></li>
              </ul>
            </div>
          </div>
          <p className="show-desc">{copy.desc}</p>
          <div className="show-actions">
            {slot.full
              ? <span className="show-full">This date is full</span>
              : <a className="sbtn sbtn-primary show-book" href="#join">Book my seat · {rupees(price)}</a>}
            <ShareShow url={dateUrl(c, slot.id)} text={shareText} />
          </div>
        </div>
      </header>

      {!slot.full && (
        <section id="join">
          <div className="wrap join-grid one">
            <JoinWizard variant={c} slots={[slot]} pricing={pricing} fixedSlot />
          </div>
        </section>
      )}
      {footer}
    </div>
  );
}
