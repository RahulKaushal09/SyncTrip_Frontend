import React from "react";
import Link from "next/link";
import type { ActivityGuide, CityGuide } from "@/data/cityGuides";
import type { GuideFeed, GuideVenue } from "@/lib/cityGuideApi";
import { feedItems } from "@/lib/agenda";
import { Band, Crumbs, Faqs, HappeningCards, s, siteClass } from "@/components/Site/parts";
import AppBar from "./AppBar";
import VenueList from "./VenueList";

/** Side-by-side table of the guide's main places: setup from the guide, hours and price from each venue record. */
function CompareTable({ compare, venues }: { compare: NonNullable<ActivityGuide["compare"]>; venues: GuideVenue[] }) {
  const rows = compare.rows
    .map((r) => ({ ...r, venue: venues.find((v) => v.slug === r.slug) }))
    .filter((r): r is typeof r & { venue: GuideVenue } => !!r.venue);
  // A table of "Call to confirm" is worse than no table: wait until real hours or prices are on the venues.
  if (!rows.some((r) => r.venue.priceNote || r.venue.hours)) return null;
  return (
    <section className={s.section} aria-labelledby="compare-title">
      <div><h2 id="compare-title" className={s.h2}>{compare.title}</h2><p className={s.soft}>{compare.sub}</p></div>
      <div className={s.tableWrap}>
        <table className={s.table}>
          <thead><tr><th scope="col">Café</th><th scope="col">Setup</th><th scope="col">Price</th><th scope="col">Timings</th></tr></thead>
          <tbody>
            {rows.map(({ slug, setup, venue }) => (
              <tr key={slug}>
                <th scope="row"><Link href={`/places/${venue.slug}`}>{venue.name}</Link><span>{venue.locality}</span></th>
                <td data-label="Setup">{setup}</td>
                <td data-label="Price">{venue.priceNote || "Call to confirm"}</td>
                <td data-label="Timings">{venue.hours || "Call to confirm"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className={s.fine}>
        Checked {compare.checked}. Sources:{" "}
        {compare.sources.map((x, i) => (
          <React.Fragment key={x.url}>{i > 0 && ", "}<a href={x.url} target="_blank" rel="noopener noreferrer nofollow">{x.label}</a></React.Fragment>
        ))}.
      </p>
    </section>
  );
}

/** Tricity guides people come to with booking in mind: hosted events lead the page. */
const BOOKING_GUIDES = new Set(["gaming-board-games", "events-this-weekend", "fun-activities", "cafes-to-meet-people"]);

/** /city/<city>/<activity>: places for one thing, what's on, and how to go with people. */
export default function ActivityPage({ city, guide, venues, feed }: { city: CityGuide; guide: ActivityGuide; venues: GuideVenue[]; feed: GuideFeed }) {
  const name = city.cityName;
  const isTricity = city.citySlug === "chandigarh";
  const booking = isTricity && BOOKING_GUIDES.has(guide.slug);
  const boardGames = booking && guide.slug === "gaming-board-games";
  const cafes = booking && guide.slug === "cafes-to-meet-people";
  const items = feedItems(boardGames ? { ...feed, plans: [] } : feed, name);
  const next = items.find((x) => x.kind === "event" && !x.full);
  const track = { campaign: `city_guide_${city.citySlug}`, term: `${city.citySlug}/${guide.slug}` };
  const related = guide.related.flatMap((r) => city.activities.find((a) => a.slug === r) ?? []);
  const [lead, ...more] = guide.intro;

  const happening = (
    <HappeningCards
      title={boardGames ? "Upcoming board game meetups" : `Happening in ${name}`}
      sub={boardGames ? "Come solo or bring a friend. Check each date for the game, venue and price." : "Club events and open plans you can join. Many people come alone, so you won't be the only new face."}
      items={items}
      empty={
        <>
          <h3 className={s.h2}>{isTricity ? "New dates go up every week." : `No ${guide.navLabel.toLowerCase()} plans yet. Go first?`}</h3>
          <p className={s.soft}>{isTricity ? "Follow SyncTrip Chandigarh Club in the app to hear first." : "Pick a place below, post the plan, and people who are free will join."}</p>
          <a href="#get-app" className={s.cta}>{isTricity ? "Get the app" : "Post a plan"}</a>
        </>
      }
    />
  );

  return (
    <div className={siteClass}>
      <Crumbs items={[{ label: "Home", href: "/" }, { label: name, href: `/city/${city.citySlug}` }, { label: guide.navLabel }]} />
      <header className={s.head}>
        <h1 className={s.h1} style={{ maxWidth: "20ch" }}>{guide.h1}</h1>
        <p className={s.lead} style={{ maxWidth: "66ch" }}>{lead}</p>
        {more.map((t) => <p key={t} className={s.soft} style={{ maxWidth: "72ch" }}>{t}</p>)}
        {booking && (
          <div className={s.actions}>
            {cafes
              ? <a href="https://hangouts.synctrip.in/" className={s.cta}>See upcoming Café Tables</a>
              : next ? <Link href={next.href} className={s.cta}>{boardGames ? "Book the next game" : "Book the next event"}</Link>
              : <a href="#happening" className={s.cta}>See upcoming events</a>}
          </div>
        )}
      </header>

      {booking && happening}

      {guide.compare && <CompareTable compare={guide.compare} venues={venues} />}

      <section id="places" className={s.section} aria-labelledby="places-title">
        <div><h2 id="places-title" className={s.h2}>{guide.venuesTitle} in {name}</h2><p className={s.soft}>{city.placesSub}</p></div>
        <VenueList venues={venues} cityName={name} track={track} canPost={!isTricity} />
      </section>

      {!booking && happening}

      {guide.tips.length > 0 && (
        <section className={s.section} aria-labelledby="tips-title">
          <h2 id="tips-title" className={s.h2}>Good to know</h2>
          <div className={s.three}>{guide.tips.map((t) => <div key={t.title}><h3 className={s.h3}>{t.title}</h3><p>{t.text}</p></div>)}</div>
        </section>
      )}

      <Faqs title="Questions, answered" items={guide.faqs} />

      <section className={s.section} aria-labelledby="more-title">
        <h2 id="more-title" className={s.h2}>More to do in {name}</h2>
        <div className={s.pills}>
          {related.map((r) => <Link key={r.slug} href={`/city/${city.citySlug}/${r.slug}`} className={s.pill}>{r.navLabel}</Link>)}
          <Link href={`/city/${city.citySlug}`} className={s.pill}>Everything in {name}</Link>
        </div>
      </section>

      <Band
        id="get-app"
        title={isTricity ? "Find your next meetup in the SyncTrip app" : "Don't wait for your group chat to agree."}
        text={<>{isTricity ? "Follow SyncTrip Chandigarh Club and see upcoming board games, movies and café tables." : `Post what you want to do in ${name} and people who are free will join. Free on Android and iOS.`}{" "}<Link href="/friendship-app">How SyncTrip works</Link></>}
        track={track}
      />
      <AppBar track={track} text={`Find people to go with in ${name}`} />
    </div>
  );
}
