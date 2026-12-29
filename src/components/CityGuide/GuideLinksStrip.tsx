import React from "react";
import Link from "next/link";
import { CITY_GUIDES } from "@/data/cityGuides";
import s from "@/components/Site/Site.module.css";

/**
 * Internal links from older content (blogs, location pages) into the city guides,
 * so link equity flows to the pages we're trying to rank. For pages in the Site look.
 */

const CITY_MATCHERS: Record<string, RegExp> = {
  chandigarh: /\b(chandigarh|mohali|panchkula|zirakpur|tricity)\b/i,
  gurgaon: /\b(gurgaon|gurugram)\b/i,
  delhi: /\b(delhi|new delhi|delhi[\s-]?ncr)\b/i,
  noida: /\b(noida|greater noida)\b/i,
};

/** Guide city slugs mentioned in a piece of text, in CITY_GUIDES order. */
export function guideCitiesIn(text: string): string[] {
  return CITY_GUIDES.map((c) => c.citySlug).filter((slug) => CITY_MATCHERS[slug]?.test(text));
}

export default function GuideLinksStrip({ citySlugs }: { citySlugs: string[] }) {
  const cities = CITY_GUIDES.filter((c) => citySlugs.includes(c.citySlug));
  return cities.map((c) => (
    <section key={c.citySlug} className={s.section} aria-labelledby={`guide-${c.citySlug}`}>
      <div>
        <h2 id={`guide-${c.citySlug}`} className={s.h2}>Things to do in {c.cityName} with people</h2>
        <p className={s.soft}>Places to go and SyncTrip plans you can join, by activity.</p>
      </div>
      <div className={s.pills}>
        <Link href={`/city/${c.citySlug}`} className={s.pill}>All of {c.cityName}</Link>
        {c.activities.slice(0, 6).map((a) => <Link key={a.slug} href={`/city/${c.citySlug}/${a.slug}`} className={s.pill}>{a.navLabel}</Link>)}
        <Link href="/friendship-app" className={s.pill}>Make friends offline</Link>
      </div>
    </section>
  ));
}
