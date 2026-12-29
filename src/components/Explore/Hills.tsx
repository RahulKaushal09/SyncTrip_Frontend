"use client";

import React, { useState } from "react";
import { MoreLink, s, ui } from "@/components/Site/parts";
import type { ExplorePlace } from "@/lib/explorePlaces";
import { PlaceTile } from "./PlaceTile";
import x from "./Places.module.css";

/** Both states are in the HTML; the chips choose which one shows. */
export default function Hills({ states }: { states: { state: string; href: string; total: number; places: ExplorePlace[] }[] }) {
  const [state, setState] = useState(states[0].state);
  return (
    <section id="hills" className={s.section} aria-labelledby="hills-title">
      <h2 id="hills-title" className={s.h2}>Head for the hills</h2>
      <div className={ui.chips} role="group" aria-label="State">
        {states.map((h) => <button key={h.state} type="button" className={ui.chip} aria-pressed={h.state === state} onClick={() => setState(h.state)}>{h.state}</button>)}
      </div>
      {states.map((h) => (
        <div key={h.state} className={s.section} hidden={h.state !== state}>
          <div className={x.tiles}>{h.places.map((p) => <PlaceTile key={p.slug} place={p} />)}</div>
          <MoreLink href={h.href}>See all {h.total} in {h.state}</MoreLink>
        </div>
      ))}
    </section>
  );
}
