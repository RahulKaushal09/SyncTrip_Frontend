import React from "react";
import Link from "next/link";
import { BadgeCheck, Clock, IndianRupee, MapPin } from "lucide-react";
import type { ActivityGuide, CityGuide } from "@/data/cityGuides";
import type { GuideFeed, GuideVenue } from "@/lib/cityGuideApi";
import { feedItems } from "@/lib/agenda";
import { photoUrl } from "@/utils/photoUrl";
import { Band, Crumbs, HappeningCards, MoreLink, s, siteClass } from "@/components/Site/parts";
import AppBar from "./AppBar";
import { GoWithPeople } from "./VenueList";
import { bestFor } from "./labels";

const EVENT_KINDS = ["events", "exhibitions", "theatre", "concerts", "comedy", "live_music", "open_mic"];
const words = (t: string) => t.replace(/_/g, " ");
const cap = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);

/**
 * /places/<slug>: one venue. The facts people searched for first, then the reason to be
 * on SyncTrip: what's on there, and a way to go with people.
 */
export default function PlacePage({ city, venue, guides, related, feed, cityFeed }: {
  city: CityGuide;
  venue: GuideVenue;
  /** Activity guides that list this venue (first = primary). */
  guides: ActivityGuide[];
  related: GuideVenue[];
  /** Events and plans at this venue, and in the whole city. */
  feed: GuideFeed;
  cityFeed: GuideFeed;
}) {
  const guide = guides[0];
  const name = city.cityName;
  const isTricity = city.citySlug === "chandigarh";
  const where = [venue.locality, venue.area].filter(Boolean).join(", ");
  // Town or city after the name: "Kalagram, Chandigarh". Not when the name says it, nor on day trips outside the city.
  const area = venue.area?.split(" & ")[0] ?? "";
  const town = area && (isTricity || / Delhi$/.test(area)) ? area : name;
  const said = venue.name.toLowerCase();
  const title = /day trips/i.test(venue.area ?? "") || said.includes(town.toLowerCase()) || said.includes(name.toLowerCase()) || said.includes("gurugram") ? venue.name : `${venue.name}, ${town}`;
  const track = { campaign: `venue_${city.citySlug}`, term: venue.slug };
  const photos = venue.photos.slice(0, 3);
  // Event venues (theatres, comedy and music rooms): people search "events today", so that leads.
  const eventVenue = venue.activities.some((a) => EVENT_KINDS.includes(a));
  const here = feedItems(feed, name);
  const nearby = feedItems(cityFeed, name).filter((x) => !here.some((h) => h.id === x.id)).slice(0, 3);

  const rail = (here.length > 0 || eventVenue) && (
    <HappeningCards
      title={`What's on at ${venue.name}`}
      items={here}
      empty={
        <>
          <h3 className={s.h2}>Nothing on SyncTrip here this week.</h3>
          <Link href="/events" className={s.cta}>See all events</Link>
        </>
      }
    />
  );

  return (
    <div className={siteClass}>
      <Crumbs items={[
        { label: "Home", href: "/" },
        { label: name, href: `/city/${city.citySlug}` },
        ...(guide ? [{ label: guide.navLabel, href: `/city/${city.citySlug}/${guide.slug}` }] : []),
        { label: venue.name },
      ]} />
      <header>
        <h1 className={s.h1}>{title}</h1>
        <p className={s.lead} style={{ marginTop: 10 }}>{cap(words(venue.activities[0] || "place"))} in {where || name}</p>
      </header>

      {photos.length > 0 && (
        <div className={s.gallery} data-n={photos.length}>
          {photos.map((p, i) => (
            // eslint-disable-next-line @next/next/no-img-element -- CDN, sized here
            <img key={p.src} src={photoUrl(p.src, i ? 640 : 1160, i ? 480 : 780)} alt={p.alt || venue.name} loading={i ? "lazy" : undefined} />
          ))}
        </div>
      )}

      {eventVenue && rail}

      <div className={s.split}>
        <div className={s.placeMain}>
          <div className={s.placeFacts}>
            {where && <span className={s.fact}><MapPin size={22} aria-hidden="true" />{where}</span>}
            {venue.hours && <span className={s.fact}><Clock size={22} aria-hidden="true" />{venue.hours}</span>}
            {venue.priceNote && <span className={s.fact}><IndianRupee size={22} aria-hidden="true" />{venue.priceNote}</span>}
          </div>
          {venue.description && (
            <section className={s.section} style={{ gap: 12 }} aria-labelledby="about-title">
              <h2 id="about-title" className={s.h2}>About {venue.name}</h2>
              <p style={{ fontSize: 18, maxWidth: "62ch" }}>{venue.description}</p>
              {venue.bestFor.length > 0 && <p className={s.soft}>Good for {bestFor(venue)}.</p>}
            </section>
          )}
          {(venue.activities.length > 0 || guides.length > 0) && (
            <section className={s.section} style={{ gap: 14 }} aria-labelledby="do-title">
              <h2 id="do-title" className={s.h2}>Things to do here</h2>
              {venue.activities.length > 0 && <p>{cap(venue.activities.map(words).join(", "))}</p>}
              <div className={s.pills}>
                {guides.map((g) => <Link key={g.slug} href={`/city/${city.citySlug}/${g.slug}`} className={s.pill}>{g.navLabel} in {name}</Link>)}
              </div>
            </section>
          )}
        </div>
        <aside className={`${s.aside} ${s.panel}`}>
          {venue.syncTripHosted && <span className={s.hosted}><BadgeCheck size={20} aria-hidden="true" />SyncTrip has hosted here</span>}
          <h2 className={s.h2}>Go with people, not alone.</h2>
          <p className={s.soft}>{isTricity ? `We host events around ${name} through the week. Come alone and we seat you with a group.` : `Friends busy? Post a plan for ${venue.name} with a date and time. People in ${name} who are up for it join, you chat, then meet here.`}</p>
          <div className={s.actions}>
            {isTricity ? <Link href="/events" className={s.cta}>See upcoming events</Link> : <GoWithPeople venue={venue} cityName={name} track={track} />}
            {venue.mapsUrl && <a className={s.link} href={venue.mapsUrl} target="_blank" rel="noopener noreferrer nofollow">Directions</a>}
          </div>
        </aside>
      </div>

      {!eventVenue && rail}
      {nearby.length > 0 && <HappeningCards id="city-week" title={isTricity ? `Coming up in ${name}` : `Happening in ${name}`} items={nearby} empty={null} />}

      {related.length > 0 && guide && (
        <section className={s.section} aria-labelledby="nearby-title">
          <h2 id="nearby-title" className={s.h2}>More {guide.navLabel.toLowerCase()} in {name}</h2>
          <div className={`${s.twoCols} ${s.lines}`}>
            {related.map((r) => <Link key={r.slug} href={`/places/${r.slug}`} className={s.line}><span><b>{r.name}</b><span>{[r.locality, r.area].filter(Boolean).join(", ")}</span></span></Link>)}
          </div>
          <MoreLink href={`/city/${city.citySlug}/${guide.slug}`}>See the full guide</MoreLink>
        </section>
      )}

      <Band
        title={isTricity ? "Come alone. Leave with a group chat." : "Don't wait for your group chat to agree."}
        text={<>See what&apos;s on in {name} and who is up for it. Free on Android and iOS. <Link href="/friendship-app">How SyncTrip works</Link></>}
        track={track}
      />
      <AppBar track={track} text={`Find people to go with in ${name}`} />
    </div>
  );
}
