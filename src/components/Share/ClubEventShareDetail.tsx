import React from "react";
import Link from "next/link";
import { BadgeCheck, CalendarDays, ChevronDown, Languages, MapPin, RotateCcw, Ticket, Users } from "lucide-react";
import { Club, ClubEvent } from "@/types";
import type { EventCard } from "@/utils/club.api.utils";
import EventTimeline from "./EventTimeline";
import clubStyles from "./ClubPage.module.css";
import styles from "./ShareDetail.module.css";
import GetAppCta from "./GetAppCta";
import ClubEventBooking from "./ClubEventBooking";
import bookingStyles from "./ClubBooking.module.css";
import { formatPrice, formatTime, formatWhen, humanize, isPast, passReserve } from "./shareFormat";
import RichText from "@/components/common/RichText";

type Props = {
  event: ClubEvent;
  /** The organiser's public profile, for the organiser card. */
  club?: Club | null;
  /** The organiser's other past events, newest first. */
  moreFromClub?: EventCard[];
};

/**
 * A single club event, as seen by whoever opened the shared link.
 *
 * The API also returns an attendee sample and host phone numbers for callers
 * who are entitled to them. Neither is rendered here at all - a public URL is
 * not a place to publish who is going.
 */
export default function ClubEventShareDetail({ event, club = null, moreFromClub = [] }: Props) {
  const heroImage = event.coverImageUrl || event.media?.find((m) => m.type === "image")?.url || null;
  const venue = event.venue ?? null;
  const venueLine = [venue?.name, venue?.address || venue?.locality].filter(Boolean).join(" · ");
  const basePrice = formatPrice(event.pricing?.isFree, event.pricing?.ticketPrice, event.pricing?.currency);
  // Reservation tickets: the stored price is only the advance, so say so and
  // give the lowest full price, read from the ticket descriptions.
  // Only tickets still on sale count, so a sold-out Early bird isn't advertised.
  const onSale = (event.passes ?? []).filter((p) => p.state === "on_sale");
  const reserves = (onSale.length ? onSale : event.passes ?? []).map((p) => ({ p, r: passReserve(p) })).filter((x) => x.r);
  const cheapest = reserves.length ? reserves.reduce((a, b) => (b.r!.total < a.r!.total ? b : a)) : null;
  const price = cheapest
    ? `₹${cheapest.p.price.toLocaleString("en-IN")} to reserve · full price from ₹${cheapest.r!.total.toLocaleString("en-IN")}${cheapest.r!.per === "per person" ? " per person" : ""}`
    : basePrice;
  // Hero pill stays short: the real starting price, not the advance.
  const heroPrice = cheapest ? `From ₹${cheapest.r!.total.toLocaleString("en-IN")}` : basePrice;
  const isCancelled = event.status === "cancelled";
  const hasEnded = !isCancelled && isPast(event.endsAt || event.startsAt);
  const whenLine = formatWhen(event.startsAt, event.endsAt);
  const tags = (event.tags ?? []).slice(0, 8);
  const orgLogo = club?.logoUrl || event.club?.logoUrl || null;

  return (
    <div className={`${styles.page} ${styles.pageInset}`}>
      <header className={`${styles.hero} ${styles.heroTall} ${styles.heroCard}`}>
        {heroImage ? (
          // eslint-disable-next-line @next/next/no-img-element -- remote CDN art, already sized by Gumlet
          <img
            src={heroImage}
            alt={`${event.title}${venue?.name ? ` at ${venue.name}` : ""}`}
            className={styles.heroImage}
          />
        ) : (
          <div className={styles.heroFallback} aria-hidden="true">🎟️</div>
        )}
        <div className={styles.heroOverlay} />

        <div className={styles.heroInner}>
          <div className={styles.badgeRow}>
            {event.category && <span className={styles.badge}>{humanize(event.category)}</span>}
            <span className={styles.badge}>{heroPrice}</span>
            {isCancelled ? (
              <span className={`${styles.badge} ${styles.badgeWarn}`}>Cancelled</span>
            ) : hasEnded ? (
              <span className={styles.badge}>Past event</span>
            ) : null}
          </div>

          {event.club?.name && (
            <div className={styles.heroByline}>
              {event.club.logoUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={event.club.logoUrl} alt="" className={styles.heroLogo} aria-hidden="true" />
              ) : null}
              <span>
                Hosted by <Link href={`/share/club/${event.clubId}`} style={{ color: "#fff", fontWeight: 800 }}>{event.club.name}</Link>
              </span>
              {event.club.isVerified && <BadgeCheck size={16} aria-label="Verified club" style={{ color: "#7dd3fc" }} />}
            </div>
          )}

          <h1 className={styles.heroTitle}>{event.title}</h1>
          {event.subtitle && <p className={styles.heroSubtitle}>{event.subtitle}</p>}
        </div>
      </header>

      <div className={styles.container}>
        <main className={styles.main}>
          {isCancelled && (
            <div className={`${styles.banner} ${styles.bannerWarn}`}>
              This event was cancelled by the organiser.
              {event.cancellation?.reason ? ` Reason: ${event.cancellation.reason}` : ""}
            </div>
          )}

          <div className={styles.card}>
            <h2 className={styles.cardTitle}>Event details</h2>
            <div className={`${styles.factList} ${bookingStyles.factGrid}`}>
              {whenLine && (
                <div className={styles.fact}>
                  <span className={styles.factIcon} aria-hidden="true"><CalendarDays size={18} /></span>
                  <div>
                    <p className={styles.factLabel}>When</p>
                    <p className={styles.factValue}>{whenLine}</p>
                    {event.doorsOpenAt && (
                      <p className={styles.factNote}>Doors open {formatTime(event.doorsOpenAt)}</p>
                    )}
                  </div>
                </div>
              )}
              {venueLine && (
                <div className={styles.fact}>
                  <span className={styles.factIcon} aria-hidden="true"><MapPin size={18} /></span>
                  <div>
                    <p className={styles.factLabel}>Where</p>
                    <p className={styles.factValue}>{venueLine}</p>
                  </div>
                </div>
              )}
              <div className={styles.fact}>
                <span className={styles.factIcon} aria-hidden="true"><Ticket size={18} /></span>
                <div>
                  <p className={styles.factLabel}>Entry</p>
                  <p className={styles.factValue}>{price}</p>
                </div>
              </div>
              {typeof event.ageMin === "number" && event.ageMin > 0 && (
                <div className={styles.fact}>
                  <span className={styles.factIcon} aria-hidden="true"><Users size={18} /></span>
                  <div>
                    <p className={styles.factLabel}>Age</p>
                    <p className={styles.factValue}>{event.ageMin}+</p>
                  </div>
                </div>
              )}
              {(event.languages?.length ?? 0) > 0 && (
                <div className={styles.fact}>
                  <span className={styles.factIcon} aria-hidden="true"><Languages size={18} /></span>
                  <div>
                    <p className={styles.factLabel}>Languages</p>
                    <p className={styles.factValue}>{event.languages!.map(humanize).join(", ")}</p>
                  </div>
                </div>
              )}
            </div>
          </div>

          {event.club?.name && (
            <section className={`${styles.card} ${clubStyles.organiser}`} aria-labelledby="organiser-title">
              <h2 id="organiser-title" className={styles.cardTitle} style={{ margin: 0 }}>Organiser</h2>
              <div className={clubStyles.orgHead}>
                {orgLogo ? (
                  // eslint-disable-next-line @next/next/no-img-element -- Gumlet CDN, already sized
                  <img src={orgLogo} alt={`${event.club.name} logo`} className={clubStyles.orgLogo} />
                ) : (
                  <span className={clubStyles.orgLogo} aria-hidden>{event.club.name.charAt(0)}</span>
                )}
                <div>
                  <p className={clubStyles.orgName}>
                    {event.club.name}
                    {event.club.isVerified && <BadgeCheck size={18} className={clubStyles.orgVerified} aria-label="Verified club" />}
                  </p>
                  <p className={clubStyles.orgMeta}>
                    {[event.club.isVerified ? "Verified club" : "Club", club?.locality].filter(Boolean).join(" · ")}
                  </p>
                </div>
              </div>
              {(club?.tagline || club?.description) && (
                <p className={clubStyles.orgTagline}>
                  {club.tagline && club.tagline.length >= 60 ? club.tagline : (club.description || club.tagline || "").split(/(?<=[.!?])\s/)[0]}
                </p>
              )}
              {(club?.categories?.length ?? 0) > 0 && (
                <div className={clubStyles.orgChips}>
                  {club!.categories!.filter((c) => c !== "multi_activity").slice(0, 5).map((c) => (
                    <span key={c}>{humanize(c)}</span>
                  ))}
                </div>
              )}
              <div className={clubStyles.orgActions}>
                <Link href={`/share/club/${event.clubId}`} className={clubStyles.orgBtn}>View club</Link>
                {moreFromClub.length > 0 && (
                  <a href="#more-from-club" className={clubStyles.orgBtnGhost}>Past events</a>
                )}
              </div>
            </section>
          )}

          {event.description && (
            <section className={styles.card}>
              <h2 className={styles.cardTitle}>About this event</h2>
              <RichText text={event.description} className={styles.prose} />
            </section>
          )}

          {(event.hosts?.length ?? 0) > 0 && (
            <section className={styles.card}>
              <h2 className={styles.cardTitle}>Hosted by</h2>
              <div style={{ display: "flex", flexDirection: "column", gap: "0.9rem" }}>
                {event.hosts!.map((h, i) => (
                  <div key={`${h.name}-${i}`} className={bookingStyles.hostRow}>
                    {h.avatarUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={h.avatarUrl} alt="" className={bookingStyles.hostAvatar} />
                    ) : (
                      <span className={bookingStyles.hostAvatar}>{h.name.charAt(0).toUpperCase()}</span>
                    )}
                    <div>
                      <div className={bookingStyles.hostName}>{h.name}</div>
                      <div className={bookingStyles.hostRole}>{h.role || "Host"}</div>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          {(event.whatToExpect?.length ?? 0) > 0 && (
            <section className={styles.card}>
              <h2 className={styles.cardTitle}>What to expect</h2>
              <ul className={styles.bulletList}>
                {event.whatToExpect!.map((item) => (
                  <li key={item} className={styles.bulletItem}>
                    <span className={styles.bulletDot} aria-hidden="true" />
                    {item}
                  </li>
                ))}
              </ul>
            </section>
          )}

          {(event.whatsIncluded?.length ?? 0) > 0 && (
            <section className={styles.card}>
              <h2 className={styles.cardTitle}>What&apos;s included</h2>
              <ul className={styles.bulletList}>
                {event.whatsIncluded!.map((item) => (
                  <li key={item} className={styles.bulletItem}>
                    <span className={styles.bulletDot} aria-hidden="true" />
                    {item}
                  </li>
                ))}
              </ul>
            </section>
          )}

          {(event.rules?.length ?? 0) > 0 && (
            <section className={styles.card}>
              <h2 className={styles.cardTitle}>Good to know</h2>
              <ul className={styles.bulletList}>
                {event.rules!.map((item) => (
                  <li key={item} className={styles.bulletItem}>
                    <span className={styles.bulletDot} aria-hidden="true" />
                    {item}
                  </li>
                ))}
              </ul>
            </section>
          )}

          {(event.refundPolicyLines?.length ?? 0) > 0 && !isCancelled && (
            <details className={styles.card}>
              <summary className={bookingStyles.refundToggle} style={{ listStyle: "none" }}>
                <h2 className={styles.cardTitle} style={{ margin: 0, display: "flex", alignItems: "center", gap: "0.5rem" }}>
                  <RotateCcw size={18} aria-hidden="true" /> Cancellation &amp; refunds
                </h2>
                <ChevronDown size={18} aria-hidden="true" />
              </summary>
              <ul className={bookingStyles.refundList}>
                {event.refundPolicyLines!.map((line) => (
                  <li key={line} className={bookingStyles.refundItem}>
                    <span className={styles.bulletDot} aria-hidden="true" style={{ marginTop: "0.55rem" }} />
                    {line}
                  </li>
                ))}
                <li className={bookingStyles.refundItem} style={{ color: "#64748b" }}>
                  Cancel from your ticket in the SyncTrip app. Refunds go back to your original payment method.
                </li>
              </ul>
            </details>
          )}

          {tags.length > 0 && (
            <section className={styles.card}>
              <h2 className={styles.cardTitle}>Tags</h2>
              <div className={styles.chipRow}>
                {tags.map((tag) => (
                  <span key={tag} className={styles.chip}>{humanize(tag)}</span>
                ))}
              </div>
            </section>
          )}
        </main>

        <aside className={styles.aside}>
          {isCancelled || hasEnded ? (
            <div className={styles.ctaCard}>
              <div className={styles.ctaPrice}>
                <span className={styles.ctaPriceValue}>{price}</span>
                {!event.pricing?.isFree && <span className={styles.ctaPriceLabel}>per person</span>}
              </div>
              <h2 className={styles.ctaTitle}>
                {isCancelled ? "This event was cancelled" : hasEnded ? "This event has ended" : "Book your spot"}
              </h2>
              <p className={styles.ctaText}>
                {isCancelled || hasEnded
                  ? `Follow ${event.club?.name || "this club"} on SyncTrip to catch the next one.`
                  : "Booking, tickets and the event chat all happen inside the SyncTrip app."}
              </p>
              <GetAppCta
                appPath={`/share/club-event/${event.id}`}
                label={isCancelled || hasEnded ? "Open in the app" : "Book on SyncTrip"}
                note="Free on Android and iOS."
              />
            </div>
          ) : (
            <ClubEventBooking event={event} />
          )}

        </aside>
      </div>

      {moreFromClub.length > 0 && (
        <div id="more-from-club">
          <EventTimeline
            events={moreFromClub}
            headingId="more-from-club-title"
            title={`More from ${event.club?.name || "this club"}`}
            subtitle="Events this club has hosted before. Tap one to see how it went."
          />
        </div>
      )}

      <p className={styles.footerNote}>
        Book here or in the SyncTrip app - your ticket and the event chat live in the app.{" "}
        <Link href="/explore/plans">Explore more local plans and meetups</Link>.
      </p>
      <div className={bookingStyles.pageSpacer} aria-hidden="true" />
    </div>
  );
}
