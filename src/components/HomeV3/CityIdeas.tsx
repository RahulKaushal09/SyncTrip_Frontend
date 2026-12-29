"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Mosaic, s, ui } from "@/components/Site/parts";

export type CityIdea = {
  slug: string;
  name: string;
  total: number;
  tiles: { href: string; title: string; note: string; image: string }[];
  popular: { slug: string; name: string; where: string; photo: string | null }[];
};

/** "Things to do near you" by city. Every city is in the HTML; the chips only choose which one shows. */
export default function CityIdeas({ cities }: { cities: CityIdea[] }) {
  const [city, setCity] = useState(cities[0]?.slug);
  return (
    <section id="guides" className={s.section} aria-labelledby="vibes">
      <div className={s.head}>
        <h2 id="vibes" className={s.h2} style={{ fontSize: "clamp(32px, 4vw, 46px)" }}>Things to do with friends near you</h2>
        <p className={s.lead}>The best places in your city for each plan, and the SyncTrip plans happening there this week.</p>
        <div className={ui.chips} role="group" aria-label="City">
          {cities.map((c) => <button key={c.slug} type="button" className={ui.chip} aria-pressed={c.slug === city} onClick={() => setCity(c.slug)}>{c.name}</button>)}
        </div>
      </div>
      {cities.map((c) => (
        <div key={c.slug} className={s.section} hidden={c.slug !== city}>
          <Mosaic tiles={c.tiles} />
          <Link href={`/city/${c.slug}`} className={s.link}>{c.total ? `See all ${c.total} places in ${c.name}` : `Everything in ${c.name}`}<ArrowRight size={18} aria-hidden="true" /></Link>
          {c.popular.length > 0 && (
            <>
              <h3 className={s.h2} style={{ marginTop: 24 }}>Popular in {c.name}</h3>
              <div className={s.four}>
                {c.popular.map((p) => (
                  <Link key={p.slug} href={`/places/${p.slug}`} className={s.nextCard}>
                    {/* eslint-disable-next-line @next/next/no-img-element -- CDN, already sized */}
                    {p.photo ? <img src={p.photo} alt="" loading="lazy" /> : <i className={s.blank} aria-hidden="true">{p.name.charAt(0)}</i>}
                    <span><b>{p.name}</b><small>{p.where}</small></span>
                  </Link>
                ))}
              </div>
            </>
          )}
        </div>
      ))}
    </section>
  );
}
