import React from "react";
import Link from "next/link";
import { ArrowRight, ChevronDown } from "lucide-react";
import type { CityGuide } from "@/data/cityGuides";
import { venuesForGuide, type GuideFeed, type GuideVenue } from "@/lib/cityGuideApi";
import { feedItems } from "@/lib/agenda";
import { Band, Crumbs, Faqs, HappeningCards, Mosaic, MoreLink, s, siteClass } from "@/components/Site/parts";
import AppBar from "./AppBar";

const BOOKING = [
  { href: "/city/chandigarh/gaming-board-games", title: "Board game meetups", note: "The next Blood on the Clocktower or board games session." },
  { href: "https://movies.synctrip.in/", title: "Movie Tables", note: "Pick a showtime. Your host meets the group with the tickets." },
  { href: "https://hangouts.synctrip.in/", title: "Café Tables", note: "Book one seat and meet a small group at a café." },
];

/** /city/<city>: what's on, what to do, where, and who with. */
export default function CityHub({ city, venues, feed }: { city: CityGuide; venues: GuideVenue[]; feed: GuideFeed }) {
  const track = { campaign: `city_guide_${city.citySlug}`, term: city.citySlug };
  // In the Tricity our club hosts events; elsewhere people post their own plans.
  const isTricity = city.citySlug === "chandigarh";
  const name = city.cityName;
  const [intro, ...more] = city.intro;
  const credits = city.activities.flatMap((a) => (a.image?.credit ? [{ label: a.navLabel, ...a.image.credit }] : []));

  return (
    <div className={siteClass}>
      <Crumbs items={[{ label: "Home", href: "/" }, { label: name }]} />

      <header className={s.cityHero}>
        {/* eslint-disable-next-line @next/next/no-img-element -- local file, already sized */}
        <img src={city.image.src} alt={city.image.alt} fetchPriority="high" />
        {city.image.credit && (
          <span className={s.credit}>Photo: <a href={city.image.credit.url} target="_blank" rel="noopener noreferrer nofollow">{city.image.credit.author}, {city.image.credit.license}</a></span>
        )}
        <div className={s.cityHeroText}>
          <h1 className={s.h1}>{city.h1}</h1>
          <div className={s.actions}>
            <a href="#happening" className={s.cta}>{isTricity ? "See upcoming events" : `See plans in ${name}`}</a>
            <a href="#get-app" className={`${s.pill} ${s.onPhoto}`} style={{ minHeight: 50 }}>{isTricity ? "Get the app" : "Post a plan"}</a>
          </div>
        </div>
      </header>

      <p className={s.lead} style={{ maxWidth: "72ch" }}>{intro}</p>

      <HappeningCards
        title={isTricity ? `Coming up in ${name}` : `Happening in ${name}`}
        sub="Many people come alone, so you won't be the only new face."
        items={feedItems(feed, name)}
        empty={isTricity ? (
          <>
            <h3 className={s.h2}>New dates go up every week.</h3>
            <p className={s.soft}>Follow SyncTrip Chandigarh Club in the app to hear first.</p>
            <a href="#get-app" className={s.cta}>Get the app</a>
          </>
        ) : (
          <>
            <h3 className={s.h2}>Nothing posted in {name} yet. Go first?</h3>
            <p className={s.soft}>Post what you want to do, and people who are free will join.</p>
            <a href="#get-app" className={s.cta}>Post a plan</a>
          </>
        )}
      />

      {isTricity && (
        <section className={s.section} aria-labelledby="tables-title">
          <h2 id="tables-title" className={s.h2}>Book a seat, meet a group</h2>
          <div className={s.clubs}>
            {BOOKING.map((b) => (
              <a key={b.href} href={b.href} className={s.line}><span><b>{b.title}</b><span>{b.note}</span></span><ArrowRight size={20} aria-hidden="true" /></a>
            ))}
          </div>
        </section>
      )}

      <section id="guides" className={s.section} aria-labelledby="guides-title">
        <div className={s.head}>
          <h2 id="guides-title" className={s.h2}>What are you in the mood for?</h2>
          {more.map((t) => <p key={t} className={s.soft} style={{ maxWidth: "72ch" }}>{t}</p>)}
        </div>
        <Mosaic
          tiles={city.activities.map((a) => {
            const n = venuesForGuide(venues, a).length;
            return { href: `/city/${city.citySlug}/${a.slug}`, title: a.navLabel, note: n ? `${n} places` : "Guide", image: a.image?.src };
          })}
        />
        {credits.length > 0 && (
          <p className={s.fine}>Photos: {credits.map((c, i) => (
            <React.Fragment key={c.label}>{i > 0 && "; "}{c.label} by <a href={c.url} target="_blank" rel="noopener noreferrer nofollow">{c.author} ({c.license})</a></React.Fragment>
          ))}.</p>
        )}
      </section>

      <div className={s.halves}>
        <section aria-labelledby="areas-title">
          <h2 id="areas-title" className={s.h2}>Pick your side of town</h2>
          <p className={s.soft}>{city.areasSub}</p>
          <div className={s.lines}>
            {city.areas.map((a) => {
              const here = venues.filter((v) => v.area === a.name);
              return (
                <details key={a.name} className={s.area}>
                  <summary>{a.name}<span>{here.length ? `${here.length} places` : ""}<ChevronDown size={20} aria-hidden="true" /></span></summary>
                  <div className={s.areaBody}>
                    <p>{a.note}</p>
                    <div>{here.slice(0, 8).map((v) => <Link key={v.slug} href={`/places/${v.slug}`} prefetch={false}>{v.name}</Link>)}</div>
                  </div>
                </details>
              );
            })}
          </div>
        </section>
        <section aria-labelledby="getaways-title">
          <h2 id="getaways-title" className={s.h2}>Get out for a day or two</h2>
          <p className={s.soft}>Rough drive times from {name}. Each guide shows what to see and who else is planning a trip.</p>
          <div className={s.trips}>
            {city.getaways.map((g) => (
              <Link key={g.slug} href={`/location/${g.slug}`} className={s.trip}><span>{g.distance}</span><b>{g.name}</b>{g.note}</Link>
            ))}
          </div>
          <MoreLink href={`/city/${city.citySlug}/treks-day-trips`}>Treks and day trips</MoreLink>
        </section>
      </div>

      <Faqs title={`New to ${name}?`} items={city.faqs} />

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
