"use client";

import React, { useState } from "react";
import Link from "next/link";
import { BadgeCheck, Clock, IndianRupee, MapPin } from "lucide-react";
import type { StoreTrack } from "@/lib/storeLinks";
import type { GuideVenue } from "@/lib/cityGuideApi";
import { photoUrl } from "@/utils/photoUrl";
import { s, ui } from "@/components/Site/parts";
import PlanSheet from "./PlanSheet";
import { bestFor } from "./labels";

const AREA_ORDER = [
  "Chandigarh", "Mohali", "Zirakpur", "Panchkula", "Himachal",
  "Cyber City & DLF", "Golf Course Road", "Sohna Road & Golf Course Ext", "Old Gurgaon & Sector 29", "New Gurgaon", "Day trips",
];
const rank = (a: string) => { const i = AREA_ORDER.indexOf(a); return i < 0 ? 99 : i; };

/** "Go with people" button with its steps, for one venue. */
export function GoWithPeople({ venue, cityName, track, small }: { venue: GuideVenue; cityName: string; track: StoreTrack; small?: boolean }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" className={`${s.cta} ${small ? s.small : ""}`} aria-label={`Go to ${venue.name} with people`} onClick={() => setOpen(true)}>Go with people</button>
      {open && <PlanSheet venue={venue} cityName={cityName} track={track} onClose={() => setOpen(false)} />}
    </>
  );
}

const Directions = ({ venue }: { venue: GuideVenue }) =>
  venue.mapsUrl ? <a className={s.link} href={venue.mapsUrl} target="_blank" rel="noopener noreferrer nofollow" aria-label={`Directions to ${venue.name}`}>Directions</a> : null;

/**
 * Places for one activity. The area chips only hide rows, so every place is in the HTML.
 * The first place gets the big card.
 */
export default function VenueList({ venues, cityName, track, canPost }: { venues: GuideVenue[]; cityName: string; track: StoreTrack; /** False in the Tricity, where our club hosts and people do not post plans. */ canPost: boolean }) {
  const [area, setArea] = useState("");
  const areaOf = (v: GuideVenue) => v.area || cityName;
  const areas = [...new Set(venues.map(areaOf))].sort((a, b) => rank(a) - rank(b));
  const off = (v: GuideVenue) => !!area && areaOf(v) !== area;
  const [top, ...rest] = venues;
  if (!top) return <p className={s.soft}>We&apos;re adding places for this guide. Check back soon.</p>;

  return (
    <>
      {areas.length > 1 && (
        <div className={ui.chips} role="group" aria-label="Area">
          {["", ...areas].map((a) => <button key={a} type="button" className={ui.chip} aria-pressed={a === area} onClick={() => setArea(a)}>{a || "All areas"}</button>)}
        </div>
      )}
      <article className={`${s.topVenue} ${top.photos[0] ? "" : s.noPhoto}`} hidden={off(top)} id={`venue-${top.slug}`}>
        {/* eslint-disable-next-line @next/next/no-img-element -- CDN, sized here */}
        {top.photos[0] && <img src={photoUrl(top.photos[0].src, 960, 600)} alt={top.photos[0].alt || top.name} />}
        <div>
          {top.syncTripHosted && <span className={s.hosted}><BadgeCheck size={20} aria-hidden="true" />SyncTrip has hosted here</span>}
          <h2 className={s.h2}><Link href={`/places/${top.slug}`} className={s.plain}>{top.name}</Link></h2>
          {top.description && <p className={s.soft}>{top.description}</p>}
          <span className={s.fact}><MapPin size={20} aria-hidden="true" />{[top.locality, top.area].filter(Boolean).join(", ")}</span>
          {top.hours && <span className={s.fact}><Clock size={20} aria-hidden="true" />{top.hours}</span>}
          {top.priceNote && <span className={s.fact}><IndianRupee size={20} aria-hidden="true" />{top.priceNote}</span>}
          {top.bestFor.length > 0 && <span className={s.soft}>Good for {bestFor(top)}</span>}
          <div className={s.actions}>{canPost ? <GoWithPeople venue={top} cityName={cityName} track={track} /> : <Link href={`/places/${top.slug}`} className={ui.ghost}>See details</Link>}<Directions venue={top} /></div>
        </div>
      </article>
      {rest.length > 0 && (
        <div className={s.lines}>
          {rest.map((v) => (
            <article key={v.id} className={s.venue} hidden={off(v)} id={`venue-${v.slug}`}>
              {v.photos[0]
                // eslint-disable-next-line @next/next/no-img-element -- CDN, sized here
                ? <img src={photoUrl(v.photos[0].src, 480, 360)} alt={v.photos[0].alt || v.name} loading="lazy" />
                : <i className={s.blank} aria-hidden="true">{v.name.charAt(0)}</i>}
              <div className={s.venueText}>
                <h3 className={s.h3}><Link href={`/places/${v.slug}`} className={s.plain} prefetch={false}>{v.name}</Link></h3>
                <span className={s.soft}>{[v.locality, v.area].filter(Boolean).join(", ")}</span>
                {v.description && <span className={`${s.soft} ${s.clamp}`}>{v.description}</span>}
                {(v.hours || v.priceNote) && <span className={s.soft}>{[v.hours, v.priceNote].filter(Boolean).join(", ")}</span>}
                {v.bestFor.length > 0 && <span className={s.good}>Good for {bestFor(v)}</span>}
              </div>
              <div className={s.venueActs}>{canPost ? <GoWithPeople venue={v} cityName={cityName} track={track} small /> : <Link href={`/places/${v.slug}`} className={ui.ghost} prefetch={false} aria-label={`Details of ${v.name}`}>Details</Link>}<Directions venue={v} /></div>
            </article>
          ))}
        </div>
      )}
    </>
  );
}
