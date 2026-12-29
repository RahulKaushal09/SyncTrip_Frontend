"use client";

import { useState } from "react";
import type { Game } from "@/data/games";
import s from "@/components/Site/Site.module.css";
import gs from "./Games.module.css";

/** Pick how many are playing and see how many of each role to deal. */
export default function RolePicker({ sides, counts }: { sides: Game["sides"]; counts: NonNullable<Game["counts"]> }) {
  const sizes = Object.keys(counts).map(Number);
  const [n, setN] = useState(sizes.includes(8) ? 8 : sizes[0]);
  const host = sides[counts[n].length];
  return (
    <section className={s.pick} aria-labelledby="roles-title">
      <h2 id="roles-title" className={s.h2}>Who gets which role?</h2>
      <div className={s.numbers} role="group" aria-label="Number of players">
        {sizes.map((x) => <button key={x} type="button" aria-pressed={n === x} onClick={() => setN(x)}>{x}</button>)}
      </div>
      <p aria-live="polite">For {n} players{host ? `, plus one person as the ${host.name}` : ""}:</p>
      <ul className={gs.roles}>
        {counts[n].map((c, i) => (
          <li key={sides[i].name} data-none={c === 0}><i>{c}</i><b>{sides[i].name}</b><span>{sides[i].text}</span></li>
        ))}
      </ul>
      {host && <span className={gs.hostNote}><b>{host.name}:</b> {host.text}</span>}
    </section>
  );
}
