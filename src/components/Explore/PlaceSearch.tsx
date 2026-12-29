"use client";

import React, { useRef, useState } from "react";
import Link from "next/link";
import { MapPin, Search } from "lucide-react";
import { s } from "@/components/Site/parts";
import x from "./Places.module.css";

type Name = [name: string, slug: string, where: string];

/** Accents and spaces never stop a match: "mcleod ganj" finds Mcleodganj. */
const plain = (t: string) => t.toLowerCase().normalize("NFD").replace(/[^a-z0-9]/g, "");

export default function PlaceSearch() {
  const [q, setQ] = useState("");
  const [names, setNames] = useState<Name[] | null>(null);
  const [failed, setFailed] = useState(false);
  const asked = useRef(false);
  const box = useRef<HTMLFormElement>(null);

  const load = async () => {
    if (asked.current) return;
    asked.current = true;
    try {
      const res = await fetch("/explore/names");
      if (!res.ok) throw new Error(String(res.status));
      setNames(await res.json());
      setFailed(false);
    } catch {
      asked.current = false; // the next key press tries again
      setFailed(true);
    }
  };

  const term = plain(q);
  const found = !term || !names ? [] : names
    .map((n) => ({ n, name: plain(n[0]), where: plain(n[2]) }))
    .filter((y) => y.name.includes(term) || (term.length > 2 && y.where.startsWith(term)))
    .sort((a, b) => Number(b.name.startsWith(term)) - Number(a.name.startsWith(term)) || Number(b.name.includes(term)) - Number(a.name.includes(term)))
    .slice(0, 6).map((y) => y.n);

  /** Up and down arrows move through the results. */
  const move = (e: React.KeyboardEvent) => {
    if (e.key === "Escape") { setQ(""); box.current?.querySelector("input")?.focus(); return; }
    if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
    const stops = [...(box.current?.querySelectorAll<HTMLElement>("input, a") || [])];
    const next = stops[stops.indexOf(document.activeElement as HTMLElement) + (e.key === "ArrowDown" ? 1 : -1)];
    if (next) { e.preventDefault(); next.focus(); }
  };

  return (
    <form ref={box} role="search" className={x.search} onKeyDown={move} onSubmit={(e) => { e.preventDefault(); box.current?.querySelector("a")?.click(); }}>
      <label className={x.searchBox}>
        <Search size={22} aria-hidden="true" />
        <span className={x.hidden}>Search a place</span>
        <input type="search" value={q} placeholder="Search Manali, Goa, Spiti..." autoComplete="off" enterKeyHint="search" onFocus={load} onChange={(e) => { setQ(e.target.value); load(); }} />
      </label>
      {found.length > 0 && (
        <ul className={x.found}>
          {found.map(([name, slug, where]) => (
            <li key={slug}><Link href={`/location/${slug}`}><MapPin size={20} aria-hidden="true" /><b>{name}</b><span>{where}</span></Link></li>
          ))}
        </ul>
      )}
      <p role="status" className={`${s.soft} ${x.searchNote}`}>
        {term.length > 1 && names && !found.length ? "No place by that name. Check the spelling, or pick a state below."
          : term && failed ? "Search isn't loading. Check your connection, or pick a state below." : ""}
      </p>
    </form>
  );
}
