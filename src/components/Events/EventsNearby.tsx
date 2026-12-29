"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import type { ClubCard, EventCard } from "@/utils/club.api.utils";
import ClubPastEvents from "@/components/Share/ClubPastEvents";
import { formatDate, formatTime, humanize } from "@/components/Share/shareFormat";
import { rupees, s, ui } from "@/components/Site/parts";
import { wholePhotoUrl } from "@/utils/photoUrl";
import { CITIES, cityOf, distanceKm, type CityKey } from "./cities";

type Props = {
  upcoming: EventCard[];
  past: EventCard[];
  clubs: (ClubCard & { city: CityKey | null })[];
};

type Filter = "all" | "near" | CityKey;
const STORE_KEY = "synctrip:events-city";

const istDate = (at: string, o: Intl.DateTimeFormatOptions) => new Date(at).toLocaleDateString("en-IN", { timeZone: "Asia/Kolkata", ...o });

/**
 * Upcoming club events with a city filter and a "Near me" sort, then the past
 * events and clubs for the same city. Everything is server-rendered first, so
 * the full list is in the HTML; location only re-sorts it in the browser and
 * never leaves the device.
 */
export default function EventsNearby({ upcoming, past, clubs }: Props) {
  const [filter, setFilter] = useState<Filter>("all");
  const [here, setHere] = useState<{ lat: number; lng: number } | null>(null);
  const [locState, setLocState] = useState<"idle" | "asking" | "denied">("idle");

  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORE_KEY);
      if (saved && saved in CITIES) setFilter(saved as CityKey);
    } catch {
      /* storage blocked - start on "All" */
    }
  }, []);

  const choose = (f: Filter) => {
    setFilter(f);
    try {
      if (f in CITIES) localStorage.setItem(STORE_KEY, f);
      else localStorage.removeItem(STORE_KEY);
    } catch {
      /* ignore */
    }
  };

  const nearMe = () => {
    if (!("geolocation" in navigator)) return setLocState("denied");
    setLocState("asking");
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setHere({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        setLocState("idle");
        choose("near");
      },
      () => setLocState("denied"),
      { maximumAge: 10 * 60 * 1000, timeout: 10000 }
    );
  };

  const withCity = useMemo(() => upcoming.map((e) => ({ e, city: cityOf(e) })), [upcoming]);

  const shown = useMemo(() => {
    if (filter === "near" && here) {
      return withCity
        .map((x) => ({ ...x, km: x.e.lat != null && x.e.lng != null ? distanceKm(here, { lat: x.e.lat, lng: x.e.lng }) : null }))
        .sort((a, b) => (a.km ?? 1e9) - (b.km ?? 1e9));
    }
    const list = filter === "all" || filter === "near" ? withCity : withCity.filter((x) => x.city === filter);
    return list.map((x) => ({ ...x, km: null as number | null }));
  }, [withCity, filter, here]);

  const cityName = filter in CITIES ? CITIES[filter as CityKey].name : null;
  const pastShown = filter in CITIES ? past.filter((e) => cityOf(e) === filter) : past;
  const clubsShown = filter in CITIES ? clubs.filter((c) => c.city === filter) : clubs;

  // Near me keeps its own order (closest first); otherwise one column per day.
  const near = filter === "near" && !!here;
  const days: { key: string; at: string; events: typeof shown }[] = [];
  if (!near) {
    for (const x of shown) {
      const key = istDate(x.e.startsAt, { day: "numeric", month: "short", year: "numeric" });
      const last = days[days.length - 1];
      if (last?.key === key) last.events.push(x);
      else days.push({ key, at: x.e.startsAt, events: [x] });
    }
  }

  const card = ({ e, km }: (typeof shown)[number]) => (
    <article key={e.id} className={s.event}>
      <Link href={`/share/club-event/${e.id}`} tabIndex={-1} aria-hidden="true">
        {/* eslint-disable-next-line @next/next/no-img-element -- Gumlet CDN, sized here */}
        {e.imageUrl ? <img src={wholePhotoUrl(e.imageUrl, { w: 640 })} alt="" loading="lazy" /> : <i />}
      </Link>
      <div>
        <h3 className={s.h3}><Link href={`/share/club-event/${e.id}`} className={s.plain}>{e.title}</Link></h3>
        <p className={s.when}>{near ? `${formatDate(e.startsAt)}, ` : ""}{formatTime(e.startsAt)}{km != null ? `, ${km < 1 ? "under 1" : Math.round(km)} km away` : ""}</p>
        <p>{[e.venueName, e.locality].filter(Boolean).join(", ")}</p>
      </div>
      <div className={s.eventBuy}>
        <Link href={`/share/club-event/${e.id}`} className={`${s.cta} ${s.small}`} aria-label={`Book ${e.title}`}>
          {e.isFree || e.price <= 0 ? "Reserve a spot" : `Book for ${rupees(e.price)}`}
        </Link>
        {e.wasPrice ? <s aria-label={`Usually ${rupees(e.wasPrice)}`}>{rupees(e.wasPrice)}</s> : null}
      </div>
    </article>
  );

  return (
    <>
      <section className={s.section} aria-labelledby="upcoming-title">
        <div className={s.headRow}>
          <h2 id="upcoming-title" className={s.h2}>
            {near ? "Closest to you" : cityName ? `Coming up in ${cityName}` : "Coming up"}
          </h2>
          <div className={ui.chips} role="group" aria-label="Choose a city">
            <button type="button" className={ui.chip} aria-pressed={filter === "near"} onClick={nearMe}>
              {locState === "asking" ? "Finding you…" : "Near me"}
            </button>
            <button type="button" className={ui.chip} aria-pressed={filter === "all"} onClick={() => choose("all")}>All cities</button>
            {(Object.keys(CITIES) as CityKey[]).map((k) => (
              <button key={k} type="button" className={ui.chip} aria-pressed={filter === k} onClick={() => choose(k)}>{CITIES[k].name}</button>
            ))}
          </div>
        </div>
        {locState === "denied" && <p className={s.soft} role="status">Location is off for this site, so pick your city instead.</p>}

        {near && shown.length > 0 && <div className={s.week}>{shown.map(card)}</div>}
        {days.length > 0 && (
          <div className={s.week}>
            {days.map((d) => (
              <div key={d.key} className={s.weekDay}>
                <div className={s.weekHead}><b>{istDate(d.at, { weekday: "short" })}</b><span>{istDate(d.at, { day: "numeric", month: "short" })}</span></div>
                {d.events.map(card)}
              </div>
            ))}
          </div>
        )}
        {shown.length === 0 && (
          <div className={s.panel}>
            <h3 className={s.h2}>No club events{cityName ? ` in ${cityName}` : ""} this week.</h3>
            {/* In the Tricity our club hosts everything, so there are no posted plans to send people to. */}
            <p className={s.soft}>{filter === "chandigarh" ? "New dates go up every week. Follow the club below to hear first." : "People post their own plans on SyncTrip. Join one, or start yours."}</p>
            <div className={s.actions}>
              {filter !== "chandigarh" && <Link href="/explore/plans" className={ui.ghost}>See plans instead</Link>}
              {filter !== "all" && <button type="button" className={ui.ghost} onClick={() => choose("all")}>See all cities</button>}
            </div>
          </div>
        )}
      </section>

      {pastShown.length > 0 && <ClubPastEvents key={filter} events={pastShown} />}

      {clubsShown.length > 0 && (
        <section aria-labelledby="clubs-title" className={s.section}>
          <h2 id="clubs-title" className={s.h2}>{cityName ? `Clubs that host in ${cityName}` : "Clubs that host"}</h2>
          <div className={s.clubs}>
            {clubsShown.map((c) => {
              const next = upcoming.find((e) => e.clubId === c.id);
              const tags = c.categories.filter((x) => !/^(multi_activity|community_space|other)$/.test(x)).slice(0, 2);
              return (
                <Link key={c.id} href={`/share/club/${c.id}`} className={s.club}>
                  {/* eslint-disable-next-line @next/next/no-img-element -- Gumlet CDN, already sized */}
                  {c.logoUrl ? <img src={c.logoUrl} alt="" loading="lazy" /> : <i className={s.blank} aria-hidden="true">{c.name.charAt(0)}</i>}
                  <span>
                    <b>{c.name}</b>
                    {[c.city ? CITIES[c.city].name : null, ...tags.map(humanize)].filter(Boolean).join(", ")}
                    {next && <small>Next: {istDate(next.startsAt, { day: "numeric", month: "short" })}</small>}
                  </span>
                </Link>
              );
            })}
          </div>
        </section>
      )}
    </>
  );
}
