"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowRight, ChevronDown } from "lucide-react";
import { s } from "@/components/Site/parts";
import type { NearCity, NearPlace } from "@/lib/explorePlaces";
import x from "./Places.module.css";

const TIMES = ["a day", "a weekend", "a long weekend", "a week"];

function Pick({ label, value, options, onChange }: { label: string; value: string; options: string[]; onChange: (v: string) => void }) {
  return (
    <span className={x.pick}>
      <span className={x.pickSize} aria-hidden="true">{value}</span>
      <select aria-label={label} value={value} onChange={(e) => onChange(e.target.value)}>{options.map((o) => <option key={o}>{o}</option>)}</select>
      <ChevronDown size={26} strokeWidth={2.4} aria-hidden="true" />
    </span>
  );
}

const label = (h: number, km: number) => {
  if (h > 14) return `${(Math.round(km / 10) * 10).toLocaleString("en-IN")} km`;
  const n = h < 5 ? Math.max(1, Math.round(h * 2) / 2) : Math.round(h);
  return `${n} ${n === 1 ? "hr" : "hrs"}`;
};

/** "I am in Chandigarh and I have a weekend": places people go from there, nearest first. */
export default function NearYou({ places, cities }: { places: NearPlace[]; cities: NearCity[] }) {
  const [city, setCity] = useState("Chandigarh");
  const [time, setTime] = useState(TIMES[1]);
  const from = cities.find((c) => c.name === city) || cities[0];
  const stops = from.times[TIMES.indexOf(time)];
  return (
    <section className={s.section} aria-label="Places near you">
      <h2 className={x.ask}>
        <span>I am in</span><Pick label="Your city" value={from.name} options={cities.map((c) => c.name)} onChange={setCity} />
        <span>and I have</span><Pick label="Time you have" value={time} options={TIMES} onChange={setTime} />
      </h2>
      <div className={x.road} data-few={stops.length < 3}>
        {stops.map(([i, hours, km]) => {
          const d = places[i];
          return (
            <Link key={d.href} href={d.href} className={x.stop}>
              <span className={x.time}>{label(hours, km)}</span>
              <i className={x.dot} aria-hidden="true" />
              {/* eslint-disable-next-line @next/next/no-img-element -- CDN, already sized */}
              {d.photo ? <img key={d.photo} src={d.photo} alt="" /> : <i className={`${s.blank} ${x.noPhoto}`} aria-hidden="true">{d.name.charAt(0)}</i>}
              <span className={x.stopText}><b>{d.name}</b><span>{[d.state !== d.name && d.state, hours <= 14 && `${km}\u00a0km`].filter(Boolean).join(", ")}</span></span>
            </Link>
          );
        })}
      </div>
      <p className={x.under}>
        {/* In the Tricity SyncTrip also hosts its own events. */}
        {from.name === "Chandigarh" && <>Staying in Chandigarh? SyncTrip hosts events here. <Link href="/events" className={s.link}>See what&apos;s coming up<ArrowRight size={18} aria-hidden="true" /></Link></>}
        <span>{time === "a week" ? "Distances are by road, one way." : "Rough driving times, one way. Check the road before you leave, the hills change them."} City not listed? Pick the nearest one. A trip can start from anywhere.</span>
      </p>
    </section>
  );
}
