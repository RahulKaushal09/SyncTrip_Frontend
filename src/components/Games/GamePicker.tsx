"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import type { Game } from "@/data/games";
import s from "@/components/Site/Site.module.css";
import gs from "./Games.module.css";

export type GameTile = Pick<Game, "slug" | "name" | "boxArt" | "tagline" | "players" | "time">;

const NUMBERS = [3, 4, 5, 6, 7, 8, 9, 10, 12, 15];

/** "6-15+ players" fits 6 or more; "5-10 players" fits 5 to 10. */
const fits = (players: string, n: number) => {
  const [, from, to, more] = players.match(/(\d+)-(\d+)(\+?)/) ?? [];
  return !from || (n >= +from && (more === "+" || n <= +to));
};

export function GameArt({ game }: { game: GameTile }) {
  return (
    <span className={gs.art} data-dark={game.slug === "blood-on-the-clocktower"}>
      {/* eslint-disable-next-line @next/next/no-img-element -- static, already compressed */}
      {game.boxArt && <img src={game.boxArt.src} alt={game.boxArt.alt} loading="lazy" />}
    </span>
  );
}

/** Every game, with the ones that do not suit the group faded. */
export default function GamePicker({ games }: { games: GameTile[] }) {
  const [n, setN] = useState<number | null>(null);
  const ok = games.filter((g) => n === null || fits(g.players, n));
  return (
    <>
      <div className={s.pick}>
        <h3 className={s.h2}>How many of you are playing?</h3>
        <div className={s.numbers} role="group" aria-label="Number of players">
          {NUMBERS.map((x) => (
            <button key={x} type="button" aria-pressed={n === x} onClick={() => setN(n === x ? null : x)}>{x}{x === 15 ? "+" : ""}</button>
          ))}
        </div>
        <p aria-live="polite">
          {n === null ? "Tap a number to see which games suit your group."
            : `${ok.length} of ${games.length} games ${ok.length === 1 ? "works" : "work"} with ${n}${n === 15 ? " or more" : ""} players. The rest are faded.`}
        </p>
      </div>
      <div className={gs.games}>
        {games.map((g) => (
          <Link key={g.slug} href={`/games/${g.slug}`} className={gs.game} data-faded={!ok.includes(g)}>
            <GameArt game={g} />
            <span>
              <b>{g.name}</b>
              <strong>{g.players}</strong>
              <small>{g.time.replace("~", "About ")}</small>
              <small className={gs.tagline}>{g.tagline}</small>
            </span>
          </Link>
        ))}
        <Link href="/events" className={gs.alone}>
          <b>No group? Come alone.</b>
          <span>We host board games in Chandigarh Tricity and teach you the rules.</span>
          <i>See events <ArrowRight size={18} aria-hidden="true" /></i>
        </Link>
      </div>
    </>
  );
}
