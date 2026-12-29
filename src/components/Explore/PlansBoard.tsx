"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ChevronDown } from "lucide-react";
import type { AgendaItem } from "@/lib/agenda";
import { AgendaPhoto, buyLabel, rupees, s, ui } from "@/components/Site/parts";
import { redirectToStore } from "@/utils/redirectToStore";

const ALL = "All cities";
const KINDS: { key: string; label: string; kind: AgendaItem["kind"] | null }[] = [
  { key: "", label: "Everything", kind: null },
  { key: "events", label: "Hosted events", kind: "event" },
  { key: "movies", label: "Movies", kind: "movie" },
  { key: "hangouts", label: "Hangouts", kind: "hangout" },
  { key: "sports", label: "Sports", kind: "sport" },
  { key: "rides", label: "Rides", kind: "ride" },
];
const LABEL: Record<AgendaItem["kind"], string> = { event: "Hosted event", movie: "Movie", hangout: "Hangout", sport: "Sports", ride: "Ride" };

/** Starters for people who find nothing: what a plan can look like. */
const IDEAS: Record<string, string> = {
  "Movie tonight": "Movie tonight, 9 pm show. Who is in?",
  "Chai after work": "Chai at 7 today. Anyone near by?",
  "Badminton doubles": "Badminton at 7 am tomorrow. Need two more.",
  "Sunrise ride": "Sunrise bike ride on Sunday. Easy pace, breakfast after.",
};

const part = (at: string, o: Intl.DateTimeFormatOptions) => new Date(at).toLocaleDateString("en-IN", { timeZone: "Asia/Kolkata", ...o });

type Props = { items: AgendaItem[]; initialCat: string; cities: string[]; club: { href: string; name: string; logo: string | null } | null };

export default function PlansBoard({ items, initialCat, cities, club }: Props) {
  const [city, setCity] = useState(ALL);
  const [cat, setCat] = useState(KINDS.some((k) => k.key === initialCat) ? initialCat : "");
  const [idea, setIdea] = useState(Object.keys(IDEAS)[0]);

  const picked = KINDS.find((k) => k.key === cat) ?? KINDS[0];
  const shown = items.filter((x) => (city === ALL || x.city === city) && (!picked.kind || x.kind === picked.kind));
  const days: { key: string; at: string; plans: AgendaItem[] }[] = [];
  for (const x of shown) {
    const key = part(x.at, { day: "numeric", month: "short", year: "numeric" });
    const last = days[days.length - 1];
    if (last?.key === key) last.plans.push(x);
    else days.push({ key, at: x.at, plans: [x] });
  }
  // Only offer kinds that exist right now, plus the one asked for in the link.
  const kinds = KINDS.filter((k) => !k.kind || k.key === cat || items.some((x) => x.kind === k.kind));
  // In the Tricity events are hosted by our club, so nobody is asked to post a plan there.
  const hosted = city === "Chandigarh";

  return (
    <>
      <header className={s.head}>
        {/* The city menu sits beside the heading: inside it, Google reads every city name as the title. */}
        <div className={s.plansTitle}>
          <h1 className={s.h1}>Plans near you</h1>
          <span className={s.plansTitle} style={{ flexWrap: "nowrap", minWidth: 0 }}>
            <span className={s.h1} style={{ flex: "none" }} aria-hidden="true">in</span>
            <label className={s.citySelect} style={{ flex: "0 1 auto", minWidth: 0 }}>
              <select aria-label="City" value={city} onChange={(e) => setCity(e.target.value)}>
                {[ALL, ...cities].map((c) => <option key={c}>{c}</option>)}
              </select>
              <ChevronDown size={28} strokeWidth={2.4} aria-hidden="true" />
            </label>
          </span>
        </div>
        <p className={s.lead}>Movies, rides, hangouts and hosted events with people nearby. Join one, or post your own.</p>
        <div className={ui.chips} role="group" aria-label="Kind of plan">
          {kinds.map((k) => (
            <button key={k.key} type="button" className={ui.chip} aria-pressed={k.key === cat} onClick={() => setCat(k.key)}>{k.label}</button>
          ))}
        </div>
      </header>

      <div className={s.split}>
        <div className={s.days}>
          {days.map((d) => (
            <section key={d.key} className={s.day} aria-label={part(d.at, { weekday: "long", day: "numeric", month: "long" })}>
              <div className={s.dayDate}><b>{part(d.at, { day: "numeric" })}</b><span>{part(d.at, { month: "short" })}, {part(d.at, { weekday: "short" })}</span></div>
              <div className={s.dayPlans}>
                {d.plans.map((x) => (
                  <article key={x.id} className={s.plan}>
                    <AgendaPhoto item={x} />
                    <div className={s.planText}>
                      <small>{LABEL[x.kind]}</small>
                      <h2 className={s.h3}><Link href={x.href} className={s.plain}>{x.title}</Link></h2>
                      <p className={s.soft}>{x.where}</p>
                    </div>
                    <div className={s.planBuy}>
                      {x.full ? <span className={s.full}>Full</span> : (
                        <>
                          <Link href={x.href} className={`${s.cta} ${s.small}`} aria-label={`${buyLabel(x)}: ${x.title}`}>{buyLabel(x)}</Link>
                          {x.wasPrice ? <s aria-label={`Usually ${rupees(x.wasPrice)}`}>{rupees(x.wasPrice)}</s> : null}
                        </>
                      )}
                    </div>
                  </article>
                ))}
              </div>
            </section>
          ))}
          {!days.length && (
            <div className={s.panel}>
              <h2 className={s.h2}>No {picked.kind ? picked.label.toLowerCase() : "plans"} in {city === ALL ? "any city" : city} right now.</h2>
              {(city !== ALL || cat) && <button type="button" className={ui.ghost} onClick={() => { setCity(ALL); setCat(""); }}>Show everything</button>}
            </div>
          )}
        </div>

        <aside className={`${s.aside} ${s.panel}`}>
          {hosted ? (
            <>
              {/* eslint-disable-next-line @next/next/no-img-element -- CDN, already sized */}
              {club?.logo && <img src={club.logo} alt="" />}
              <h2 className={s.h2}>In Chandigarh, we host.</h2>
              <p className={s.soft}>{club?.name ?? "SyncTrip"} runs these events. Come alone and we seat you with a group.</p>
              <Link href={club?.href ?? "/events"} className={ui.ghost}>{club ? "View the club" : "See events"}</Link>
            </>
          ) : (
            <>
              <h2 className={s.h2}>Nothing that fits? Post your own.</h2>
              <div className={s.pills} role="group" aria-label="Plan ideas">
                {Object.keys(IDEAS).map((k) => <button key={k} type="button" className={ui.chip} aria-pressed={k === idea} onClick={() => setIdea(k)}>{k}</button>)}
              </div>
              <p className={s.bubble} aria-live="polite">{IDEAS[idea]}</p>
              <button type="button" className={s.cta} onClick={() => redirectToStore({ campaign: "plans", term: "explore/plans", content: "post_plan" })}>Post it in the app</button>
              <p className={s.fine}>Free to post. You choose who joins.</p>
            </>
          )}
        </aside>
      </div>
    </>
  );
}
