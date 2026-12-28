"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { APP_LINKS } from "@/constants/config";
import { appOpenUrl } from "@/utils/appDeepLink";
import { CheckoutError, GiftTicket, GiftView, claimGift, getGift, sendOtp } from "@/utils/clubCheckout.api";
import { Backdrop } from "./ClubBookingPage";
import { EventCard, OtpBox, Person, PersonForm, digitsOf, validPerson } from "./GiftParts";
import s from "./ClubBookingPage.module.css";

/** Accept a ticket someone sent: see it → your details → code → it's yours. */
export default function GiftClaimPage({ token }: { token: string }) {
  const [gift, setGift] = useState<GiftView | null>(null);
  const [loadError, setLoadError] = useState<CheckoutError | null>(null);
  const [me, setMe] = useState<Person>({ name: "", gender: null, phone: "" });
  const [phase, setPhase] = useState<"form" | "otp">("form");
  const [again, setAgain] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showErrors, setShowErrors] = useState(false);
  const [ticket, setTicket] = useState<GiftTicket | null>(null);
  const [tries, setTries] = useState(0);

  useEffect(() => {
    let alive = true;
    setLoadError(null);
    getGift(token)
      .then((g) => alive && setGift(g))
      .catch((e) => alive && setLoadError(e instanceof CheckoutError ? e : new CheckoutError("NETWORK", "Couldn't open the gift.")));
    return () => { alive = false; };
  }, [token, tries]);

  const fail = (e: unknown) => setError(e instanceof CheckoutError ? e.message : "Something went wrong. Please try again.");

  const start = async () => {
    setShowErrors(true);
    if (!validPerson(me)) { setError("Add your name, gender and a valid mobile number."); return; }
    setBusy(true);
    setError(null);
    try { await sendOtp(digitsOf(me.phone)); setPhase("otp"); } catch (e) { fail(e); } finally { setBusy(false); }
  };

  const accept = async (otp: string) => {
    setBusy(true);
    setError(null);
    try {
      setTicket(await claimGift(token, { phone: digitsOf(me.phone), otp, name: me.name.trim(), gender: me.gender as string }));
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (e) { fail(e); } finally { setBusy(false); }
  };

  const shell = (children: React.ReactNode) => (
    <div className={s.page}>
      <Backdrop hero={gift?.event.imageUrl ?? null} />
      <main className={s.narrow}><div className={s.col}>{children}</div></main>
    </div>
  );

  if (loadError) {
    const gone = loadError.code === "GIFT_NOT_FOUND";
    return shell(
      <section className={s.glass}>
        <h1 className={s.eventTitle}>{gone ? "This gift link isn't valid" : "Couldn't open the gift"}</h1>
        <p className={s.helper}>{gone ? "Part of the link may be missing. Ask your friend to send it again." : loadError.message}</p>
        {!gone && <button type="button" className={s.primaryBtn} onClick={() => setTries((n) => n + 1)}>Try again</button>}
      </section>,
    );
  }
  if (!gift) return shell(<section className={s.glass}><p className={s.muted}>Opening your gift…</p></section>);

  const { event } = gift;
  const from = gift.fromName || "A friend";
  const eventPath = `/share/club-event/${event.id}`;
  const card = (
    <EventCard
      title={event.title} startsAt={event.startsAt} endsAt={event.endsAt} image={event.imageUrl}
      place={[event.venueName, event.locality].filter(Boolean).join(" · ")}
    />
  );

  if (ticket) {
    const digits = digitsOf(me.phone);
    return shell(
      <>
        <div>
          <h1 className={s.doneTitle}>The ticket is yours</h1>
          <p className={s.doneSub} style={{ marginBottom: 0 }}>See you there{ticket.name ? `, ${ticket.name.split(" ")[0]}` : ""}.</p>
        </div>
        {card}
        <section className={s.glass}>
          <span className={s.label}>Your entry code</span>
          <div style={{ fontSize: "2rem", fontWeight: 800, letterSpacing: "0.14em" }}>{ticket.bookingCode}</div>
          <p className={s.helper}>Show it at the door, or use the QR in the SyncTrip app. Don&apos;t share it.</p>
        </section>
        <section className={s.glass}>
          <h2 className={s.sectionTitle}>Meet the group before the event</h2>
          <p className={s.helper}>Log in to the SyncTrip app with <strong>+91 {digits.slice(0, 5)} {digits.slice(5)}</strong>. Your ticket and the event chat are already there.</p>
          <a className={s.primaryBtn} href={appOpenUrl(eventPath)}>Open in SyncTrip</a>
          <div className={s.storeRow} style={{ marginTop: "0.6rem" }}>
            <a className={s.ghostBtn} href={APP_LINKS.PLAY_STORE} target="_blank" rel="noopener">Google Play</a>
            <a className={s.ghostBtn} href={APP_LINKS.APP_STORE} target="_blank" rel="noopener">App Store</a>
          </div>
        </section>
      </>,
    );
  }

  if (gift.state === "cancelled" || gift.state === "ended") {
    return shell(
      <>
        <h1 className={s.doneTitle}>{gift.state === "ended" ? "This event is over" : "This ticket was cancelled"}</h1>
        {card}
        <Link href="/explore/plans" className={s.primaryBtn}>See what else is on</Link>
      </>,
    );
  }

  const taken = gift.state === "claimed";
  return shell(
    <>
      <div>
        <h1 className={s.doneTitle}>{taken ? "This gift has been accepted" : `${from} got you a ticket`}</h1>
        {!taken && gift.recipientName && <p className={s.doneSub} style={{ marginBottom: 0 }}>For {gift.recipientName}</p>}
      </div>
      {!taken && gift.message && <section className={s.glass} style={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}>&ldquo;{gift.message}&rdquo;</section>}
      {card}
      {taken && !again ? (
        <button type="button" className={s.primaryBtn} onClick={() => setAgain(true)}>I accepted it, show my ticket</button>
      ) : (
        <section className={s.glass}>
          <div className={s.sectionHead}><h2 className={s.sectionTitle}>{taken ? "Confirm it's you" : "Accept your ticket"}</h2></div>
          {phase === "form" ? (
            <>
              <PersonForm value={me} onChange={(p) => { setError(null); setMe((m) => ({ ...m, ...p })); }} showErrors={showErrors} phoneNote="Your ticket is linked to this number. There is nothing to pay." />
              {error && <div className={s.error} role="alert">{error}</div>}
              <button type="button" className={s.primaryBtn} disabled={busy} onClick={start}>{busy ? <span className={s.spinner} /> : "Send code"}</button>
            </>
          ) : (
            <OtpBox
              phone={me.phone} busy={busy} error={error} submitLabel={taken ? "Show my ticket" : "Accept ticket"}
              onSubmit={accept} onError={fail} onBack={() => { setPhase("form"); setError(null); }}
            />
          )}
        </section>
      )}
    </>,
  );
}
