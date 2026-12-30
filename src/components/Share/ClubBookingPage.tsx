"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { ArrowLeft, CalendarDays, MapPin, ShieldCheck } from "lucide-react";
import type { ClubEvent, EventQuestion } from "@/types";
import { APP_LINKS } from "@/constants/config";
import { brandFonts } from "@/fonts/brand";
import { appOpenUrl, detectPlatform } from "@/utils/appDeepLink";
import {
  CheckoutError, CheckoutOrder, CheckoutQuote, PassQuote, book, getPassQuote, getQuote, sendOtp, verifyPayment,
} from "@/utils/clubCheckout.api";
import { checkoutTimeout, loadRazorpay } from "@/utils/razorpayCheckout";
import { captureWebAttribution, getWebAttribution } from "@/utils/webAttribution";
import { trackInitiateCheckout, trackPurchase } from "@/utils/adTracking";
import { useClubPixel } from "@/hooks/useClubPixel";
import type { RazorpayCheckoutResponse } from "@/app/checkout/checkout.types";
import { useNow } from "@/hooks/useNow";
import CoverPhoto from "./CoverPhoto";
import { formatDayAndTime, isLowStock, leftLabel, passReserve, passesLeft, refundNow, saleTimeLeft } from "./shareFormat";
import { answered, Bad, canBuy, Choices, Field, PassRow, people, QuestionField, rupees, Stepper } from "./BookingParts";
import b from "./BookingPage.module.css";

/**
 * /share/club-event/:id/book - booking on the website as a full page.
 *
 *   tickets, about you, who is coming, questions → code → Razorpay → "You're in"
 *
 * The ticket beside the form fills in as people choose, and stays to the end.
 * The code comes last so nobody is asked for one before they've chosen.
 * Prices come from the server (quote-passes / quote), never totalled here.
 */

const SUPPORT_EMAIL = "synctripofficial@gmail.com";

type Gender = "male" | "female" | "other";
type Phase = "form" | "otp" | "paying" | "done" | "blocked";

export default function ClubBookingPage({ event, initialPassId = null }: { event: ClubEvent; initialPassId?: string | null }) {
  const passes = event.passes ?? null;
  const usesPasses = !!passes?.length;
  const buyable = (passes ?? []).filter((p) => canBuy(p, event));
  const gone = (passes ?? []).filter((p) => !canBuy(p, event));
  const eventPath = `/share/club-event/${event.id}`;
  const hero = event.coverImageUrl || event.media?.find((m) => m.type === "image")?.url || null;
  const maxPeople = Math.max(0, Math.min(event.pricing?.maxSeatsPerBooking ?? 4, event.seatsLeft ?? 0));
  const classicFree = !usesPasses && !!event.pricing?.isFree;
  const now = useNow();
  const saleLeft = now != null && event.pricing?.sale?.endsAt ? saleTimeLeft(event.pricing.sale.endsAt, now) : null;

  // ── Selection ───────────────────────────────────────────────────────────
  const [cart, setCart] = useState<Record<string, number>>(() => {
    const onSale = (passes ?? []).filter((p) => p.state === "on_sale");
    const picked = onSale.find((p) => p.id === initialPassId && passesLeft(p, event) !== 0);
    if (picked) return { [picked.id]: 1 };
    return onSale.length === 1 && passesLeft(onSale[0], event) !== 0 ? { [onSale[0].id]: 1 } : {};
  });
  const [seats, setSeats] = useState(1);
  const [answers, setAnswers] = useState<Record<string, unknown>>({});
  /** Everyone except the buyer, whose own name is asked once. */
  const [others, setOthers] = useState<string[]>([]);

  // ── You ─────────────────────────────────────────────────────────────────
  const [name, setName] = useState("");
  const [gender, setGender] = useState<Gender | null>(null);
  const [phone, setPhone] = useState("");
  const [otp, setOtp] = useState("");
  const [resendIn, setResendIn] = useState(0);

  // ── Price ───────────────────────────────────────────────────────────────
  const [passQuote, setPassQuote] = useState<PassQuote | null>(null);
  const [seatQuote, setSeatQuote] = useState<CheckoutQuote | null>(null);
  const [quoteLoading, setQuoteLoading] = useState(false);
  const [quoteError, setQuoteError] = useState<string | null>(null);

  const [phase, setPhase] = useState<Phase>("form");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showErrors, setShowErrors] = useState(false);
  const [blocked, setBlocked] = useState<CheckoutError | null>(null);
  const session = useRef<{ token: string; order: CheckoutOrder } | null>(null);
  const [paid, setPaid] = useState<{ seats: number; amount: number; free: boolean; summary?: string } | null>(null);
  const [pendingConfirm, setPendingConfirm] = useState(false);

  useEffect(() => { captureWebAttribution(); }, []);
  // The club's own Meta Pixel, if it connected one.
  useClubPixel({ id: event.id, title: event.title, price: event.pricing?.ticketPrice ?? 0 });
  useEffect(() => {
    if (resendIn <= 0) return;
    const t = setTimeout(() => setResendIn((v) => v - 1), 1000);
    return () => clearTimeout(t);
  }, [resendIn]);

  const items = useMemo(
    () => Object.entries(cart).filter(([, q]) => q > 0).map(([passId, quantity]) => ({ passId, quantity })),
    [cart],
  );
  const cartPeople = useMemo(
    () => items.reduce((n, it) => n + it.quantity * (passes?.find((p) => p.id === it.passId)?.admits ?? 1), 0),
    [items, passes],
  );

  // ── Live price ──────────────────────────────────────────────────────────
  useEffect(() => {
    let alive = true;
    setQuoteError(null);
    if (usesPasses) {
      setPassQuote(null);
      if (!items.length) return;
      setQuoteLoading(true);
      const t = setTimeout(() => {
        getPassQuote(event.id, items)
          .then((q) => alive && setPassQuote(q))
          .catch((e) => alive && setQuoteError(e instanceof CheckoutError ? e.message : "Couldn't load the price"))
          .finally(() => alive && setQuoteLoading(false));
      }, 250);
      return () => { alive = false; clearTimeout(t); };
    }
    if (classicFree) return;
    setQuoteLoading(true);
    getQuote(event.id, seats)
      .then((q) => alive && setSeatQuote(q))
      .catch(() => alive && setSeatQuote(null))
      .finally(() => alive && setQuoteLoading(false));
    return () => { alive = false; };
  }, [event.id, usesPasses, items, seats, classicFree]);

  const questions: EventQuestion[] = useMemo(() => {
    // One-price events ask the club's questions too.
    if (!usesPasses) return event.questions ?? [];
    if (passQuote) return passQuote.questions;
    const ids = items.map((i) => i.passId);
    return (event.questions ?? []).filter((q) => !q.passIds.length || q.passIds.some((id) => ids.includes(id)));
  }, [usesPasses, passQuote, event.questions, items]);

  const askNames = !!event.collectAttendeeNames;
  const nameCount = usesPasses ? (passQuote?.seats ?? cartPeople) : seats;
  const otherCount = askNames ? Math.max(0, nameCount - 1) : 0;
  const otherNames = Array.from({ length: otherCount }, (_, i) => others[i] ?? "");

  const total = usesPasses ? passQuote?.amountPayable ?? 0 : classicFree ? 0 : seatQuote?.amountPayable ?? 0;
  const phoneDigits = phone.replace(/\D/g, "").slice(-10);
  const detailsValid = name.trim().length >= 2 && !!gender && /^[6-9]\d{9}$/.test(phoneDigits);
  const missingQuestions = questions.filter((q) => q.required && !answered(q, answers[q.id]));
  const namesMissing = otherNames.some((n) => !n.trim());
  const cartReady = usesPasses ? items.length > 0 && !!passQuote : classicFree || (!!seatQuote && !quoteLoading);
  // Reservation tickets: what is left to pay after the advance (from each
  // pass description's "Total price"), so the summary never reads as the full cost.
  const balanceLater = usesPasses
    ? items.reduce((sum, it) => {
        const p = passes?.find((x) => x.id === it.passId);
        const r = p ? passReserve(p) : null;
        return r && p ? sum + (r.total - p.price) * it.quantity : sum;
      }, 0)
    : 0;

  const fail = (e: unknown) => {
    const err = e instanceof CheckoutError ? e : new CheckoutError("NETWORK", "Something went wrong. Please try again.");
    if (["ACCOUNT_BANNED", "ACCOUNT_DEACTIVATED", "ALREADY_BOOKED"].includes(err.code)) {
      setBlocked(err);
      setPhase("blocked");
      return;
    }
    setError(err.message);
  };

  /** Each step starts at the top, with its heading read out. */
  const heading = useRef<HTMLHeadingElement>(null);
  const firstRender = useRef(true);
  useEffect(() => {
    if (firstRender.current) { firstRender.current = false; return; }
    if (phase === "paying") return;
    window.scrollTo({ top: 0 });
    if (phase !== "otp") heading.current?.focus({ preventScroll: true });
  }, [phase]);

  const requestOtp = async () => {
    if (busy) return;
    setShowErrors(true);
    const nothingPicked = usesPasses && !items.length;
    if (nothingPicked || missingQuestions.length || namesMissing || !detailsValid) {
      setError(null);
      // The first box that needs something, once its error has been drawn.
      setTimeout(() => {
        const el = nothingPicked ? document.getElementById("bk-tickets") : document.querySelector<HTMLElement>('#bk-form [aria-invalid="true"], #bk-form button[data-bad="true"]');
        el?.focus({ preventScroll: true });
        el?.scrollIntoView({ block: "center", behavior: "smooth" });
      }, 60);
      return;
    }
    if (!cartReady) { setError(quoteLoading ? "One moment, the price is still loading." : quoteError ?? "The price didn't load. Refresh the page and try again."); return; }
    setBusy(true);
    setError(null);
    try {
      await sendOtp(phoneDigits);
      trackInitiateCheckout({ eventId: event.id, value: total, seats: usesPasses ? cartPeople : seats });
      setOtp("");
      setResendIn(30);
      setPhase("otp");
    } catch (e) {
      fail(e);
    } finally {
      setBusy(false);
    }
  };

  const openRazorpay = useCallback(async () => {
    const sess = session.current;
    if (!sess) return;
    const ready = await loadRazorpay();
    setPhase("paying");
    if (!ready || !window.Razorpay) {
      setError("Payment couldn't load. Check your connection and tap Pay again.");
      return;
    }
    const rzp = new window.Razorpay({
      key: sess.order.razorpayKeyId || process.env.NEXT_PUBLIC_RAZORPAY_KEY || "",
      order_id: sess.order.orderId,
      timeout: checkoutTimeout((sess.order as { holdExpiresAt?: string | null }).holdExpiresAt),
      amount: Math.round(sess.order.amount * 100),
      currency: sess.order.currency || "INR",
      name: event.club?.name || "SyncTrip",
      description: usesPasses && passQuote ? `${event.title} · ${passQuote.summary}` : `${event.title} · ${sess.order.seats} seat${sess.order.seats === 1 ? "" : "s"}`,
      prefill: sess.order.prefill,
      theme: { color: "#3ABEF5" },
      handler: async (resp: RazorpayCheckoutResponse) => {
        setBusy(true);
        setError(null);
        let refunded = false;
        try {
          const result = await verifyPayment(event.id, sess.token, resp);
          refunded = result?.status === "refunded";
        } catch {
          setPendingConfirm(true);
        } finally {
          setBusy(false);
          if (refunded) {
            // A refunded order can't be paid again: start over from the form.
            session.current = null;
            setPhase("form");
            setError("Your hold ran out before the payment came through, so we refunded the full amount. It takes 5 to 7 working days. You can book again here.");
          } else {
            trackPurchase({
              bookingId: sess.order.bookingId, eventId: event.id, value: sess.order.amount, seats: sess.order.seats,
              phone: `+91${phoneDigits}`,
            });
            setPaid({ seats: sess.order.seats, amount: sess.order.amount, free: false, summary: passQuote?.summary });
            setPhase("done");
          }
        }
      },
      modal: { ondismiss: () => setError("The payment didn't go through yet. Your tickets are held for a few minutes, so tap Pay to try again.") },
    });
    rzp.on("payment.failed", () => setError("The payment failed. Try again, or use another way to pay."));
    rzp.open();
  }, [event.id, event.title, event.club?.name, phoneDigits, usesPasses, passQuote]);

  const confirmOtp = async () => {
    if (otp.length < 4 || busy) return;
    setBusy(true);
    setError(null);
    try {
      const res = await book(event.id, {
        phone: phoneDigits, otp, name: name.trim(), gender: gender as string, attribution: getWebAttribution(),
        answers: questions.filter((q) => answered(q, answers[q.id])).map((q) => ({ questionId: q.id, value: answers[q.id] as string })),
        ...(askNames ? { attendeeNames: [name.trim(), ...otherNames.map((n) => n.trim())].slice(0, nameCount) } : {}),
        ...(usesPasses ? { items } : { seats }),
      });
      if (res.free) {
        trackPurchase({ bookingId: "", eventId: event.id, value: 0, seats: res.seats, free: true });
        setPaid({ seats: res.seats, amount: 0, free: true, summary: passQuote?.summary });
        setPhase("done");
        return;
      }
      session.current = { token: res.token, order: res.checkout };
      await openRazorpay();
    } catch (e) {
      fail(e);
    } finally {
      setBusy(false);
    }
  };

  // ── What the ticket shows ───────────────────────────────────────────────
  // While a new price loads, the last one stays (faded) so the ticket doesn't jump.
  const lastQuote = useRef<PassQuote | null>(null);
  if (passQuote) lastQuote.current = passQuote;
  const shownPass = usesPasses && items.length ? passQuote ?? lastQuote.current : null;
  const stale = usesPasses ? !!shownPass && !passQuote : quoteLoading;
  const order = session.current?.order ?? null;
  const lines: { key: string; text: string; amount: number }[] = shownPass
    ? shownPass.lines.map((l) => ({ key: l.passId, text: `${l.quantity} × ${l.name}`, amount: l.lineTotal }))
    : usesPasses ? []
      : classicFree ? [{ key: "free", text: `${seats} × Free entry`, amount: 0 }]
        : seatQuote ? (seatQuote.tierLines?.length ? seatQuote.tierLines : [{ label: undefined, price: seatQuote.ticketPrice, seats: seatQuote.seats }])
          .map((l, i) => ({ key: String(i), text: `${l.seats} × ${l.label || "Ticket"}`, amount: l.price * l.seats })) : [];
  const fee = (usesPasses ? shownPass?.platformFee : seatQuote?.platformFee) ?? 0;
  const free = usesPasses ? shownPass?.isFree === true : classicFree;
  const quoted = usesPasses ? shownPass?.amountPayable ?? 0 : seatQuote?.amountPayable ?? 0;
  // The order is what is really charged: a Plus member's price is known only after the code.
  const charged = paid ? paid.amount : order?.amount ?? quoted;
  const saved = !free && (paid || order) ? Math.round(quoted - charged) : 0;
  const memberPercent = passQuote?.memberDiscountPercent ?? seatQuote?.memberDiscountPercent;
  const guests = [name, ...otherNames].map((n) => n.trim()).filter(Boolean);
  const count = usesPasses ? cartPeople : seats;
  const when = formatDayAndTime(event.startsAt, event.endsAt);
  const whenLine = when ? `${when.day}, ${when.time.replace(/^Starts/, "starts")}` : "";
  const place = [event.venue?.name, event.venue?.locality].filter(Boolean).join(", ");
  const nicePhone = `+91 ${phoneDigits.slice(0, 5)} ${phoneDigits.slice(5)}`;
  const soldOut = usesPasses ? !buyable.length : maxPeople <= 0;
  const closed = event.status === "cancelled" ? "This event was cancelled." : now != null && isPastAt(event.endsAt || event.startsAt, now) ? "This event is over." : soldOut ? "This event is sold out." : null;
  const nameBad = showErrors && name.trim().length < 2;
  const phoneBad = showErrors && !/^[6-9]\d{9}$/.test(phoneDigits);
  const incomplete = showErrors && ((usesPasses && !items.length) || missingQuestions.length > 0 || namesMissing || !detailsValid);

  const ticket = (
    <section className={b.ticket} aria-label="Your ticket">
      <CoverPhoto src={hero} alt="" />
      <div className={b.ticketTop}>
        <h2>{event.title}</h2>
        {when && <p><CalendarDays size={20} aria-hidden="true" /><span>{whenLine}</span></p>}
        {place && <p><MapPin size={20} aria-hidden="true" /><span>{place}</span></p>}
        {!closed && <div className={b.guests} data-empty={!guests.length}><small>Ticket for</small><b>{guests.length ? guests.join(", ") : "Your name goes here"}</b></div>}
      </div>
      {!closed && <div className={b.tear} aria-hidden="true" />}
      <div className={b.ticketLow} hidden={!!closed}>
        <div className={b.lines} data-stale={stale} aria-busy={stale}>
          {lines.map((l) => <p key={l.key}><span>{l.text}</span><b>{l.amount ? rupees(l.amount) : "Free"}</b></p>)}
          {!free && lines.length > 0 && fee > 0 && <p><span>Booking fee</span><b>{rupees(fee)}</b></p>}
          {saved > 0 && <p><span>Discount</span><b>-{rupees(saved)}</b></p>}
          {!lines.length && !closed && <p className={b.muted}>{quoteError ?? (quoteLoading ? "Getting the price..." : usesPasses ? "Add a ticket to see the price." : "The price didn't load. Refresh the page.")}</p>}
          {lines.length > 0 && <p className={b.total}><span>{phase === "done" && !free ? "Paid" : balanceLater > 0 ? "Pay now" : "Total"}</span><strong>{free ? "Free" : rupees(charged)}</strong></p>}
        </div>
        {balanceLater > 0 && lines.length > 0 && <p className={b.lateRow}><span>Left to pay later</span><b>{rupees(balanceLater)}</b></p>}
        {phase === "form" && !closed && (
          <button type="submit" form="bk-form" className={`${b.primary} ${b.wide}`} disabled={busy}>{busy ? <Spinner /> : free ? "Continue" : "Continue to payment"}</button>
        )}
        {phase === "form" && incomplete && <Bad>Something is missing in the form.</Bad>}
        {phase === "form" && error && <Bad>{error}</Bad>}
        {!order && !free && lines.length > 0 && memberPercent ? <p className={b.hint}>SyncTrip Plus members get {memberPercent}% off after the code step.</p> : null}
        {phase !== "done" && !free && !closed && now != null && <p className={b.hint}>{refundNow(event, now)}{balanceLater > 0 ? " See the ticket details for when the rest is due." : ""}</p>}
      </div>
    </section>
  );

  let main: React.ReactNode;
  if (phase === "done" && paid) {
    main = (
      <div className={b.step}>
        <div className={b.intro}>
          <h1 ref={heading} tabIndex={-1} className={b.big}>You&apos;re in, {name.trim().split(/\s+/)[0]}!</h1>
          <p className={b.lead}>{when ? `See you on ${when.day}${/^Starts/.test(when.time) ? "" : ` at ${when.time.split(" to ")[0]}`}${event.venue?.name ? `, at ${event.venue.name}` : ""}.` : "See you there."}</p>
        </div>
        {pendingConfirm && <p className={b.note}>We got your payment and are confirming it with the bank. Your ticket shows in the app in a few minutes.</p>}
        <div className={b.phoneTicket}>{ticket}</div>
        <ol className={b.next}>
          <li><b>Get the SyncTrip app</b><span>Your ticket lives there. Show it at the door.</span></li>
          <li><b>Log in with {nicePhone}</b><span>That is the number you booked with.</span></li>
          <li><b>Open Chats and say hi</b><span>The event group is waiting, with your ticket inside.</span></li>
        </ol>
        <div className={b.stores}>
          <a className={b.primary} href={APP_LINKS.APP_STORE} target="_blank" rel="noopener">App Store</a>
          <a className={b.primary} href={APP_LINKS.PLAY_STORE} target="_blank" rel="noopener">Google Play</a>
        </div>
        <div className={b.extras}>
          <a className={b.ghost} href={appOpenUrl(eventPath)}>I have the app</a>
          <button type="button" className={b.ghost} onClick={() => addToCalendar(event, eventPath)}>Add to calendar</button>
          {directions(event) && <a className={b.ghost} href={directions(event)!} target="_blank" rel="noopener noreferrer">Directions</a>}
        </div>
      </div>
    );
  } else if (phase === "blocked" && blocked) {
    const banned = blocked.code === "ACCOUNT_BANNED";
    const support = blocked.supportEmail || SUPPORT_EMAIL;
    main = (
      <div className={b.step}>
        <h1 ref={heading} tabIndex={-1} className={b.h1}>{blocked.code === "ALREADY_BOOKED" ? "You already have a ticket" : "You can't book with this number"}</h1>
        <p className={b.lead}>{blocked.message}</p>
        <div className={b.extras}>
          {banned
            ? <a className={b.primary} href={`mailto:${support}?subject=${encodeURIComponent(`Booking help: ${event.title}`)}`}>Email {support}</a>
            : <a className={b.primary} href={appOpenUrl(eventPath)}>Open this event in SyncTrip</a>}
          <button type="button" className={b.ghost} onClick={() => { setBlocked(null); setError(null); setPhase("form"); }}>Use another number</button>
        </div>
      </div>
    );
  } else if (phase === "otp") {
    main = (
      <form className={b.step} onSubmit={(e) => { e.preventDefault(); if (otp.length < 4) setError("Enter the code from the message."); else confirmOtp(); }}>
        <h1 ref={heading} tabIndex={-1} className={b.h1}>Check your phone</h1>
        <p className={b.lead}>We sent a code to <b>{nicePhone}</b>. Enter it, then {free ? "you're done" : "pay"}.</p>
        <label className={b.code}><span>Code</span>
          <input
            inputMode="numeric" autoComplete="one-time-code" autoFocus maxLength={6} value={otp} aria-invalid={!!error}
            onChange={(e) => { setError(null); setOtp(e.target.value.replace(/\D/g, "")); }}
          />
        </label>
        {error && <Bad>{error}</Bad>}
        <button type="submit" className={b.primary} disabled={busy}>{busy ? <Spinner /> : free ? "Confirm my spot" : `Pay ${rupees(total)}`}</button>
        <div className={b.codeLinks}>
          <button type="button" className={b.link} disabled={busy} onClick={() => { setPhase("form"); setError(null); }}>Change my details</button>
          <button type="button" className={b.link} disabled={resendIn > 0 || busy} onClick={async () => { setError(null); try { await sendOtp(phoneDigits); setResendIn(30); } catch (e) { fail(e); } }}>
            {resendIn > 0 ? `Send again in ${resendIn} seconds` : "Send the code again"}
          </button>
        </div>
        {!free && <Secure />}
      </form>
    );
  } else if (phase === "paying") {
    main = (
      <div className={b.step} aria-live="polite">
        <h1 ref={heading} tabIndex={-1} className={b.h1}>{busy ? "Confirming your payment" : "Finish your payment"}</h1>
        <p className={b.lead}>{busy ? "This takes a few seconds. Please keep this page open." : "Pay in the Razorpay window. If it closed, open it again here."}</p>
        {error && <Bad>{error}</Bad>}
        {busy ? <Spinner dark /> : <button type="button" className={b.primary} onClick={openRazorpay}>Pay {rupees(order?.amount ?? total)}</button>}
        <Secure />
      </div>
    );
  } else if (closed) {
    main = (
      <div className={b.step}>
        <h1 className={b.h1}>{closed}</h1>
        <p className={b.lead}>No tickets can be booked right now.</p>
        <div className={b.extras}><Link className={b.primary} href="/events">See other events</Link></div>
      </div>
    );
  } else {
    main = (
      <form id="bk-form" noValidate className={b.form} onSubmit={(e) => { e.preventDefault(); requestOtp(); }}>
        <div className={b.intro}>
          <h1 ref={heading} tabIndex={-1} className={b.h1}>Book your spot</h1>
          <p className={`${b.lead} ${b.phoneOnly}`}><b>{event.title}</b><br />{whenLine}</p>
        </div>

        <section className={b.part}>
          <div className={b.partHead}>
            <h2 id="bk-tickets" tabIndex={-1} className={b.h2}>{usesPasses ? "Your tickets" : "How many people?"}</h2>
            {saleLeft && <p className={b.sale}>{event.pricing?.sale?.badge ? `${event.pricing.sale.badge}, ends` : "Offer ends"} in {saleLeft}</p>}
          </div>
          {showErrors && usesPasses && !items.length && <Bad>Add at least one ticket.</Bad>}
          {usesPasses ? (
            <>
              {buyable.map((p) => {
                const qty = cart[p.id] ?? 0;
                const room = Math.floor(Math.max(0, maxPeople - (cartPeople - qty * p.admits)) / Math.max(1, p.admits));
                const max = Math.min(room, p.maxPerBooking ?? Infinity, p.remaining ?? Infinity);
                return (
                  <PassRow
                    key={p.id} p={p} passes={passes!} event={event} qty={qty} max={max} now={now}
                    onChange={(v) => { setError(null); setCart((c) => ({ ...c, [p.id]: Math.max(0, v) })); }}
                  />
                );
              })}
              {gone.map((p) => <p key={p.id} className={b.gone}><span>{p.name}, {p.price ? rupees(p.price) : "Free"}</span><span>{p.state === "ended" ? "Sales ended" : "Sold out"}</span></p>)}
            </>
          ) : (
            <article className={b.pass} data-on="true">
              <div className={b.passMain}>
                <div className={b.passText}>
                  <h3>{classicFree ? "Free entry" : event.tierInfo?.current?.label || "Ticket"}</h3>
                  <span>For 1 person</span>
                  {event.capacity && isLowStock(event.seatsLeft) ? <span className={b.left} data-low="true">{leftLabel(event.seatsLeft)}</span> : null}
                </div>
                <div className={b.passPrice}><b>{classicFree ? "Free" : rupees(event.tierInfo?.current?.price ?? event.pricing?.ticketPrice ?? 0)}</b></div>
                <div className={b.passPick}><Stepper value={seats} min={1} max={Math.max(1, maxPeople)} onChange={setSeats} label="person" /></div>
              </div>
            </article>
          )}
          <p className={b.hint}>Up to {people(maxPeople)} in one booking.</p>
        </section>

        <section className={b.part}>
          <h2 className={b.h2}>About you</h2>
          <div className={b.two}>
            <Field id="bk-name" label="Full name" value={name} maxLength={50} autoComplete="name" placeholder="Your name" error={nameBad && "Add your name."} onChange={(e) => setName(e.target.value)} />
            <Choices label="Gender" options={["Female", "Male", "Other"]} isOn={(o) => gender === o.toLowerCase()} onPick={(o) => setGender(o.toLowerCase() as Gender)} error={showErrors && !gender && "Pick one."} />
          </div>
          <Field
            id="bk-phone" label="Mobile number" pre="+91" type="tel" inputMode="numeric" autoComplete="tel-national" placeholder="98765 43210" value={phone} maxLength={16}
            error={phoneBad && "Add a 10 digit mobile number."} hint="Your ticket is saved to this number. Use it to log in to the SyncTrip app."
            onChange={(e) => setPhone(tidyPhone(e.target.value))}
          />
        </section>

        {otherCount > 0 && (
          <section className={b.part}>
            <h2 className={b.h2}>Who is coming with you?</h2>
            <div className={b.two}>
              {otherNames.map((n, i) => (
                <Field
                  key={i} id={`bk-guest-${i}`} label={`Person ${i + 2}`} value={n} maxLength={60} autoComplete="off" placeholder="Their full name"
                  error={showErrors && !n.trim() && "Add their name."}
                  onChange={(e) => setOthers((list) => Array.from({ length: Math.max(list.length, i + 1) }, (_, k) => (k === i ? e.target.value : list[k] ?? "")))}
                />
              ))}
            </div>
          </section>
        )}

        {questions.length > 0 && (
          <section className={b.part}>
            <h2 className={b.h2}>{questions.length === 1 ? "One question" : "A few questions"}</h2>
            {questions.map((q) => (
              <QuestionField
                key={q.id} q={q} value={answers[q.id]} error={showErrors && q.required && !answered(q, answers[q.id])}
                onChange={(v) => { setError(null); setAnswers((a) => ({ ...a, [q.id]: v })); }}
              />
            ))}
          </section>
        )}
      </form>
    );
  }

  return (
    <div className={`${b.page} ${brandFonts}`}>
      <header className={b.header}>
        <div>
          <Link href="/" className={b.logo}>Synctrip</Link>
          <Link href={eventPath} className={b.back}><ArrowLeft size={18} aria-hidden="true" />Back to the event</Link>
        </div>
      </header>
      <main className={b.layout} data-phase={phase}>
        <div className={b.col}>{main}</div>
        <aside className={b.side}>{ticket}</aside>
      </main>
      {phase === "form" && !closed && (
        <div className={b.bar}>
          {error && <Bad>{error}</Bad>}
          <div>
            <p><span>{count ? people(count) : "No tickets yet"}</span>{lines.length > 0 && <strong data-stale={stale}>{free ? "Free" : rupees(quoted)}</strong>}</p>
            <button type="submit" form="bk-form" className={b.primary} disabled={busy}>{busy ? <Spinner /> : "Continue"}</button>
          </div>
        </div>
      )}
    </div>
  );
}

const Spinner = ({ dark = false }: { dark?: boolean }) => <span className={b.spinner} data-dark={dark} role="status" aria-label="Please wait" />;
const Secure = () => <p className={b.secure}><ShieldCheck size={20} aria-hidden="true" />Payment opens in Razorpay. UPI, cards and netbanking all work.</p>;
const isPastAt = (d: string, now: number) => new Date(d).getTime() < now;

/** Phones fill in "+91 98765 43210" or "098765...": keep the ten digits that matter. */
const tidyPhone = (v: string) => {
  const d = v.replace(/\D/g, "");
  if (d.length <= 10) return v.replace(/[^\d ]/g, "");
  return (d.startsWith("91") ? d.slice(2) : d.replace(/^0+/, "")).slice(0, 10);
};

function directions(event: ClubEvent): string | null {
  const v = event.venue;
  const { lat, lng } = v?.location ?? {};
  const to = lat && lng ? `${lat},${lng}` : [v?.name, v?.address || v?.locality].filter(Boolean).join(", ");
  return to ? `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(to)}` : null;
}

/** iPhones get a calendar file, which opens in Apple Calendar. Everyone else gets Google Calendar. */
function addToCalendar(event: ClubEvent, path: string) {
  const stamp = (d: Date) => d.toISOString().replace(/[-:]|\.\d{3}/g, "");
  const start = new Date(event.startsAt);
  const end = event.endsAt ? new Date(event.endsAt) : new Date(start.getTime() + 2 * 3600e3);
  const where = [event.venue?.name, event.venue?.address || event.venue?.locality].filter(Boolean).join(", ");
  const url = `https://synctrip.in${path}`;
  if (detectPlatform() !== "ios") {
    const q = new URLSearchParams({ action: "TEMPLATE", text: event.title, dates: `${stamp(start)}/${stamp(end)}`, location: where, details: url });
    window.open(`https://calendar.google.com/calendar/render?${q}`, "_blank", "noopener");
    return;
  }
  const safe = (t: string) => t.replace(/[\\;,]/g, "\\$&").replace(/\r?\n/g, "\\n");
  const file = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//SyncTrip//Booking//EN", "BEGIN:VEVENT", `UID:${event.id}@synctrip.in`, `DTSTAMP:${stamp(new Date())}`,
    `DTSTART:${stamp(start)}`, `DTEND:${stamp(end)}`, `SUMMARY:${safe(event.title)}`, `LOCATION:${safe(where)}`, `URL:${url}`, "END:VEVENT", "END:VCALENDAR"].join("\r\n");
  const href = URL.createObjectURL(new Blob([file], { type: "text/calendar" }));
  const a = Object.assign(document.createElement("a"), { href, download: "synctrip-event.ics" });
  a.click();
  setTimeout(() => URL.revokeObjectURL(href), 10_000);
}
