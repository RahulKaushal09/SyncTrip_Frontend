"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { ClubEvent } from "@/types";
import { APP_LINKS } from "@/constants/config";
import { appOpenUrl } from "@/utils/appDeepLink";
import { getGiftPasses } from "@/utils/clubCheckout.api";
import { captureWebAttribution } from "@/utils/webAttribution";
import { trackViewContent } from "@/utils/adTracking";
import { useClubPixel } from "@/hooks/useClubPixel";
import { useNow } from "@/hooks/useNow";
import ClubTicketCard from "./ClubTicketCard";
import { deadlineLabel, hasReservePasses, isLowStock, leadPass, passReserve } from "./shareFormat";
import styles from "./ClubBooking.module.css";

/**
 * Booking on the event page: the ticket card (desktop sidebar / inline on
 * phones), a fixed "Book" bar on phones, and the checkout sheet.
 *
 * Replaces the old "Get the app" card for bookable events. That card also
 * auto-redirected phones to the app after 5 seconds - fatal for someone who
 * just tapped an ad to BUY here, so there is no redirect any more; opening
 * the app is a plain link.
 */
export default function ClubEventBooking({ event }: { event: ClubEvent }) {
  const router = useRouter();
  const [appHref, setAppHref] = useState<string>(APP_LINKS.PLAY_STORE);
  // Booking is its own page now (tickets, questions, details, payment).
  const bookHref = `/share/club-event/${event.id}/book`;
  const openBooking = () => router.push(bookHref);
  const passes = event.passes ?? null;
  // Pass events: the cheapest pass on sale ("from ₹500").
  const onSalePrices = (passes ?? []).filter((p) => p.state === "on_sale").map((p) => p.price);
  const fromPrice = passes?.length
    ? Math.min(...(onSalePrices.length ? onSalePrices : passes.map((p) => p.price)))
    : null;

  const isCancelled = event.status === "cancelled";
  const startMs = new Date(event.startsAt).getTime();
  const [started, setStarted] = useState(false);
  // Off unless the server lists this event for gifting.
  const [giftable, setGiftable] = useState(false);
  useEffect(() => { getGiftPasses(event.id).then((ids) => setGiftable(ids.length > 0)); }, [event.id]);
  const soldOut = event.status === "sold_out" || ((event.capacity ?? 0) > 0 && (event.seatsLeft ?? 0) <= 0);
  const bookable = !isCancelled && !started && !soldOut && (event.status === "published");
  const closedLabel = isCancelled ? "Event cancelled" : started ? "Booking closed" : event.status !== "published" && !soldOut ? "Not open for booking" : null;

  const price = fromPrice ?? event.tierInfo?.current?.price ?? event.pricing?.ticketPrice ?? 0;
  // The club's own Meta Pixel, if it connected one (also covers the checkout sheet on this page).
  useClubPixel({ id: event.id, title: event.title, price });

  useEffect(() => {
    captureWebAttribution();
    setAppHref(appOpenUrl(`/share/club-event/${event.id}`));
    setStarted(Date.now() >= startMs);
    trackViewContent({ eventId: event.id, title: event.title, price });
  }, [event.id, event.title, price, startMs]);

  // One short line under the price on the phone bar - the most urgent thing
  // that's true: few left at this price, sales ending soon, few seats left.
  const now = useNow();
  const lead = leadPass(passes, event);
  const tier = event.tierInfo?.current;
  const seatsLeft = (event.capacity ?? 0) > 0 ? event.seatsLeft ?? null : null;
  const leadEnds = lead?.pass.salesEndAt && now != null ? deadlineLabel(lead.pass.salesEndAt, now) : null;
  const mobileNote = event.pricing?.isFree && !passes?.length
    ? (isLowStock(seatsLeft) ? `Only ${seatsLeft} left` : null)
    : lead && isLowStock(lead.left) ? `Only ${lead.left} left${lead.pass.price > 0 ? ` at ₹${Math.round(passReserve(lead.pass)?.total ?? lead.pass.price).toLocaleString("en-IN")}` : ""}`
    : leadEnds ? `Ends ${leadEnds}`
    : tier && isLowStock(tier.seatsLeft) ? `Only ${tier.seatsLeft} left at this price`
    : isLowStock(seatsLeft) ? `Only ${seatsLeft} spot${seatsLeft === 1 ? "" : "s"} left`
    : tier?.label ?? null;

  return (
    <>
      <ClubTicketCard
        event={event}
        bookable={bookable}
        soldOut={soldOut}
        closedLabel={closedLabel}
        appHref={appHref}
        onBook={openBooking}
      />

      {bookable && giftable && (
        <Link href={`/gift/event/${event.id}`} style={{ display: "block", textAlign: "center", padding: "0.9rem", fontWeight: 700, color: "var(--primary-hover, #007eb2)" }}>
          Buying for someone else? Gift a ticket
        </Link>
      )}

      {bookable && (
        <div className={styles.mobileBar}>
          <div className={styles.mobilePrice}>
            <span className={styles.mobilePriceValue}>
              {passes?.length
                ? (price === 0 && event.pricing?.isFree ? "Free" : `${hasReservePasses(passes) ? "Reserve from" : "from"} ₹${Math.round(price).toLocaleString("en-IN")}`)
                : event.pricing?.isFree ? "Free" : `₹${Math.round(price).toLocaleString("en-IN")}`}
            </span>
            {mobileNote && <span className={styles.mobilePriceNote}>{mobileNote}</span>}
          </div>
          <button type="button" className={styles.primaryBtn} onClick={openBooking}>
            {passes?.length ? "Choose tickets" : event.pricing?.isFree ? "Reserve spot" : "Book now"}
          </button>
        </div>
      )}

    </>
  );
}
