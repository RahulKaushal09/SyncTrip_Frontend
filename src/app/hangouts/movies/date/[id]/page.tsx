import type { Metadata } from "next";
import { getSlots, portrait } from "../../../_lib/api";
import { getPricing, rupees } from "../../../_lib/pricing";
import { categoryHref, movieDateUrl } from "../../../_lib/links";
import JoinWizard from "../../../_components/JoinWizard";
import ShareShow from "../../../_components/ShareShow";
import { CategoryFooter, Nav } from "../../../_components/Shell";

/**
 * One movie show's own page (movies.synctrip.in/date/<id>). Opened from a poster or a date on the
 * movies page, or from a shared link / QR: the date is fixed, so booking starts at "You".
 */
export const revalidate = 60;
type Params = Promise<{ id: string }>;

async function load(id: string) {
  const [slots, pricing] = await Promise.all([getSlots("movies"), getPricing()]);
  return { slot: slots.find((s) => s.id === id) || null, pricing };
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { id } = await params;
  const { slot } = await load(id);
  if (!slot) return { title: { absolute: "Movie night · SyncTrip" }, robots: { index: false, follow: true } };
  const title = `${slot.movie?.name || slot.title || "Movie night"} · ${slot.label} · SyncTrip Movies`;
  const description = `Join a group of 4-6 people for ${slot.movie?.name || "a movie"} on ${slot.label} in Chandigarh Tricity. Ticket included, seats together.`;
  const image = slot.movie?.image ? portrait(slot.movie.image, 600, 800) : "https://synctrip.in/og-home.png";
  return {
    title: { absolute: title }, description,
    alternates: { canonical: movieDateUrl(slot.id) },
    openGraph: { title, description, url: movieDateUrl(slot.id), siteName: "SyncTrip", locale: "en_IN", type: "website", images: [{ url: image }] },
  };
}

export default async function MovieDatePage({ params }: { params: Params }) {
  const { id } = await params;
  const { slot, pricing } = await load(id);
  const back = categoryHref("movies");

  if (!slot) {
    return (
      <div className="stl p-movies">
        <Nav category="movies" cta="See all shows" links={[]} />
        <section className="show-missing"><div className="wrap">
          <h1 className="h2">This show isn&apos;t open any more</h1>
          <p className="sub">It may have filled up or already happened. Pick another one.</p>
          <a className="sbtn sbtn-primary" href={back}>See all movie nights</a>
        </div></section>
        <CategoryFooter current="movies" blurb="Meet new people at fun plans every week in Chandigarh, Mohali & Panchkula." />
      </div>
    );
  }

  const name = slot.movie?.name || slot.title || "Movie night";
  const price = slot.prices?.solo || pricing.prices.movies.solo;
  return (
    <div className="stl p-movies" id="top">
      <Nav category="movies" cta="Book this show" links={[["#join", "Book"]]} />
      <header className="show-hero">
        <div className="wrap show-wrap">
          <a className="show-back" href={back}>← All movie nights</a>
          <div className="show-top">
            <div className="show-poster">
              {slot.movie?.image ? <img src={portrait(slot.movie.image, 480, 640)} alt={name} /> : <div className="show-poster-empty">🎬</div>}
            </div>
            <div className="show-head">
              <span className="show-kicker">Movie night · Tricity</span>
              <h1>{name}</h1>
              <dl className="show-facts">
                <div><dt>When</dt><dd>{slot.label}</dd></div>
                <div><dt>Where</dt><dd>{[slot.venueName, slot.area].filter(Boolean).join(" · ") || "A cinema near your group"}</dd></div>
                <div><dt>Book by</dt><dd>{slot.cutoffLabel}</dd></div>
                <div><dt>Price</dt><dd>{rupees(price)} <em>/ person, ticket included</em></dd></div>
              </dl>
            </div>
          </div>
          <p className="show-desc">Come alone or with a friend. We make a group of 4-6, book your seats together and open your group chat the evening before.</p>
          <div className="show-actions">
            {slot.full
              ? <span className="show-full">This show is full</span>
              : <a className="sbtn sbtn-primary show-book" href="#join">Book my seat · {rupees(price)}</a>}
            <ShareShow url={movieDateUrl(slot.id)} text={`Want to watch ${name} with me on ${slot.label}?`} />
          </div>
        </div>
      </header>

      {!slot.full && (
        <section id="join">
          <div className="wrap join-grid one">
            <JoinWizard variant="movies" slots={[slot]} pricing={pricing} fixedSlot />
          </div>
        </section>
      )}
      <CategoryFooter current="movies" blurb="Meet new people at fun plans every week in Chandigarh, Mohali & Panchkula." />
    </div>
  );
}
