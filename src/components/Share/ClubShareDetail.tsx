import React from "react";
import Link from "next/link";
import { BadgeCheck, Check, ChevronDown, Star } from "lucide-react";
import { Club, ClubEvent } from "@/types";
import type { EventCard, EventProof } from "@/utils/club.api.utils";
import { wholePhotoUrl } from "@/utils/photoUrl";
import RichText from "@/components/common/RichText";
import { brandFonts } from "@/fonts/brand";
import ClubPastEvents from "./ClubPastEvents";
import CoverPhoto from "./CoverPhoto";
import EventMoments from "./EventMoments";
import EventReviews from "./EventReviews";
import GetAppCta from "./GetAppCta";
import { formatTime, leadPass, passReserve, ratingText } from "./shareFormat";
import styles from "./EventPage.module.css";

type Props = {
  club: Club;
  upcomingEvents: ClubEvent[];
  pastEvents?: EventCard[];
  /** The club's rating, reviews and photos. */
  proof?: EventProof | null;
};

/** Some clubs typed words where the icon goes; those are left out. */
const isEmoji = (icon?: string | null) => !!icon && icon.length <= 8 && !/[\p{L}\d]/u.test(icon);
const rupees = (n: number) => `₹${Math.round(n).toLocaleString("en-IN")}`;
const shortDay = (iso: string) =>
  new Date(iso).toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short", timeZone: "Asia/Kolkata" });

/** What the button says, and the usual price while a discount runs. */
function offer(e: ClubEvent): { label: string; open: boolean; was: number | null; badge: string | null } {
  const lead = leadPass(e.passes, e);
  const soldOut = e.status === "sold_out" || ((e.capacity ?? 0) > 0 && (e.seatsLeft ?? 0) <= 0) || (!!e.passes?.length && !lead);
  if (soldOut) return { label: "Sold out", open: false, was: null, badge: null };
  const price = lead?.pass.price ?? (e.pricing?.isFree ? 0 : e.tierInfo?.current?.price ?? e.pricing?.ticketPrice ?? 0);
  const verb = lead && passReserve(lead.pass) ? "Reserve" : "Book";
  return {
    label: price > 0 ? `${verb} for ${rupees(price)}` : "Book for free",
    open: true,
    was: lead?.pass.wasPrice ?? null,
    badge: lead?.pass.wasPrice ? e.pricing?.sale?.badge || null : null,
  };
}

function EventText({ event: e, fallbackPlace, className }: { event: ClubEvent; fallbackPlace?: string | null; className: string }) {
  const o = offer(e);
  const href = `/share/club-event/${e.id}`;
  return (
    <div className={className}>
      <h3><Link href={href}>{e.title}</Link></h3>
      <p className={styles.day}>{shortDay(e.startsAt)}, {formatTime(e.startsAt)}</p>
      <p className={styles.where}>{[e.venue?.name, e.venue?.locality].filter(Boolean).join(", ") || fallbackPlace}</p>
      <div className={styles.priceRow}>
        <Link href={href} className={styles.book} data-off={!o.open} aria-label={`${o.label}, ${e.title}`}>{o.label}</Link>
        {o.was && <span><s>{rupees(o.was)}</s> {o.badge}</span>}
      </div>
    </div>
  );
}

const eventImage = (e: ClubEvent, w: number) => {
  const src = e.coverImageUrl || e.media?.find((m) => m.type === "image")?.url;
  return src ? wholePhotoUrl(src, { w }) : null;
};

/**
 * The public face of a club, rendered for whoever opened a shared link.
 *
 * Order: what it is, what you can book, what guests say, then the details.
 * Every section leaves itself out when the club has nothing for it. No leaders,
 * members or attendees: those are for signed-in people in the app.
 */
export default function ClubShareDetail({ club, upcomingEvents, pastEvents = [], proof = null }: Props) {
  const events = upcomingEvents.filter((e) => e.status !== "cancelled");
  const [first, ...rest] = events;
  const schedule = club.recurringSchedule ?? [];
  const whatWeDo = club.whatWeDo ?? [];
  const perks = club.perks ?? [];
  const faqs = club.faqs ?? [];
  const rating = proof?.rating ?? null;
  const firstImage = first ? eventImage(first, 960) : null;

  return (
    <div className={`${brandFonts} ${styles.page} ${styles.clubPage}`}>
      <header className={styles.clubHead}>
        <CoverPhoto src={club.coverImageUrl ?? null} alt={`${club.name}${club.locality ? ` in ${club.locality}` : ""}`} />
        <div className={styles.clubText}>
          <div className={styles.clubMeta}>
            {club.logoUrl && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={club.logoUrl} alt="" className={styles.clubLogo} />
            )}
            {club.isVerified && <BadgeCheck size={20} aria-hidden="true" />}
            {[club.isVerified ? "Verified club" : "Club", club.locality].filter(Boolean).join(" · ")}
          </div>
          <h1 className={styles.h1}>{club.name}</h1>
          {rating && (
            <a href="#reviews" className={styles.rating}>
              <Star size={20} aria-hidden="true" className={styles.starOn} />
              <b>{ratingText(rating.average)}</b>
              <span>{rating.count} review{rating.count === 1 ? "" : "s"}</span>
            </a>
          )}
          {club.tagline && <p className={styles.subtitle}>{club.tagline}</p>}
          <div className={styles.clubActions}>
            {first && <a href="#upcoming" className={styles.primary}>See upcoming events</a>}
            <a href="#follow" className={styles.ghost}>Follow in the app</a>
          </div>
        </div>
      </header>

      {first && (
        <section id="upcoming" className={styles.section}>
          <h2 className={styles.h2}>Coming up</h2>
          <div className={styles.coming} data-single={!rest.length}>
            <article className={styles.next}>
              {/* eslint-disable-next-line @next/next/no-img-element -- Gumlet CDN, sized here */}
              {firstImage ? <img src={firstImage} alt="" /> : <span className={styles.shotBlank} />}
              <EventText event={first} fallbackPlace={club.locality} className={styles.nextText} />
            </article>
            {rest.length > 0 && (
              <div className={styles.rows}>
                {rest.map((e) => {
                  const src = eventImage(e, 400);
                  return (
                    <article key={e.id} className={styles.rowEvent}>
                      {/* eslint-disable-next-line @next/next/no-img-element -- Gumlet CDN, sized here */}
                      {src ? <img src={src} alt="" loading="lazy" /> : <span className={styles.shotBlank} />}
                      <EventText event={e} fallbackPlace={club.locality} className={styles.rowText} />
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        </section>
      )}

      {proof && <EventReviews proof={proof} />}

      {whatWeDo.length > 0 && (
        <section className={styles.section}>
          <h2 className={styles.h2}>What we do</h2>
          <div className={styles.doing}>
            {whatWeDo.map((item) => (
              <div key={item.title}>
                {isEmoji(item.icon) && <span aria-hidden="true">{item.icon}</span>}
                <div>
                  <h3>{item.title}</h3>
                  {item.description && <RichText text={item.description} />}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {proof && <EventMoments moments={proof.moments} title="Moments" />}
      <ClubPastEvents events={pastEvents} />

      {(club.description || perks.length > 0 || schedule.length > 0) && (
        <section className={styles.section}>
          <h2 className={styles.h2}>About the club</h2>
          {club.description && <RichText text={club.description} className={styles.prose} />}
          {perks.length > 0 && (
            <ul className={styles.ticks}>
              {perks.map((perk) => <li key={perk}><Check size={20} strokeWidth={2.6} aria-hidden="true" /><span>{perk}</span></li>)}
            </ul>
          )}
          {schedule.length > 0 && (
            <ul className={styles.ticks} aria-label="When we meet">
              {schedule.map((slot, i) => (
                <li key={`${slot.dayLabel}-${i}`}>
                  <span>
                    <b>{slot.dayLabel}{slot.startTime ? `, ${slot.startTime}${slot.endTime ? ` to ${slot.endTime}` : ""}` : ""}</b><br />
                    {[slot.venueName, slot.venueAddress].filter(Boolean).join(", ") || club.locality}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}

      {faqs.length > 0 && (
        <section className={styles.section}>
          <h2 className={styles.h2}>Before your first time</h2>
          <div>
            {faqs.map((faq, i) => (
              <details key={faq.question} className={styles.fold} open={i === 0}>
                <summary>{faq.question}<ChevronDown size={20} aria-hidden="true" /></summary>
                <RichText text={faq.answer} className={styles.answer} />
              </details>
            ))}
          </div>
        </section>
      )}

      <section id="follow" className={styles.follow}>
        <div>
          <h2 className={styles.h2}>Hear about the next one first</h2>
          <p>Follow the club in the SyncTrip app. You get new events as they open, and the club chat to meet people before you come.</p>
        </div>
        {/* Never pull someone away from a page where they can book. */}
        <GetAppCta appPath={`/share/club/${club.id}`} label="Follow in the app" className={styles.followBtn} redirectSeconds={first ? 0 : 5} />
      </section>

      <p className={styles.foot} style={{ marginTop: 0 }}><Link href="/explore/plans">Explore more local plans and meetups</Link></p>

      {first && (
        <div className={styles.bar}>
          <div>
            <small>Next: {shortDay(first.startsAt)}</small>
            <b className={styles.barTitle}>{first.title}</b>
          </div>
          <Link href={`/share/club-event/${first.id}`} className={styles.book} data-off={!offer(first).open} style={{ marginTop: 0 }}>{offer(first).label}</Link>
        </div>
      )}
    </div>
  );
}
