"use client";

import React, { useState } from "react";
import Link from "next/link";
import type { EventCard } from "@/utils/club.api.utils";
import { wholePhotoUrl } from "@/utils/photoUrl";
import { formatDayMonth } from "./shareFormat";
import styles from "./EventPage.module.css";

/** Shown for a month before "See all". */
const FIRST = 3;

const monthOf = (iso: string, year: boolean) =>
  new Date(iso).toLocaleDateString("en-IN", { month: "long", ...(year ? { year: "numeric" } : {}), timeZone: "Asia/Kolkata" });

/**
 * Past events, one month at a time. Every card stays in the HTML (only hidden),
 * so search engines still find each event's page from here.
 */
export default function ClubPastEvents({ events, title = "What you missed" }: { events: EventCard[]; title?: string }) {
  const months: { key: string; label: string; events: EventCard[] }[] = [];
  const newest = events[0] ? monthOf(events[0].startsAt, true).split(" ")[1] : "";
  for (const e of events) {
    const key = monthOf(e.startsAt, true);
    const last = months[months.length - 1];
    if (last?.key === key) last.events.push(e);
    else months.push({ key, label: key.endsWith(newest) ? monthOf(e.startsAt, false) : key, events: [e] });
  }
  const [month, setMonth] = useState(months[0]?.key);
  const [all, setAll] = useState(false);
  if (!months.length) return null;
  const open = months.find((m) => m.key === month) ?? months[0];

  return (
    <section id="past-events" className={styles.section}>
      <h2 className={styles.h2}>{title}</h2>
      {months.length > 1 && (
        <div className={styles.chips} role="group" aria-label="Month">
          {months.map((m) => (
            <button key={m.key} type="button" className={styles.chip} aria-pressed={m === open} onClick={() => { setMonth(m.key); setAll(false); }}>{m.label}</button>
          ))}
        </div>
      )}
      {months.map((m) => (
        <div key={m.key} className={styles.cards} hidden={m !== open}>
          {m.events.map((e, i) => (
            <Link key={e.id} href={`/share/club-event/${e.id}`} className={styles.eventCard} hidden={!all && i >= FIRST}>
              {/* eslint-disable-next-line @next/next/no-img-element -- Gumlet CDN, sized here */}
              {e.imageUrl ? <img src={wholePhotoUrl(e.imageUrl, { w: 640 })} alt="" loading="lazy" /> : <span className={styles.shotBlank} />}
              <b>{e.title}</b>
              <span>{[formatDayMonth(e.startsAt), e.locality || e.venueName].filter(Boolean).join(", ")}</span>
            </Link>
          ))}
        </div>
      ))}
      {!all && open.events.length > FIRST && (
        <div><button type="button" className={styles.ghost} onClick={() => setAll(true)}>See all {open.events.length} from {open.label}</button></div>
      )}
    </section>
  );
}
