"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Flame, Gift, RotateCcw, ShieldCheck, Smartphone } from "lucide-react";
import type { ClubEvent, EventPass } from "@/types";
import { APP_LINKS } from "@/constants/config";
import { appOpenUrl } from "@/utils/appDeepLink";
import { getGiftPasses, getLiveTickets } from "@/utils/clubCheckout.api";
import { captureWebAttribution } from "@/utils/webAttribution";
import { trackViewContent } from "@/utils/adTracking";
import { useClubPixel } from "@/hooks/useClubPixel";
import { useNow } from "@/hooks/useNow";
import { deadlineLabel, isLowStock, leadPass, leftLabel, passReserve, passesLeft, saleTimeLeft } from "./shareFormat";
import styles from "./EventPage.module.css";

const rupees = (n: number) => (n > 0 ? `₹${Math.round(n).toLocaleString("en-IN")}` : "Free");
const forPeople = (n: number) => (n === 1 ? "For one person" : `For ${n} people`);
const till = (iso: string) =>
  `Till ${new Date(iso).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit", timeZone: "Asia/Kolkata" })}`;

/**
 * Booking on the event page: pick a ticket beside the cover (inline on
 * phones), plus a fixed bar on phones. Booking itself is its own page, which
 * opens with the picked ticket already added.
 *
 * Every ticket says how many are left, read live when the page opens because
 * the page itself is cached. Never how many are going, or "N of M".
 */
export default function ClubEventBooking({ event: cached }: { event: ClubEvent }) {
  const [live, setLive] = useState<Awaited<ReturnType<typeof getLiveTickets>>>(null);
  const event: ClubEvent = live
    ? { ...cached, seatsLeft: live.seatsLeft, status: live.status, passes: live.passes, pricing: { ...cached.pricing, sale: live.pricing?.sale } }
    : cached;
  useEffect(() => {
    const read = () => getLiveTickets(cached.id).then((t) => t && setLive(t));
    read();
    const onShow = () => { if (document.visibilityState === "visible") read(); };
    document.addEventListener("visibilitychange", onShow);
    return () => document.removeEventListener("visibilitychange", onShow);
  }, [cached.id]);

  const router = useRouter();
  const now = useNow();
  const [appHref, setAppHref] = useState<string>(APP_LINKS.PLAY_STORE);
  const [started, setStarted] = useState(false);
  // Off unless the server lists this event for gifting.
  const [giftable, setGiftable] = useState(false);
  const [picked, setPicked] = useState<string | null>(null);

  const passes = event.passes?.length ? event.passes : null;
  const canBuy = (p: EventPass) => p.state === "on_sale" && passesLeft(p, event) !== 0;
  const lead = leadPass(passes, event);
  const cheapest = lead?.pass ?? null;
  const chosen = passes?.find((p) => p.id === picked && canBuy(p)) ?? cheapest;

  const isCancelled = event.status === "cancelled";
  const startMs = new Date(event.startsAt).getTime();
  const soldOut = event.status === "sold_out" || ((event.capacity ?? 0) > 0 && (event.seatsLeft ?? 0) <= 0);
  const bookable = !isCancelled && !started && !soldOut && event.status === "published";
  const closedLabel = isCancelled ? "Event cancelled" : soldOut ? "Sold out" : started ? "Booking closed" : "Not open for booking";

  const tier = passes ? null : event.tierInfo;
  const isFree = !passes && !!event.pricing?.isFree;
  // The same "from" price as before, whatever is picked, so ad reports stay comparable.
  const onSale = (passes ?? []).filter((p) => p.state === "on_sale").map((p) => p.price);
  const fromPrice = passes ? Math.min(...(onSale.length ? onSale : passes.map((p) => p.price))) : null;
  const price = fromPrice ?? tier?.current?.price ?? event.pricing?.ticketPrice ?? 0;
  const payNow = chosen ? chosen.price : isFree ? 0 : price;
  const reserve = chosen ? passReserve(chosen) : null;

  useClubPixel({ id: event.id, title: event.title, price });
  useEffect(() => { getGiftPasses(event.id).then((ids) => setGiftable(ids.length > 0)); }, [event.id]);
  useEffect(() => {
    captureWebAttribution();
    setAppHref(appOpenUrl(`/share/club-event/${event.id}`));
    setStarted(Date.now() >= startMs);
    trackViewContent({ eventId: event.id, title: event.title, price });
  }, [event.id, event.title, price, startMs]);

  const book = (passId?: string | null) =>
    router.push(`/share/club-event/${event.id}/book${passId ? `?ticket=${encodeURIComponent(passId)}` : ""}`);

  const sale = event.pricing?.sale;
  const saleLeft = bookable && sale?.endsAt && now != null ? saleTimeLeft(sale.endsAt, now) : null;
  const refund = event.refundPolicyLines?.[0]?.replace(/\.$/, "");

  // Seats left in the whole event, and how pressing that is.
  const seats = bookable && (event.capacity ?? 0) > 0 ? event.seatsLeft ?? 0 : 0;
  const seatsLow = seats > 0 && (isLowStock(seats) || seats <= (event.capacity ?? 0) / 2);
  const chosenLeft = chosen ? passesLeft(chosen, event) : seats || null;
  // "Then ₹449" is only true of an early ticket: the dearer ones aren't steps otherwise.
  const thenPrice = lead?.next && /early/i.test(lead.pass.name) && !passReserve(lead.pass) ? lead.next.price : null;

  const left = (n: number | null | undefined, then?: number | null) => n != null && n > 0 && (
    <span className={styles.left} data-low={isLowStock(n)}>{leftLabel(n)}{then && isLowStock(n) ? `, then ${rupees(then)}` : ""}</span>
  );

  const passNote = (p: EventPass) => {
    if (!canBuy(p)) return p.state === "ended" ? "Sales ended" : "Sold out";
    const r = passReserve(p);
    const soon = p.salesEndAt && now != null ? deadlineLabel(p.salesEndAt, now) : null;
    return [
      r ? `${rupees(p.price)} now to reserve` : p.admits > 1 || !p.salesEndAt ? forPeople(p.admits) : null,
      soon ? `Ends ${soon}` : p.salesEndAt ? till(p.salesEndAt) : null,
    ].filter(Boolean).join(" · ");
  };

  return (
    <aside id="tickets" className={styles.booking} aria-label="Tickets">
      <h2 className={styles.h2}>{passes && passes.length > 1 ? "Pick your ticket" : "Your ticket"}</h2>
      {seats > 0 && (
        <p className={styles.seats} data-low={seatsLow}>
          <Flame size={18} aria-hidden="true" />{seats === 1 ? "Last spot for this event" : `${seats} spots left for this event`}
        </p>
      )}
      {saleLeft && <p className={styles.sale}>{sale!.badge ? `${sale!.badge}, ends` : "Offer ends"} in {saleLeft}</p>}

      <div className={styles.tickets}>
        {passes ? passes.map((p) => {
          const ok = bookable && canBuy(p);
          const on = ok && chosen?.id === p.id;
          return (
            <button key={p.id} type="button" className={styles.ticket} data-on={on} aria-pressed={on} disabled={!ok} onClick={() => setPicked(p.id)}>
              <span className={styles.dot} aria-hidden="true" />
              <span className={styles.ticketText}><b>{p.name}</b><small>{passNote(p)}</small>{ok && left(passesLeft(p, event), p.id === cheapest?.id ? thenPrice : null)}</span>
              <span className={styles.ticketPrice}>
                {canBuy(p) && p.wasPrice ? <s>{rupees(p.wasPrice)}</s> : null}
                {rupees(passReserve(p)?.total ?? p.price)}
              </span>
            </button>
          );
        }) : tier && tier.tiers.length > 1 ? tier.tiers.map((t) => (
          // Price steps, not choices: everyone pays the current one.
          <div key={t.id} className={styles.ticket} data-on={t.state === "current"} data-off={t.state === "ended"}>
            <span className={styles.ticketText}>
              <b>{t.label}</b>
              <small>{t.state === "ended" ? "Ended" : t.state === "current" ? (t.endsAt ? till(t.endsAt) : "Price now") : "Price after that"}</small>
              {bookable && t.state === "current" && left(t.seatsLeft)}
            </span>
            <span className={styles.ticketPrice}>{rupees(t.price)}</span>
          </div>
        )) : (
          <div className={styles.ticket} data-on="true">
            <span className={styles.ticketText}><b>{isFree ? "Free entry" : "Entry"}</b><small>For one person</small></span>
            <span className={styles.ticketPrice}>{isFree ? "Free" : rupees(price)}</span>
          </div>
        )}
      </div>

      {reserve && bookable && (
        <p className={styles.note}>Pay {rupees(chosen!.price)} now to hold your spot and the rest later. The full price is {rupees(reserve.total)}{reserve.per ? ` ${reserve.per}` : ""}.</p>
      )}

      <button type="button" className={styles.primary} disabled={!bookable} onClick={() => book(chosen?.id)}>
        {!bookable ? closedLabel : payNow <= 0 ? "Book for free" : reserve ? `Reserve for ${rupees(payNow)}` : `Book for ${rupees(payNow)}`}
      </button>

      <ul className={styles.small}>
        {refund && bookable && payNow > 0 && <li><RotateCcw size={18} aria-hidden="true" />{refund}</li>}
        {bookable && payNow > 0 && <li><ShieldCheck size={18} aria-hidden="true" />Secure payment by Razorpay. UPI, cards and netbanking.</li>}
        <li><Smartphone size={18} aria-hidden="true" /><span>Your ticket and the group chat are in the SyncTrip app. <a href={appHref} rel="noopener">Open in the app</a></span></li>
        {bookable && giftable && <li><Gift size={18} aria-hidden="true" /><span>Buying for someone else? <Link href={`/gift/event/${event.id}`}>Gift a ticket</Link></span></li>}
      </ul>

      <div className={styles.bar}>
        <div>
          <b>{payNow <= 0 ? "Free" : rupees(payNow)}</b>
          <small>{reserve ? "To reserve" : chosen && chosen.admits > 1 ? forPeople(chosen.admits) : "Per person"}</small>
          {bookable && isLowStock(chosenLeft) && <small className={styles.barLow}>{leftLabel(chosenLeft)}</small>}
        </div>
        {/* Nothing tapped yet: the booking page asks. Tapped: it opens with that ticket. */}
        <button type="button" className={styles.primary} disabled={!bookable} onClick={() => book(picked ? chosen?.id : null)}>
          {!bookable ? closedLabel : passes && passes.length > 1 && !picked ? "Choose tickets" : "Book now"}
        </button>
      </div>
    </aside>
  );
}
