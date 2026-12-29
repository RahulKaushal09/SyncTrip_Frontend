"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { s } from "@/components/Site/parts";
import { CityChips, useCity } from "./cityChoice";
import h from "./Home.module.css";

export type OnCard = { key: string; href: string; image: string | null; /** A photo that may be trimmed. Event covers are always shown whole. */ photo?: boolean; when: string; title: string; where: string; full?: boolean };
export type CityOn = { slug: string; name: string; title: string; line: string; cards: OnCard[]; more: { href: string; label: string } };

/** What's on in the chosen city. Every city is in the HTML; the chips only choose which one shows. */
export default function WhatsOn({ cities }: { cities: CityOn[] }) {
  const { city } = useCity();
  const now = cities.find((c) => c.slug === city) ?? cities[0];
  return (
    <section id="whats-on" className={s.section} aria-labelledby="on-h">
      <div className={h.onHead}>
        <h2 id="on-h" className={h.big}>{now.title}</h2>
        <CityChips cities={cities} />
      </div>
      {cities.map((c) => (
        <div key={c.slug} className={s.section} hidden={c.slug !== now.slug}>
          <p className={s.soft}>{c.line}</p>
          <div className={h.on}>
            {c.cards.map((x) => (
              <Link key={x.key} href={x.href} className={h.onCard}>
                {/* eslint-disable-next-line @next/next/no-img-element -- CDN or local, already sized */}
                {x.image ? <img src={x.image} alt="" loading="lazy" className={x.photo ? h.fill : undefined} /> : <i className={s.blank} aria-hidden="true">{x.title.charAt(0)}</i>}
                <span>
                  <small>{x.when}</small>
                  <b>{x.title}</b>
                  <span>{x.full ? "Sold out" : x.where}</span>
                </span>
              </Link>
            ))}
          </div>
          <Link href={c.more.href} className={s.link}>{c.more.label}<ArrowRight size={18} aria-hidden="true" /></Link>
        </div>
      ))}
    </section>
  );
}
