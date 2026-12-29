import React from "react";
import Link from "next/link";
import { s } from "@/components/Site/parts";
import type { ExplorePlace } from "@/lib/explorePlaces";

export function PlaceTile({ place: p }: { place: ExplorePlace }) {
  return (
    <Link href={`/location/${p.slug}`} className={s.tile}>
      {/* eslint-disable-next-line @next/next/no-img-element -- CDN, already sized */}
      {p.photo && <img src={p.photo} alt="" loading="lazy" />}
      <span><b>{p.name.replace("Andaman and Nicobar", "Andaman")}</b>{p.sights > 0 && <small>{p.sights} {p.sights === 1 ? "thing" : "things"} to see</small>}</span>
    </Link>
  );
}
