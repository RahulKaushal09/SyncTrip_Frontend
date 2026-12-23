import React from "react";
import Link from "next/link";
import { ArrowRight, CalendarDays, Compass, MapPin, Store } from "lucide-react";
import type { ActivityGuide, CityGuide } from "@/data/cityGuides";
import { venuesForGuide, type GuideFeed, type GuideVenue } from "@/lib/cityGuideApi";
import AppBar from "./AppBar";
import { AppCtaBand, GuideFaqList, GuideHero, GuideIcon, HappeningRail } from "./parts";
import VenueExplorer from "./VenueExplorer";
import styles from "./CityGuide.module.css";

const accentStyle = (accent: string) => ({ ["--accent" as string]: accent }) as React.CSSProperties;

/** Side-by-side table of the guide's main places: setup from the guide, hours and price from each venue record. */
function CompareTable({ compare, venues }: { compare: NonNullable<ActivityGuide["compare"]>; venues: GuideVenue[] }) {
  const rows = compare.rows
    .map((r) => ({ ...r, venue: venues.find((v) => v.slug === r.slug) }))
    .filter((r): r is typeof r & { venue: GuideVenue } => !!r.venue);
  // A table of "Call to confirm" is worse than no table: wait until real hours or prices are on the venues.
  if (!rows.some((r) => r.venue.priceNote || r.venue.hours)) return null;
  return (
    <section className={styles.section} aria-labelledby="compare-title">
      <div className={styles.sectionHead}>
        <div>
          <h2 id="compare-title" className={styles.h2}>{compare.title}</h2>
          <p className={styles.sub}>{compare.sub}</p>
        </div>
      </div>
      <div className={styles.compareWrap}>
        <table className={styles.compare}>
          <thead>
            <tr>
              <th scope="col">Café</th>
              <th scope="col">Setup</th>
              <th scope="col">Price</th>
              <th scope="col">Timings</th>
            </tr>
          </thead>
          <tbody>
            {rows.map(({ slug, setup, venue }) => (
              <tr key={slug}>
                <th scope="row">
                  <Link href={`/places/${venue.slug}`}>{venue.name}</Link>
                  <span>{venue.locality}</span>
                </th>
                <td data-label="Setup">{setup}</td>
                <td data-label="Price">{venue.priceNote || <em>Call to confirm</em>}</td>
                <td data-label="Timings">{venue.hours || <em>Call to confirm</em>}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className={styles.compareNote}>
        Checked {compare.checked}. Sources:{" "}
        {compare.sources.map((s, i) => (
          <React.Fragment key={s.url}>
            {i > 0 && ", "}
            <a href={s.url} target="_blank" rel="noopener noreferrer nofollow">{s.label}</a>
          </React.Fragment>
        ))}
        .
      </p>
    </section>
  );
}

const chandigarhBookingGuides = new Set(["gaming-board-games", "events-this-weekend", "fun-activities", "cafes-to-meet-people"]);

const upcomingClubEvents = (feed: GuideFeed) => {
  const now = Date.now();
  return feed.events.filter((event) => Date.parse(event.startsAt) > now);
};

/* ======================= /city/<city>/<activity> ======================= */

export function ActivityGuideView({
  city, guide, venues, feed,
}: {
  city: CityGuide;
  guide: ActivityGuide;
  venues: GuideVenue[];
  feed: GuideFeed;
}) {
  const areas = new Set(venues.map((v) => v.area).filter(Boolean));
  const related = guide.related
    .map((s) => city.activities.find((a) => a.slug === s))
    .filter((a): a is ActivityGuide => !!a);
  const bookingGuide = city.citySlug === "chandigarh" && chandigarhBookingGuides.has(guide.slug);
  const boardGames = bookingGuide && guide.slug === "gaming-board-games";
  const cafeGuide = bookingGuide && guide.slug === "cafes-to-meet-people";
  const visibleFeed = bookingGuide
    ? { events: upcomingClubEvents(feed), plans: boardGames ? [] : feed.plans }
    : feed;
  const nextBookable = visibleFeed.events.find((event) => !event.soldOut && event.seatsLeft > 0);
  const upcoming = visibleFeed.events.length + visibleFeed.plans.length;
  const track = { campaign: `city_guide_${city.citySlug}`, term: `${city.citySlug}/${guide.slug}` };

  return (
    <div className={styles.page} style={accentStyle(guide.accent)}>
      <GuideHero
        crumbs={[
          { label: "Home", href: "/" },
          { label: city.cityName, href: `/city/${city.citySlug}` },
          { label: guide.navLabel },
        ]}
        kicker={guide.kicker}
        title={guide.h1}
        intro={guide.intro}
        image={guide.image}
        stats={[
          ...(venues.length ? [{ icon: <Store size={15} aria-hidden />, label: `${venues.length} places` }] : []),
          ...(areas.size ? [{ icon: <MapPin size={15} aria-hidden />, label: [...areas].slice(0, 3).join(" · ") }] : []),
          ...(upcoming ? [{ icon: <CalendarDays size={15} aria-hidden />, label: `${upcoming} upcoming on SyncTrip` }] : []),
        ]}
        actions={
          <>
            {bookingGuide ? (
              <>
                {nextBookable && !cafeGuide ? (
                  <Link href={nextBookable.url} className={styles.btnPrimary}>
                    {boardGames ? "Book the next game" : "Book the next club event"} <ArrowRight size={16} aria-hidden />
                  </Link>
                ) : (
                  <a href={cafeGuide ? "https://hangouts.synctrip.in/" : "#happening"} className={styles.btnPrimary}>
                    {cafeGuide ? "See upcoming Café Tables" : "See upcoming events"} <ArrowRight size={16} aria-hidden />
                  </a>
                )}
                <a href="#get-app" className={styles.btnGhost}>Get the SyncTrip app</a>
              </>
            ) : (
              <>
                <a href="#places" className={styles.btnPrimary}>
                  See places <ArrowRight size={16} aria-hidden />
                </a>
                <a href="#happening" className={styles.btnGhost}>What&apos;s on this week</a>
              </>
            )}
          </>
        }
      />

      <div className={styles.body}>
        {guide.compare && <CompareTable compare={guide.compare} venues={venues} />}

        <HappeningRail
          track={track}
          feed={visibleFeed}
          cityName={city.cityName}
          title={boardGames ? "Upcoming board-game meetups" : `Happening on SyncTrip in ${city.cityName}`}
          sub={boardGames
            ? "Come solo or bring a friend. Check each date for the game, venue, and price."
            : "Club events and open plans you can join. Many people come alone, so you won't be the only new face."}
          hostedOnly={boardGames}
          emptyTitle={`No ${guide.navLabel.toLowerCase()} plans posted for the next few weeks yet`}
        />

        <section id="places" className={styles.section} aria-labelledby="places-title">
          <div className={styles.sectionHead}>
            <div>
              <h2 id="places-title" className={styles.h2}>{guide.venuesTitle} in {city.cityName}</h2>
              <p className={styles.sub}>
                {city.placesSub} Tap <b>Go with people</b> on any place to plan it with others on SyncTrip.
              </p>
            </div>
          </div>
          <VenueExplorer
            track={track}
            venues={venues}
            icon={guide.icon}
            cityName={city.cityName}
            emptyText="We're adding places for this guide. Check back soon, or start a plan in the app."
          />
        </section>

        {guide.tips.length > 0 && (
          <section className={styles.section} aria-labelledby="tips-title">
            <div className={styles.sectionHead}>
              <h2 id="tips-title" className={styles.h2}>Good to know</h2>
            </div>
            <div className={styles.tipGrid}>
              {guide.tips.map((t, i) => (
                <div key={t.title} className={styles.tip}>
                  <span className={styles.tipNum}>{i + 1}</span>
                  <h3>{t.title}</h3>
                  <p>{t.text}</p>
                </div>
              ))}
            </div>
          </section>
        )}

        <GuideFaqList faqs={guide.faqs} title={`${guide.navLabel} in ${city.cityName}: FAQs`} />

        <section className={styles.section} aria-labelledby="more-title">
          <div className={styles.sectionHead}>
            <h2 id="more-title" className={styles.h2}>More to do in {city.cityName}</h2>
          </div>
          <div className={styles.relatedRow}>
            {related.map((r) => (
              <Link key={r.slug} href={`/city/${city.citySlug}/${r.slug}`} className={styles.relatedLink} style={accentStyle(r.accent)}>
                <GuideIcon name={r.icon} size={16} /> {r.navLabel}
              </Link>
            ))}
            <Link href={`/city/${city.citySlug}`} className={styles.relatedLink}>
              <Compass size={16} aria-hidden /> Everything in {city.cityName}
            </Link>
          </div>
        </section>

        <AppCtaBand cityName={city.cityName} track={track} community={bookingGuide} />
      </div>
      <AppBar track={track} text={`Find people to go with in ${city.cityName}`} />
    </div>
  );
}

/* ======================= /city/<city> hub ======================= */

export function CityGuideHubView({ city, venues, feed }: { city: CityGuide; venues: GuideVenue[]; feed: GuideFeed }) {
  const counts = new Map(city.activities.map((a) => [a.slug, venuesForGuide(venues, a).length]));
  const track = { campaign: `city_guide_${city.citySlug}`, term: city.citySlug };
  const areaCounts = new Map<string, number>();
  const isTricity = city.citySlug === "chandigarh";
  const visibleFeed = isTricity ? { ...feed, events: upcomingClubEvents(feed) } : feed;
  venues.forEach((v) => areaCounts.set(v.area, (areaCounts.get(v.area) || 0) + 1));
  const happening = (
    <HappeningRail
      track={track}
      feed={visibleFeed}
      cityName={city.cityName}
      title={`This week with SyncTrip in ${city.cityName}`}
      sub="Board-game nights, runs, sports and outings people are organising right now. Join one, or post your own."
      emptyTitle="Nothing posted for the next few weeks yet"
    />
  );

  return (
    <div className={styles.page}>
      <GuideHero
        crumbs={[{ label: "Home", href: "/" }, { label: city.cityName }]}
        kicker={city.kicker}
        title={city.h1}
        intro={city.intro}
        image={city.image}
        stats={[
          { icon: <Compass size={15} aria-hidden />, label: `${city.activities.length} ways to spend a day` },
          ...(venues.length ? [{ icon: <Store size={15} aria-hidden />, label: `${venues.length} places` }] : []),
        ]}
        actions={
          <>
            <a href={isTricity ? "#happening" : "#guides"} className={styles.btnPrimary}>
              {isTricity ? "See upcoming events" : "Find something to do"} <ArrowRight size={16} aria-hidden />
            </a>
            <a href={isTricity ? "#get-app" : "#happening"} className={styles.btnGhost}>
              {isTricity ? "Get the SyncTrip app" : "What's on this week"}
            </a>
          </>
        }
      />

      <div className={styles.body}>
        {isTricity && (
          <section className={styles.section} aria-labelledby="tricity-title">
            <div className={styles.sectionHead}>
              <h2 id="tricity-title" className={styles.h2}>Join a plan in Tri-City</h2>
            </div>
            <div className={styles.linkGrid}>
              <Link href="/city/chandigarh/gaming-board-games" className={styles.linkCard}>
                <span className={styles.linkTop}>Board-game meetups <ArrowRight size={16} aria-hidden /></span>
                <span className={styles.linkNote}>Find the next Blood on the Clocktower or board-game session.</span>
              </Link>
              <a href="https://movies.synctrip.in/" className={styles.linkCard}>
                <span className={styles.linkTop}>Movie Tables <ArrowRight size={16} aria-hidden /></span>
                <span className={styles.linkNote}>Pick a showtime. Your host meets the group with the tickets.</span>
              </a>
              <a href="https://hangouts.synctrip.in/" className={styles.linkCard}>
                <span className={styles.linkTop}>Café Tables <ArrowRight size={16} aria-hidden /></span>
                <span className={styles.linkNote}>Book one seat and meet a small group at a café.</span>
              </a>
            </div>
          </section>
        )}
        {isTricity && happening}
        <section id="guides" className={styles.section} aria-labelledby="guides-title">
          <div className={styles.sectionHead}>
            <div>
              <h2 id="guides-title" className={styles.h2}>What do you feel like doing?</h2>
              <p className={styles.sub}>Each guide lists the best places in {city.cityName}, and the SyncTrip events and plans happening there.</p>
            </div>
          </div>
          <div className={styles.tileGrid}>
            {city.activities.map((a) => (
              <Link key={a.slug} href={`/city/${city.citySlug}/${a.slug}`} className={styles.tile} style={accentStyle(a.accent)}>
                {a.image && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={a.image.src} alt="" loading="lazy" />
                )}
                <span className={styles.tileIcon}><GuideIcon name={a.icon} size={20} /></span>
                <h3 className={styles.tileTitle}>{a.navLabel}</h3>
                <span className={styles.tileMeta}>
                  <span>{counts.get(a.slug) ? `${counts.get(a.slug)} places` : "Guide"}</span>
                  <ArrowRight size={16} aria-hidden />
                </span>
              </Link>
            ))}
          </div>
        </section>

        {!isTricity && happening}

        <section className={styles.section} aria-labelledby="areas-title">
          <div className={styles.sectionHead}>
            <div>
              <h2 id="areas-title" className={styles.h2}>{city.areasTitle}</h2>
              <p className={styles.sub}>{city.areasSub}</p>
            </div>
          </div>
          <div className={styles.areaGrid}>
            {city.areas.map((a) => (
              <div key={a.name} className={styles.area}>
                <h3>
                  <MapPin size={16} aria-hidden /> {a.name}
                  {areaCounts.get(a.name) ? <span className={styles.chipCount}>· {areaCounts.get(a.name)} places</span> : null}
                </h3>
                <p>{a.note}</p>
              </div>
            ))}
          </div>
        </section>

        <section className={styles.section} aria-labelledby="getaways-title">
          <div className={styles.sectionHead}>
            <div>
              <h2 id="getaways-title" className={styles.h2}>Weekend getaways from {city.cityName}</h2>
              <p className={styles.sub}>Approximate drive times. Each guide shows what to see and who else is planning a trip there.</p>
            </div>
            <Link href={`/city/${city.citySlug}/treks-day-trips`} className={styles.btnOutline}>
              Treks &amp; day trips <ArrowRight size={15} aria-hidden />
            </Link>
          </div>
          <div className={styles.linkGrid}>
            {city.getaways.map((g) => (
              <Link key={g.slug} href={`/location/${g.slug}`} className={styles.linkCard}>
                <span className={styles.linkTop}>
                  {g.name}
                  <span className={styles.linkDist}>{g.distance}</span>
                </span>
                <span className={styles.linkNote}>{g.note}</span>
              </Link>
            ))}
          </div>
        </section>

        <GuideFaqList faqs={city.faqs} title={`Things to do in ${city.cityName}: FAQs`} />

        <AppCtaBand cityName={city.cityName} track={track} community={isTricity} />
      </div>
      <AppBar track={track} text={`Find people to go with in ${city.cityName}`} />
    </div>
  );
}
