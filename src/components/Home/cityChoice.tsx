"use client";

import React, { createContext, useContext, useState } from "react";
import { ui } from "@/components/Site/parts";

const Choice = createContext<{ city: string; pick: (slug: string) => void }>({ city: "", pick: () => {} });

/** One chosen city for the whole page, so "What's on" and the place lists always agree. */
export function CityChoice({ first, children }: { first: string; children: React.ReactNode }) {
  const [city, pick] = useState(first);
  return <Choice.Provider value={{ city, pick }}>{children}</Choice.Provider>;
}

export const useCity = () => useContext(Choice);

export function CityChips({ cities }: { cities: { slug: string; name: string }[] }) {
  const { city, pick } = useCity();
  return (
    <div className={ui.chips} role="group" aria-label="City">
      {cities.map((c) => <button key={c.slug} type="button" className={ui.chip} aria-pressed={c.slug === city} onClick={() => pick(c.slug)}>{c.name}</button>)}
    </div>
  );
}
