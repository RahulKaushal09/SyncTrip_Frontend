"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Mosaic, s } from "@/components/Site/parts";
import { CityChips, useCity } from "@/components/Home/cityChoice";
import h from "@/components/Home/Home.module.css";

export type CityIdea = {
  slug: string;
  name: string;
  total: number;
  tiles: { href: string; title: string; note: string; image: string }[];
  popular: { slug: string; name: string; where: string; photo: string | null }[];
};

/** Things to do and popular places by city. Every city is in the HTML; the chips only choose which one shows. */
export default function CityIdeas({ cities }: { cities: CityIdea[] }) {
  const { city } = useCity();
  return (
    <section id="guides" className={s.section} aria-labelledby="vibes">
      <div className={s.head}>
        <h2 id="vibes" className={h.big}>Things to do with friends near you</h2>
        <CityChips cities={cities} />
      </div>
      {cities.map((c) => (
        <div key={c.slug} className={s.section} hidden={c.slug !== city}>
          <Mosaic tiles={c.tiles} />
          <Link href={`/city/${c.slug}`} className={s.link}>{c.total ? `See all ${c.total} places in ${c.name}` : `Everything in ${c.name}`}<ArrowRight size={18} aria-hidden="true" /></Link>
          {c.popular.length > 0 && (
            <>
              <h3 className={h.popularTitle}>Popular places in {c.name}</h3>
              <div className={h.popular}>
                {c.popular.map((p) => (
                  <Link key={p.slug} href={`/places/${p.slug}`} className={h.place}>
                    {/* eslint-disable-next-line @next/next/no-img-element -- CDN, already sized */}
                    {p.photo ? <img src={p.photo} alt="" loading="lazy" /> : <i className={s.blank} aria-hidden="true">{p.name.charAt(0)}</i>}
                    <b>{p.name}</b>
                    <span>{p.where}</span>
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
