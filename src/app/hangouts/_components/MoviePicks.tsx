"use client";

/**
 * "Now showing" (movies.synctrip.in). Plans are fixed now: each poster lists its booking dates and
 * a date opens its own page (/date/<id>) to book. No movie voting any more.
 */
import { portrait, type Movie, type Slot } from "../_lib/api";
import { movieDateHref } from "../_lib/links";

/** The dates (still bookable first) that show this movie. */
function datesFor(m: Movie, slots: Slot[]) {
  const key = m.title.trim().toLowerCase();
  return slots.filter((s) => s.movie && (s.movie.movieId === m.id || s.movie.name.trim().toLowerCase() === key));
}

export function ShowingRail({ movies, slots }: { movies: Movie[]; slots: Slot[] }) {
  if (!movies.length) {
    return <p className="rail-empty">Movies will show up here as soon as they&apos;re live in the SyncTrip app.</p>;
  }
  // Movies with a date to book come first.
  const rows = movies.map((m) => ({ m, dates: datesFor(m, slots) })).sort((a, b) => (b.dates.length > 0 ? 1 : 0) - (a.dates.length > 0 ? 1 : 0));
  return (
    <div className="rail">
      {rows.map(({ m, dates }) => {
        const next = dates.find((d) => !d.full);
        const Tag = next ? "a" : "div";
        return (
          <Tag key={m.id} className={`movie${next ? " bookable" : ""}`} {...(next ? { href: movieDateHref(next.id) } : {})}>
            <div className="art">
              <img loading="lazy" src={portrait(m.image, 360, 480)} alt={m.title} />
              {next && <span className="date-tag">{next.label.split(" · ")[0]}</span>}
            </div>
            <p>{m.title}</p>
            {dates.length ? (
              <span className="dates">
                {dates.slice(0, 2).map((d) => <small key={d.id} className={d.full ? "full" : ""}>{d.full ? `${d.label} · Full` : d.label}</small>)}
                {dates.length > 2 && <small>+{dates.length - 2} more</small>}
              </span>
            ) : <small>Dates coming soon</small>}
          </Tag>
        );
      })}
    </div>
  );
}
