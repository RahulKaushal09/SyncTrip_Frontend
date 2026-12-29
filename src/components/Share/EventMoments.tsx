"use client";

import React, { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Play, X } from "lucide-react";
import type { EventMoment } from "@/utils/club.api.utils";
import { photoUrl, wholePhotoUrl } from "@/utils/photoUrl";
import PhotoThumbs from "@/components/common/PhotoThumbs";
import styles from "./EventPage.module.css";

/** How many sit in the strip; the rest open from "See all". */
const IN_STRIP = 8;

const thumb = (m: EventMoment) =>
  m.type === "youtube"
    ? `https://i.ytimg.com/vi/${m.youtubeId}/hqdefault.jpg`
    : m.type === "video"
      ? m.thumbnailUrl
      : wholePhotoUrl(m.url, { h: 520 });

function Big({ m, alt }: { m: EventMoment; alt: string }) {
  if (m.type === "image") {
    // eslint-disable-next-line @next/next/no-img-element -- remote CDN art, already sized by Gumlet
    return <img src={wholePhotoUrl(m.url, { h: 1080 })} alt={alt} />;
  }
  // Gumlet's own player works in every browser; the raw stream does not.
  const asset = m.url.match(/([0-9a-f]{24})\/[^/]*\.m3u8/i)?.[1];
  const frame = m.type === "youtube"
    ? `https://www.youtube-nocookie.com/embed/${m.youtubeId}?autoplay=1&rel=0`
    : asset ? `https://play.gumlet.io/embed/${asset}?autoplay=true` : null;
  return frame ? (
    <iframe
      src={frame}
      title={alt}
      className={m.portrait ? styles.framePortrait : styles.frameWide}
      allow="autoplay; encrypted-media; fullscreen; picture-in-picture"
      allowFullScreen
    />
  ) : (
    <video src={m.url} poster={m.thumbnailUrl ?? undefined} controls autoPlay playsInline />
  );
}

export default function EventMoments({ moments, title }: { moments: EventMoment[]; title: string }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState<number | null>(null);
  const n = moments.length;
  const step = (d: number) => setOpen((i) => (i == null ? i : (i + d + n) % n));

  useEffect(() => {
    const el = dialog.current;
    if (!el) return;
    if (open != null && !el.open) el.showModal();
    document.body.style.overflow = open != null ? "hidden" : "";
    return () => { document.body.style.overflow = ""; };
  }, [open]);

  if (!n) return null;
  const small = moments.map((m) => ({ src: m.type === "image" ? photoUrl(m.url, 120, 120) : m.type === "youtube" ? `https://i.ytimg.com/vi/${m.youtubeId}/default.jpg` : m.thumbnailUrl ? photoUrl(m.thumbnailUrl, 120, 120) : null, video: m.type !== "image" }));
  const onlyPhotos = moments.every((m) => m.type === "image");
  const alt = (m: EventMoment, i: number) => m.caption || `${title}, ${i + 1} of ${n}`;

  return (
    <section className={styles.section} aria-labelledby="moments-title">
      <div className={styles.headRow}>
        <h2 id="moments-title" className={styles.h2}>{title}</h2>
        {n > 3 && (
          <button type="button" className={`${styles.ghost} ${styles.seeAll}`} onClick={() => setOpen(0)}>
            See all {n}{onlyPhotos ? " photos" : ""}
          </button>
        )}
      </div>
      <div className={styles.strip}>
        {moments.slice(0, IN_STRIP).map((m, i) => {
          const src = thumb(m);
          return (
            <button key={m.id} type="button" className={styles.shot} onClick={() => setOpen(i)} aria-label={`Open ${alt(m, i)}`}>
              {/* eslint-disable-next-line @next/next/no-img-element -- remote CDN art, already sized */}
              {src ? <img src={src} alt="" loading="lazy" /> : <span className={styles.shotBlank} />}
              {m.type !== "image" && <span className={styles.play}><Play size={22} fill="currentColor" aria-hidden="true" /></span>}
            </button>
          );
        })}
      </div>

      <dialog
        ref={dialog}
        className={styles.viewer}
        data-many={n > 1 || undefined}
        aria-label={title}
        onClose={() => setOpen(null)}
        onClick={(e) => { if (e.target === e.currentTarget) dialog.current?.close(); }}
        onKeyDown={(e) => {
          if (e.key === "ArrowRight") step(1);
          if (e.key === "ArrowLeft") step(-1);
        }}
      >
        {open != null && (
          <>
            <Big key={moments[open].id} m={moments[open]} alt={alt(moments[open], open)} />
            <button type="button" className={`${styles.round} ${styles.close}`} onClick={() => dialog.current?.close()} aria-label="Close">
              <X size={22} aria-hidden="true" />
            </button>
            {n > 1 && (
              <div className={styles.viewerNav}>
                <button type="button" className={styles.round} onClick={() => step(-1)} aria-label="Previous"><ChevronLeft size={24} aria-hidden="true" /></button>
                <span>{open + 1} of {n}</span>
                <button type="button" className={styles.round} onClick={() => step(1)} aria-label="Next"><ChevronRight size={24} aria-hidden="true" /></button>
              </div>
            )}
            {n > 1 && <PhotoThumbs items={small} at={open} onPick={setOpen} />}
          </>
        )}
      </dialog>
    </section>
  );
}
