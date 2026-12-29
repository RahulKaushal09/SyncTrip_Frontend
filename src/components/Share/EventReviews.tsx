"use client";

import React, { useRef } from "react";
import { Star, X } from "lucide-react";
import type { EventProof, EventReview } from "@/utils/club.api.utils";
import { formatDayMonth, ratingText } from "./shareFormat";
import styles from "./EventPage.module.css";

function Stars({ value, size = 18 }: { value: number; size?: number }) {
  return (
    <span className={styles.stars} role="img" aria-label={`${ratingText(value)} out of 5`}>
      {[1, 2, 3, 4, 5].map((i) => (
        <Star key={i} size={size} aria-hidden="true" className={i <= Math.round(value) ? styles.starOn : styles.starOff} />
      ))}
    </span>
  );
}

function Who({ r }: { r: EventReview }) {
  const day = formatDayMonth(r.eventDate);
  return (
    <div className={styles.who}>
      {r.avatarUrl ? (
        // eslint-disable-next-line @next/next/no-img-element -- Gumlet CDN, already sized
        <img src={r.avatarUrl} alt="" loading="lazy" />
      ) : (
        <span aria-hidden="true">{r.name.charAt(0).toUpperCase()}</span>
      )}
      <div>
        <b>{r.name}</b>
        {day && <small>Came on {day}</small>}
      </div>
    </div>
  );
}

/** Split a review into a line big enough to headline and whatever follows it. */
function headline(comment: string): { quote: string; rest: string } | null {
  const text = comment.replace(/\s+/g, " ").trim();
  const first = text.match(/^.+?[.!?]+(?=\s|$)/)?.[0] ?? text;
  if (first.length < 30 || first.length > 130) return null;
  return { quote: first, rest: text.slice(first.length).trim() };
}

export default function EventReviews({ proof }: { proof: EventProof }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const { reviews, rating, scope } = proof;
  if (!reviews.length && !rating) return null;

  // The big quote: the first top review that has a line short enough to headline.
  const lead = reviews.find((r) => r.rating >= 5 && headline(r.comment));
  const quote = lead ? headline(lead.comment) : null;
  // Reviews that say something come before "It was fun".
  const says = (r: EventReview) => (r.comment.length >= 40 ? 0 : 1);
  const rest = reviews.filter((r) => r !== lead).sort((x, y) => says(x) - says(y));
  const shown = rest.slice(0, lead ? 2 : 3);
  const of = scope === "series" ? "this event" : "this club";

  return (
    <section id="reviews" className={styles.reviews} aria-label="Reviews">
      {rating ? (
        <div className={styles.score}>
          <span className={styles.scoreValue}>{ratingText(rating.average)}</span>
          <div>
            <Stars value={rating.average} size={20} />
            <h2 className={styles.scoreLabel}>{rating.count} review{rating.count === 1 ? "" : "s"} of {of}</h2>
          </div>
        </div>
      ) : (
        <h2 className={styles.h2}>What guests said</h2>
      )}

      {lead && quote && (
        <figure className={styles.lead}>
          <blockquote>&quot;{quote.quote}&quot;</blockquote>
          {quote.rest && <p>{quote.rest}</p>}
          <Who r={lead} />
        </figure>
      )}

      {shown.length > 0 && (
        <div className={styles.reviewGrid}>
          {shown.map((r) => (
            <div key={r.id} className={styles.review}>
              <p className={styles.clamp}>{r.comment}</p>
              <Who r={r} />
            </div>
          ))}
        </div>
      )}

      {rest.length > shown.length && (
        <button type="button" className={`${styles.ghost} ${styles.moreReviews}`} onClick={() => dialog.current?.showModal()}>
          Read more reviews
        </button>
      )}

      <dialog
        ref={dialog}
        className={styles.sheet}
        aria-label="Reviews"
        onClick={(e) => { if (e.target === e.currentTarget) dialog.current?.close(); }}
      >
        <div className={styles.sheetHead}>
          <h2 className={styles.h2}>Reviews of {of}</h2>
          <button type="button" className={styles.round} onClick={() => dialog.current?.close()} aria-label="Close"><X size={20} aria-hidden="true" /></button>
        </div>
        <ul className={styles.sheetList}>
          {reviews.map((r) => (
            <li key={r.id}>
              <div className={styles.sheetTop}><Who r={r} /><Stars value={r.rating} size={15} /></div>
              <p>{r.comment}</p>
            </li>
          ))}
        </ul>
      </dialog>
    </section>
  );
}
