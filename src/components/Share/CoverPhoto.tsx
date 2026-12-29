import React from "react";
import { wholePhotoUrl } from "@/utils/photoUrl";
import styles from "./EventPage.module.css";

/**
 * An event or club cover, always shown whole. Covers are 16:9; one made in
 * another shape sits in the middle of the same box over a soft copy of itself,
 * so nothing written on a poster is ever cut.
 */
export default function CoverPhoto({ src, alt }: { src: string | null; alt: string }) {
  if (!src) return null;
  const small = wholePhotoUrl(src, { w: 800 });
  const large = wholePhotoUrl(src, { w: 1280 });
  return (
    <div className={styles.cover}>
      <span className={styles.coverBack} style={{ backgroundImage: `url("${small}")` }} aria-hidden="true" />
      {/* eslint-disable-next-line @next/next/no-img-element -- remote CDN art, already sized by Gumlet */}
      <img
        src={large}
        srcSet={small === large ? undefined : `${small} 800w, ${large} 1280w`}
        sizes="(min-width: 1000px) 760px, 100vw"
        alt={alt}
        fetchPriority="high"
      />
    </div>
  );
}
