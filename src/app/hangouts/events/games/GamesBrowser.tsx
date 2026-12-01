"use client";

import { useMemo, useState } from "react";
import type { City, ClubEvent } from "../../_lib/api";
import { SITE } from "../../_lib/links";

const IST = { timeZone: "Asia/Kolkata" } as const;
const wd = (d: string) => new Date(d).toLocaleDateString("en-IN", { ...IST, weekday: "short" }).toUpperCase();
const day = (d: string) => new Date(d).toLocaleDateString("en-IN", { ...IST, day: "numeric" });
const mon = (d: string) => new Date(d).toLocaleDateString("en-IN", { ...IST, month: "short" }).toUpperCase();
const time = (d: string) => new Date(d).toLocaleTimeString("en-IN", { ...IST, hour: "numeric", minute: "2-digit" });
const when = (d: string) => {
  const t = new Date(d);
  const today = new Date();
  const key = (x: Date) => x.toLocaleDateString("en-IN", IST);
  const tomorrow = new Date(today.getTime() + 864e5);
  if (key(t) === key(today)) return `Tonight · ${time(d)}`;
  if (key(t) === key(tomorrow)) return `Tomorrow · ${time(d)}`;
  return `${new Date(d).toLocaleDateString("en-IN", { ...IST, weekday: "long", day: "numeric", month: "short" })} · ${time(d)}`;
};
const price = (e: ClubEvent) => (e.isFree ? "Free" : `₹${Number(e.ticketPrice || 0).toLocaleString("en-IN")}`);
const bookUrl = (e: ClubEvent) => `${SITE}/share/club-event/${encodeURIComponent(e.id)}?utm_source=standee&utm_medium=qr&utm_campaign=sync_games`;
const where = (e: ClubEvent) => [e.venue?.name, e.venue?.locality].filter(Boolean).join(", ");

// Chandigarh, Mohali and Panchkula are one place for people here.
const TRICITY = new Set([
  "b536b222-3661-4c60-9695-f34c7a5519d4",
  "029c908f-2df1-484b-b479-ce67d4ae8c0c",
  "b02ad370-7415-4ee1-9893-0a65a830efa4",
]);

/** SyncTrip game nights, next one big, the rest as tickets. City tabs only when more than one city has games. */
export default function GamesBrowser({ events, cities }: { events: ClubEvent[]; cities: City[] }) {
  const groups = useMemo(() => {
    const name = (id?: string) => (id && TRICITY.has(id) ? "Tricity" : cities.find((c) => c.id === id)?.title.replace("-NCR", "") || "Other");
    const m = new Map<string, ClubEvent[]>();
    events.forEach((e) => {
      const k = name(e.venue?.cityId);
      m.set(k, [...(m.get(k) || []), e]);
    });
    // Tricity is always the first tab (the standees are there), even when it has no date yet.
    if (!m.has("Tricity")) m.set("Tricity", []);
    return Array.from(m).sort(([a], [b]) => (a === "Tricity" ? -1 : b === "Tricity" ? 1 : 0));
  }, [events, cities]);
  const [city, setCity] = useState(groups[0]?.[0] || "Tricity");
  const list = groups.find(([k]) => k === city)?.[1] || [];
  const next = list.find((e) => e.seatsLeft !== 0) || list[0];
  const rest = list.filter((e) => e !== next);

  const empty = (
      <div className="g-empty">
        <div className="g-dice" aria-hidden="true">🎲</div>
        <h2>Next game night drops soon</h2>
        <p>We post new dates every week. Follow us on Instagram to hear first, or get the SyncTrip app.</p>
        <div className="g-row">
          <a className="g-btn" href="https://instagram.com/synctrips" target="_blank" rel="noopener noreferrer">Follow @synctrips</a>
          <a className="g-btn g-ghost" href={`${SITE}/update`}>Get the app</a>
        </div>
      </div>
  );

  return (
    <>
      {groups.length > 1 && (
        <div className="g-tabs" role="tablist">
          {groups.map(([k]) => (
            <button key={k} type="button" role="tab" aria-selected={city === k} className={city === k ? "on" : ""} onClick={() => setCity(k)}>{k}</button>
          ))}
        </div>
      )}

      {!next && empty}
      {next && (
        <article className="g-next">
          <div className="g-label">NEXT GAME NIGHT</div>
          <a className="g-cover" href={bookUrl(next)} style={next.coverImageUrl ? { backgroundImage: `url('${next.coverImageUrl}')` } : undefined}>
            <div className="g-date"><small>{wd(next.startsAt)}</small><b>{day(next.startsAt)}</b><small>{mon(next.startsAt)}</small></div>
            {next.activity && <span className="g-cat">{next.activity.emoji} {next.activity.label}</span>}
          </a>
          <div className="g-nbody">
            <h2>{next.title}</h2>
            <p className="g-when">{when(next.startsAt)}</p>
            {!!where(next) && <p className="g-where">📍 {where(next)}</p>}
            {next.seatsLeft === 0 ? (
              <div className="g-sold">Sold out{rest.length ? ", book the next one below" : ""}</div>
            ) : (
              <a className="g-book" href={bookUrl(next)}>
                <span>Book a seat</span>
                <span className="g-price">{next.hasPasses && !next.isFree ? "from " : ""}{price(next)}</span>
              </a>
            )}
          </div>
        </article>
      )}

      {rest.length > 0 && (
        <section className="g-more">
          <h2>More game nights</h2>
          {rest.map((e) => (
            <a key={e.id} className="g-ticket" href={bookUrl(e)}>
              <div className="g-stub"><small>{wd(e.startsAt)}</small><b>{day(e.startsAt)}</b><small>{mon(e.startsAt)}</small></div>
              <div className="g-tear" aria-hidden="true" />
              <div className="g-tbody">
                <h3>{e.title}</h3>
                <p>{time(e.startsAt)}{where(e) ? ` · ${where(e)}` : ""}</p>
                {e.seatsLeft === 0 ? <span className="g-pill g-pill-sold">Sold out</span> : <span className="g-pill">Book · {price(e)}</span>}
              </div>
            </a>
          ))}
        </section>
      )}
    </>
  );
}
