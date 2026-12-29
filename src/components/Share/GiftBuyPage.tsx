"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Send, ShieldCheck } from "lucide-react";
import type { ClubEvent } from "@/types";
import {
  CheckoutError, CheckoutOrder, GiftLink, PassQuote, book, getGiftLinks, getGiftPasses, getPassQuote, sendOtp, verifyPayment,
} from "@/utils/clubCheckout.api";
import { captureWebAttribution, getWebAttribution } from "@/utils/webAttribution";
import { trackInitiateCheckout, trackPurchase } from "@/utils/adTracking";
import type { RazorpayCheckoutResponse } from "@/app/checkout/checkout.types";
import { checkoutTimeout, loadRazorpay } from "@/utils/razorpayCheckout";
import { Backdrop, EventCard, OtpBox, Person, PersonForm, PhoneField, digitsOf, validPerson, validPhone } from "./GiftParts";
import { passesLeft } from "./shareFormat";
import s from "./ClubBookingPage.module.css";

/**
 * Buy a ticket for someone else: pick one ticket → who it's for → your details →
 * OTP → pay → a private link you send yourself. SyncTrip never messages the friend.
 */

const rupees = (n: number) => `₹${Math.round(n || 0).toLocaleString("en-IN")}`;
type Phase = "form" | "otp" | "paying" | "done" | "find" | "findOtp";

export default function GiftBuyPage({ event }: { event: ClubEvent }) {
  const eventPath = `/share/club-event/${event.id}`;
  const hero = event.coverImageUrl || event.media?.find((m) => m.type === "image")?.url || null;
  const place = [event.venue?.name, event.venue?.locality].filter(Boolean).join(" · ");

  const [passIds, setPassIds] = useState<string[] | null>(null);
  const [passId, setPassId] = useState<string | null>(null);
  const [quote, setQuote] = useState<PassQuote | null>(null);
  const [recipient, setRecipient] = useState("");
  const [message, setMessage] = useState("");
  const [me, setMe] = useState<Person>({ name: "", gender: null, phone: "" });
  const [phase, setPhase] = useState<Phase>("form");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showErrors, setShowErrors] = useState(false);
  const [links, setLinks] = useState<GiftLink[]>([]);
  const session = useRef<{ token: string; order: CheckoutOrder } | null>(null);

  const passes = (event.passes ?? []).filter((p) => passIds?.includes(p.id) && p.state === "on_sale" && passesLeft(p, event) !== 0);

  useEffect(() => {
    captureWebAttribution();
    getGiftPasses(event.id).then(setPassIds);
  }, [event.id]);

  useEffect(() => {
    if (!passId) return;
    let alive = true;
    setQuote(null);
    getPassQuote(event.id, [{ passId, quantity: 1 }])
      .then((q) => alive && setQuote(q))
      .catch((e) => alive && setError(e instanceof CheckoutError ? e.message : "Couldn't load the price"));
    return () => { alive = false; };
  }, [event.id, passId]);

  const fail = (e: unknown) => setError(e instanceof CheckoutError ? e.message : "Something went wrong. Please try again.");
  const top = () => window.scrollTo({ top: 0, behavior: "smooth" });

  const requestOtp = async (next: Phase) => {
    setBusy(true);
    setError(null);
    try {
      await sendOtp(digitsOf(me.phone));
      setPhase(next);
    } catch (e) { fail(e); } finally { setBusy(false); }
  };

  const start = async () => {
    setShowErrors(true);
    if (!passId || !quote) { setError("Choose a ticket."); return; }
    if (recipient.trim().length < 2) { setError("Add your friend's name."); return; }
    if (!validPerson(me)) { setError("Add your name, gender and a valid mobile number."); return; }
    trackInitiateCheckout({ eventId: event.id, value: quote.amountPayable, seats: 1 });
    await requestOtp("otp");
  };

  /** The bank can confirm a few seconds after Razorpay closes, so ask more than once. */
  const loadLinks = useCallback(async (token: string) => {
    for (let i = 0; i < 4; i++) {
      try {
        const found = await getGiftLinks(event.id, { token });
        if (found.length) { setLinks(found.slice(0, 1)); return; }
      } catch { /* try again */ }
      await new Promise((r) => setTimeout(r, 1500));
    }
  }, [event.id]);

  const pay = useCallback(async () => {
    const sess = session.current;
    if (!sess) return;
    const ready = await loadRazorpay();
    setPhase("paying");
    if (!ready || !window.Razorpay) { setError("Payment couldn't load. Check your connection and tap Pay again."); return; }
    const rzp = new window.Razorpay({
      key: sess.order.razorpayKeyId || process.env.NEXT_PUBLIC_RAZORPAY_KEY || "",
      order_id: sess.order.orderId,
      timeout: checkoutTimeout((sess.order as { holdExpiresAt?: string | null }).holdExpiresAt),
      amount: Math.round(sess.order.amount * 100),
      currency: sess.order.currency || "INR",
      name: event.club?.name || "SyncTrip",
      description: `Gift · ${event.title}`,
      prefill: sess.order.prefill,
      theme: { color: "#3ABEF5" },
      handler: async (resp: RazorpayCheckoutResponse) => {
        setBusy(true);
        setError(null);
        let refunded = false;
        try { refunded = (await verifyPayment(event.id, sess.token, resp))?.status === "refunded"; } catch { /* the bank's own message confirms it */ }
        if (refunded) {
          setBusy(false);
          setError("The ticket hold ran out before the payment finished, so the full amount has been refunded (5-7 working days). Go back to try again.");
          return;
        }
        trackPurchase({ bookingId: sess.order.bookingId, eventId: event.id, value: sess.order.amount, seats: 1, phone: `+91${digitsOf(me.phone)}` });
        await loadLinks(sess.token);
        setBusy(false);
        setPhase("done");
        top();
      },
      modal: { ondismiss: () => setError("Payment not completed. The ticket is held for a few minutes - tap Pay to try again.") },
    });
    rzp.on("payment.failed", () => setError("The payment failed. Try again or use another method."));
    rzp.open();
  }, [event.id, event.title, event.club?.name, me.phone, loadLinks]);

  const confirmOtp = async (otp: string) => {
    setBusy(true);
    setError(null);
    try {
      const res = await book(event.id, {
        phone: digitsOf(me.phone), otp, name: me.name.trim(), gender: me.gender as string, attribution: getWebAttribution(),
        items: [{ passId: passId as string, quantity: 1 }],
        gift: { recipientName: recipient.trim(), ...(message.trim() ? { message: message.trim() } : {}) },
      });
      if (res.free) return;
      session.current = { token: res.token, order: res.checkout };
      await pay();
    } catch (e) { fail(e); } finally { setBusy(false); }
  };

  const findLinks = async (otp: string) => {
    setBusy(true);
    setError(null);
    try {
      const found = await getGiftLinks(event.id, { phone: digitsOf(me.phone), otp });
      if (!found.length) { setError("No gift for this event was bought with this number."); return; }
      setLinks(found);
      setPhase("done");
      top();
    } catch (e) { fail(e); } finally { setBusy(false); }
  };

  const shell = (children: React.ReactNode) => (
    <div className={s.page}>
      <Backdrop hero={hero} />
      <header className={s.top}>
        <Link href={eventPath} className={s.back}><ArrowLeft size={18} /> <span>Back to event</span></Link>
        <div className={s.secure}><ShieldCheck size={16} /> Secure checkout</div>
      </header>
      <main className={s.narrow} style={{ paddingTop: "0.75rem" }}><div className={s.col}>{children}</div></main>
    </div>
  );

  if (phase === "done") {
    return shell(
      <section className={s.glass}>
        <h1 className={s.eventTitle}>{links.length ? "Your gift is ready to send" : "Payment received"}</h1>
        {links.length ? links.map((l) => <SendLink key={l.token} link={l} title={event.title} />) : (
          <>
            <p className={s.helper}>Your bank is still confirming it. Your link appears here in a few minutes.</p>
            <button type="button" className={s.primaryBtn} disabled={busy} onClick={async () => { setBusy(true); if (session.current) await loadLinks(session.current.token); setBusy(false); }}>
              {busy ? <span className={s.spinner} /> : "Check again"}
            </button>
          </>
        )}
        <p className={s.helper}>Until it is accepted the ticket stays in your name. Lost the link? Come back to this page and choose &quot;Get my link again&quot;.</p>
      </section>,
    );
  }

  if (phase === "find" || phase === "findOtp") {
    return shell(
      <section className={s.glass}>
        <h1 className={s.eventTitle}>Get your gift link again</h1>
        {phase === "find" ? (
          <>
            <PhoneField id="find-phone" value={me.phone} error={showErrors && !validPhone(me.phone)} onChange={(phone) => setMe((m) => ({ ...m, phone }))} />
            <p className={s.helper}>Use the number you bought the gift with.</p>
            {error && <div className={s.error} role="alert">{error}</div>}
            <button type="button" className={s.primaryBtn} disabled={busy} onClick={() => { setShowErrors(true); if (validPhone(me.phone)) requestOtp("findOtp"); }}>
              {busy ? <span className={s.spinner} /> : "Send code"}
            </button>
          </>
        ) : (
          <OtpBox phone={me.phone} busy={busy} error={error} submitLabel="Show my link" onSubmit={findLinks} onError={fail} onBack={() => { setPhase("find"); setError(null); }} />
        )}
      </section>,
    );
  }

  const findAgain = (
    <button type="button" className={s.linkBtn} onClick={() => { setPhase("find"); setError(null); setShowErrors(false); top(); }}>
      Already bought one? Get my link again
    </button>
  );

  if (passIds && !passes.length) {
    return shell(
      <section className={s.glass}>
        <h1 className={s.eventTitle}>This event can&apos;t be sent as a gift right now</h1>
        <Link href={eventPath} className={s.primaryBtn}>See the event</Link>
        <div style={{ textAlign: "center", marginTop: "1rem" }}>{findAgain}</div>
      </section>,
    );
  }

  return shell(
    <>
      <div>
        <h1 className={s.doneTitle}>Gift a ticket</h1>
        <p className={s.doneSub} style={{ marginBottom: 0 }}>You pay, then send a private link. Your friend accepts it with their own number and the ticket is theirs.</p>
      </div>
      <EventCard title={event.title} startsAt={event.startsAt} endsAt={event.endsAt} place={place} image={hero} kicker={event.club?.name} />

      <section className={s.glass}>
        <div className={s.sectionHead}><h2 className={s.sectionTitle}><span className={s.num}>1</span>Choose a ticket</h2></div>
        <div className={s.chips}>
          {passIds ? passes.map((p) => (
            <button
              key={p.id} type="button" aria-pressed={passId === p.id} disabled={phase !== "form"}
              onClick={() => { setError(null); setPassId(p.id); }} className={`${s.chip} ${passId === p.id ? s.chipOn : ""}`}
            >
              {p.name} · {rupees(p.price)}
            </button>
          )) : <span className={s.muted}>Loading tickets…</span>}
        </div>
      </section>

      <section className={s.glass}>
        <div className={s.sectionHead}><h2 className={s.sectionTitle}><span className={s.num}>2</span>Who is it for?</h2></div>
        <div className={s.form}>
          <div>
            <label className={s.label} htmlFor="gift-to">Their name</label>
            <input
              id="gift-to" className={`${s.input} ${showErrors && recipient.trim().length < 2 ? s.inputError : ""}`}
              value={recipient} maxLength={50} disabled={phase !== "form"} onChange={(e) => setRecipient(e.target.value)}
            />
          </div>
          <div>
            <label className={s.label} htmlFor="gift-note">A note (optional)</label>
            <textarea
              id="gift-note" className={`${s.input} ${s.textarea}`} value={message} maxLength={200} disabled={phase !== "form"}
              onChange={(e) => setMessage(e.target.value)}
            />
          </div>
        </div>
      </section>

      <section className={s.glass}>
        <div className={s.sectionHead}><h2 className={s.sectionTitle}><span className={s.num}>3</span>Your details</h2></div>
        {phase === "form" && (
          <PersonForm value={me} onChange={(p) => { setError(null); setMe((m) => ({ ...m, ...p })); }} showErrors={showErrors} phoneNote="Your number, not your friend's. We never message them - you send the link." />
        )}
        {quote && (
          <div style={{ marginTop: "1rem" }}>
            {quote.lines.map((l) => <div key={l.passId} className={s.sumRow}><span>{l.name}</span><span>{rupees(l.lineTotal)}</span></div>)}
            {quote.platformFee > 0 && <div className={s.sumRow}><span>Booking fee</span><span>{rupees(quote.platformFee)}</span></div>}
            <div className={`${s.sumRow} ${s.sumTotal}`}><span>Total</span><span>{rupees(quote.amountPayable)}</span></div>
          </div>
        )}
        {(event.refundPolicyLines?.length ?? 0) > 0 && (
          <ul className={s.policy}>
            {event.refundPolicyLines!.map((l) => <li key={l}>{l}</li>)}
            <li>You can cancel until your friend accepts. After that, message us.</li>
          </ul>
        )}
        {phase === "form" && (
          <>
            {error && <div className={s.error} role="alert">{error}</div>}
            <button type="button" className={s.primaryBtn} disabled={busy} onClick={start}>
              {busy ? <span className={s.spinner} /> : quote ? `Verify & pay ${rupees(quote.amountPayable)}` : "Verify & pay"}
            </button>
          </>
        )}
        {phase === "otp" && (
          <OtpBox
            phone={me.phone} busy={busy} error={error} submitLabel={`Confirm & pay ${rupees(quote?.amountPayable ?? 0)}`}
            onSubmit={confirmOtp} onError={fail} onBack={() => { setPhase("form"); setError(null); }}
          />
        )}
        {phase === "paying" && (
          <div className={s.otpBox}>
            <div className={s.notice}>{busy ? "Confirming your payment…" : "Complete the payment in the Razorpay window."}</div>
            {error && <div className={s.error} role="alert">{error}</div>}
            {!busy && <button type="button" className={s.primaryBtn} onClick={pay}>Pay {rupees(session.current?.order.amount ?? 0)}</button>}
          </div>
        )}
      </section>
      <div style={{ textAlign: "center" }}>{findAgain}</div>
    </>,
  );
}

function SendLink({ link, title }: { link: GiftLink; title: string }) {
  const [copied, setCopied] = useState(false);
  const url = typeof window === "undefined" ? "" : `${window.location.origin}/gift/${link.token}`;
  if (link.status === "claimed") {
    return <div className={s.notice}>{link.recipientName}&apos;s ticket has been accepted.</div>;
  }
  const text = `I got you a ticket to ${title}. Open this to accept it: ${url}`;
  return (
    <div style={{ marginTop: "0.6rem" }}>
      <div className={s.notice}>A ticket for <strong>{link.recipientName}</strong>. Whoever opens the link first can accept it, so send it only to them.</div>
      <a className={s.primaryBtn} href={`https://wa.me/?text=${encodeURIComponent(text)}`} target="_blank" rel="noopener noreferrer"><Send size={18} /> Send on WhatsApp</a>
      <div className={s.storeRow} style={{ marginTop: "0.6rem" }}>
        <button
          type="button" className={s.ghostBtn} style={{ cursor: "pointer", fontFamily: "inherit", fontSize: "0.95rem" }}
          onClick={async () => { try { await navigator.clipboard.writeText(url); setCopied(true); setTimeout(() => setCopied(false), 2000); } catch { window.prompt("Copy your link", url); } }}
        >
          {copied ? "Copied" : "Copy link"}
        </button>
      </div>
    </div>
  );
}
