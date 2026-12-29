"use client";

import { useEffect, useRef } from "react";
import { Play } from "lucide-react";
import styles from "./PhotoThumbs.module.css";

export type PhotoThumb = { src: string | null; video?: boolean };

/** The row of small photos under a full screen one: tap any to jump to it. The open one stays in the middle. */
export default function PhotoThumbs({ items, at, onPick }: { items: PhotoThumb[]; at: number; onPick: (i: number) => void }) {
  const row = useRef<HTMLDivElement>(null);
  const placed = useRef(false);

  useEffect(() => {
    const el = row.current;
    const on = el?.children[at] as HTMLElement | undefined;
    if (!el || !on) return;
    const calm = !placed.current || window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollTo({ left: on.offsetLeft - (el.clientWidth - on.offsetWidth) / 2, behavior: calm ? "auto" : "smooth" });
    placed.current = true;
  }, [at]);

  return (
    <div ref={row} className={styles.row} role="group" aria-label="Pick a photo">
      {items.map((t, i) => (
        <button key={i} type="button" className={styles.thumb} aria-label={`${t.video ? "Video" : "Photo"} ${i + 1} of ${items.length}`} aria-current={i === at || undefined} onClick={() => onPick(i)}>
          {/* eslint-disable-next-line @next/next/no-img-element -- already cut small by the CDN */}
          {t.src && <img src={t.src} alt="" loading="lazy" />}
          {t.video && <Play size={18} fill="currentColor" aria-hidden="true" />}
        </button>
      ))}
    </div>
  );
}
