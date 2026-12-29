import React from "react";
import Link from "next/link";
import { BadgeCheck, CalendarDays, Check, ChevronDown, MapPin, Star } from "lucide-react";
import { Club, ClubEvent } from "@/types";
import type { EventCard, EventProof } from "@/utils/club.api.utils";
import { wholePhotoUrl } from "@/utils/photoUrl";
import RichText from "@/components/common/RichText";
import { brandFonts } from "@/fonts/brand";
import ClubEventBooking from "./ClubEventBooking";
import CoverPhoto from "./CoverPhoto";
import EventMoments from "./EventMoments";
import EventReviews from "./EventReviews";
import GetAppCta from "./GetAppCta";
import { formatDayAndTime, formatDayMonth, formatTime, humanize, isPast, ratingText } from "./shareFormat";
import styles from "./EventPage.module.css";

type Props = {
  event: ClubEvent;
  /** The organiser's public profile. */
  club?: Club | null;
  /** The organiser's other events. */
  moreFromClub?: EventCard[];
  /** moreFromClub holds events that already happened. */
  moreIsPast?: boolean;
  /** Photos and reviews from earlier events; null leaves both sections out. */
  proof?: EventProof | null;
};

function Ticks({ items }: { items: string[] }) {
  return (
    <ul className={styles.ticks}>
      {items.map((item) => (
        <li key={item}><Check size={20} strokeWidth={2.6} aria-hidden="true" /><span>{item}</span></li>
      ))}
    </ul>
  );
}

/**
 * A single club event, as seen by whoever opened the shared link.
 *
 * Order: what, when, where, then proof from earlier guests, then the details.
 * The API also returns an attendee sample and host phone numbers for callers
 * who are entitled to them. Neither is rendered here at all - a public URL is
 * not a place to publish who is going.
 */
export default function ClubEventShareDetail({ event, club = null, moreFromClub = [], moreIsPast = false, proof = null }: Props) {
  const cover = event.coverImageUrl || event.media?.find((m) => m.type === "image")?.url || null;
  const venue = event.venue ?? null;
  const isCancelled = event.status === "cancelled";
  const hasEnded = !isCancelled && isPast(event.endsAt || event.startsAt);
  const when = formatDayAndTime(event.startsAt, event.endsAt);
  const place = venue?.name || venue?.locality || null;
  const area = venue?.address || (venue?.name ? venue.locality : null);
  const { lat, lng } = venue?.location ?? {};
  const mapQuery = lat && lng ? `${lat},${lng}` : [venue?.name, venue?.address || venue?.locality].filter(Boolean).join(", ");
  const rating = proof?.rating ?? null;
  const logo = club?.logoUrl || event.club?.logoUrl || null;
  const beforeYouCome = [
    typeof event.ageMin === "number" && event.ageMin > 0 && !event.rules?.some((r) => r.trim().startsWith(`${event.ageMin}+`)) ? `Ages ${event.ageMin} and up` : null,
    event.doorsOpenAt ? `Doors open at ${formatTime(event.doorsOpenAt)}` : null,
    event.languages?.length ? `Languages: ${event.languages.map(humanize).join(", ")}` : null,
    ...(event.rules ?? []),
  ].filter((x): x is string => !!x);
  const refunds = !isCancelled ? event.refundPolicyLines ?? [] : [];

  return (
    <div className={`${brandFonts} ${styles.page}`}>
      <div className={styles.grid}>
        <div className={styles.top}>
          <CoverPhoto src={cover} alt={`${event.title}${venue?.name ? ` at ${venue.name}` : ""}`} />

          <div className={styles.intro}>
            {(isCancelled || hasEnded) && (
              <p className={styles.notice} data-warn={isCancelled}>
                {isCancelled
                  ? `This event was cancelled by the organiser.${event.cancellation?.reason ? ` Reason: ${event.cancellation.reason}` : ""}`
                  : "This event has ended."}
              </p>
            )}
            {rating && (
              <a href="#reviews" className={styles.rating}>
                <Star size={20} aria-hidden="true" className={styles.starOn} />
                <b>{ratingText(rating.average)}</b>
                <span>{rating.count} review{rating.count === 1 ? "" : "s"}{proof?.scope === "club" ? " of this club" : ""}</span>
              </a>
            )}
            <h1 className={styles.h1}>{event.title}</h1>
            {event.subtitle && <p className={styles.subtitle}>{event.subtitle}</p>}
            <div className={styles.facts}>
              {when && (
                <div><CalendarDays size={22} aria-hidden="true" /><p><b>{when.day}</b><span>{when.time}</span></p></div>
              )}
              {place && (
                <div>
                  <MapPin size={22} aria-hidden="true" />
                  <p>
                    <b>{place}</b>
                    <span>
                      {area ? `${area} ` : ""}
                      <a href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(mapQuery)}`} target="_blank" rel="noopener noreferrer">Directions</a>
                    </span>
                  </p>
                </div>
              )}
            </div>
          </div>

          {proof && <EventMoments moments={proof.moments} title={proof.scope === "series" ? "Moments from earlier events" : "Moments from this club"} />}
          {proof && <EventReviews proof={proof} />}

          {event.description && (
            <section className={styles.section}>
              <h2 className={styles.h2}>About this event</h2>
              <RichText text={event.description} className={styles.prose} />
            </section>
          )}
          {(event.whatToExpect?.length ?? 0) > 0 && (
            <section className={styles.section}>
              <h2 className={styles.h2}>What to expect</h2>
              <Ticks items={event.whatToExpect!} />
            </section>
          )}
          {(event.whatsIncluded?.length ?? 0) > 0 && (
            <section className={styles.section}>
              <h2 className={styles.h2}>What you get</h2>
              <Ticks items={event.whatsIncluded!} />
            </section>
          )}
        </div>

        {isCancelled || hasEnded ? (
          <aside className={`${styles.booking} ${styles.closed}`}>
            <h2 className={styles.h2}>{isCancelled ? "This event was cancelled" : "This event has ended"}</h2>
            <p>Follow {event.club?.name || "this club"} on SyncTrip to catch the next one.</p>
            <GetAppCta appPath={`/share/club-event/${event.id}`} label="Open in the app" note="Free on Android and iOS." />
          </aside>
        ) : (
          <ClubEventBooking event={event} />
        )}

        <div className={styles.rest}>
          {(beforeYouCome.length > 0 || refunds.length > 0) && (
            <section className={styles.section}>
              <h2 className={styles.h2}>Good to know</h2>
              <div>
                {beforeYouCome.length > 0 && (
                  <details className={styles.fold} open>
                    <summary>Before you come<ChevronDown size={20} aria-hidden="true" /></summary>
                    <ul>{beforeYouCome.map((line) => <li key={line}>{line}</li>)}</ul>
                  </details>
                )}
                {refunds.length > 0 && (
                  <details className={styles.fold}>
                    <summary>Cancelling and refunds<ChevronDown size={20} aria-hidden="true" /></summary>
                    <ul>
                      {refunds.map((line) => <li key={line}>{line}</li>)}
                      <li>Cancel from your ticket in the SyncTrip app. Refunds go back to your original payment method.</li>
                    </ul>
                  </details>
                )}
              </div>
            </section>
          )}

          {event.club?.name && (
            <section className={styles.section}>
              <h2 className={styles.h2}>Your host</h2>
              <div className={styles.host}>
                {logo ? (
                  // eslint-disable-next-line @next/next/no-img-element -- Gumlet CDN, already sized
                  <img src={logo} alt={`${event.club.name} logo`} loading="lazy" />
                ) : (
                  <span aria-hidden="true">{event.club.name.charAt(0)}</span>
                )}
                <div>
                  <b>{event.club.name}{event.club.isVerified && <BadgeCheck size={18} aria-label="Verified club" />}</b>
                  <small>{[event.club.isVerified ? "Verified club" : "Club", club?.locality].filter(Boolean).join(" · ")}</small>
                </div>
                <Link href={`/share/club/${event.clubId}`} className={styles.ghost}>View club</Link>
              </div>
              {(event.hosts?.length ?? 0) > 0 && (
                <ul className={styles.people}>
                  {event.hosts!.map((h, i) => (
                    <li key={`${h.name}-${i}`} className={styles.who}>
                      {h.avatarUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={h.avatarUrl} alt="" loading="lazy" />
                      ) : (
                        <span aria-hidden="true">{h.name.charAt(0).toUpperCase()}</span>
                      )}
                      <div><b>{h.name}</b><small>{h.role || "Host"}</small></div>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          )}
        </div>
      </div>

      {moreFromClub.length > 0 && (
        <section className={`${styles.section} ${styles.more}`}>
          <h2 className={styles.h2}>{moreIsPast ? "Earlier events by this club" : "More from this club"}</h2>
          <div className={styles.cards}>
            {moreFromClub.map((e) => (
              <Link key={e.id} href={`/share/club-event/${e.id}`} className={styles.eventCard}>
                {/* eslint-disable-next-line @next/next/no-img-element -- Gumlet CDN, sized here */}
                {e.imageUrl ? <img src={wholePhotoUrl(e.imageUrl, { w: 640 })} alt="" loading="lazy" /> : <span className={styles.shotBlank} />}
                <b>{e.title}</b>
                <span>{[formatDayMonth(e.startsAt), moreIsPast ? null : formatTime(e.startsAt), e.locality || e.venueName].filter(Boolean).join(", ")}</span>
                {!moreIsPast && <b className={styles.eventPrice}>{e.wasPrice ? <s>₹{e.wasPrice.toLocaleString("en-IN")}</s> : null}{e.isFree ? "Free" : `₹${e.price.toLocaleString("en-IN")}`}</b>}
              </Link>
            ))}
          </div>
        </section>
      )}

      <p className={styles.foot}><Link href="/explore/plans">Explore more local plans and meetups</Link></p>
    </div>
  );
}
