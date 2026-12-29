"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Images, X } from "lucide-react";
import { photoUrl } from "@/lib/locationPage";
import PhotoThumbs from "@/components/common/PhotoThumbs";
import styles from "./LocationGuide.module.css";

/** Photos: one large and two small, all of them in a full-screen viewer. */
export default function GuideGallery({ photos, name }: { photos: string[]; name: string }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState<number | null>(null);
  const shown = photos.slice(0, photos.length >= 3 ? 3 : photos.length);
  const step = (by: number) => setOpen((i) => (i === null ? i : (i + by + photos.length) % photos.length));

  useEffect(() => {
    const d = dialog.current;
    if (!d) return;
    if (open !== null && !d.open) d.showModal();
    if (open === null && d.open) d.close();
  }, [open]);

  if (!photos.length) return null;
  return (
    <div className={styles.galleryWrap}>
      <div className={styles.gallery} data-count={shown.length}>
        {shown.map((src, i) => (
          <button key={src} type="button" className={styles.galleryItem} onClick={() => setOpen(i)} aria-label={`Open photo ${i + 1} of ${name}`}>
            {/* Cut to size by the photo CDN; the first one is the largest thing on screen. */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={photoUrl(src, 800, 600)}
              srcSet={src.includes("gumlet.io") ? `${photoUrl(src, 480, 360)} 480w, ${photoUrl(src, 800, 600)} 800w, ${photoUrl(src, 1200, 900)} 1200w` : undefined}
              sizes={i === 0 ? "(max-width: 767px) 100vw, 740px" : "(max-width: 767px) 50vw, 370px"}
              alt={i === 0 ? name : `${name}, photo ${i + 1}`}
              loading={i === 0 ? "eager" : "lazy"}
              fetchPriority={i === 0 ? "high" : "auto"}
            />
          </button>
        ))}
      </div>
      {photos.length > 1 && (
        <button type="button" className={styles.allPhotos} onClick={() => setOpen(0)}>
          <Images size={16} aria-hidden /> {photos.length} photos
        </button>
      )}
      <dialog
        ref={dialog}
        className={styles.viewer}
        data-many={photos.length > 1 || undefined}
        aria-label={`Photos of ${name}`}
        onClose={() => setOpen(null)}
        onKeyDown={(e) => { if (e.key === "ArrowRight") step(1); if (e.key === "ArrowLeft") step(-1); }}
      >
        {open !== null && (
          <>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={photos[open].includes("gumlet.io") ? `${photos[open].split("?")[0]}?w=1600&q=80&format=auto` : photos[open]} alt={`${name}, photo ${open + 1}`} />
            <button type="button" className={styles.viewerClose} onClick={() => setOpen(null)} aria-label="Close photos"><X size={22} /></button>
            {photos.length > 1 && (
              <>
                <button type="button" className={styles.viewerPrev} onClick={() => step(-1)} aria-label="Previous photo"><ChevronLeft size={26} /></button>
                <button type="button" className={styles.viewerNext} onClick={() => step(1)} aria-label="Next photo"><ChevronRight size={26} /></button>
              </>
            )}
            {photos.length > 1 && <PhotoThumbs items={photos.map((p) => ({ src: photoUrl(p, 120, 120) }))} at={open} onPick={setOpen} />}
            <p className={styles.viewerCount}>{open + 1} of {photos.length}</p>
          </>
        )}
      </dialog>
    </div>
  );
}
