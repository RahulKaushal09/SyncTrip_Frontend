export type Category = "movies" | "hangouts" | "events" | "sports";

const PATHS: Record<Category, string> = {
  movies: "/hangouts/movies",
  hangouts: "/hangouts",
  events: "/hangouts/events",
  sports: "/hangouts/sports",
};

/** Subdomain in production, plain path in dev (where middleware keeps /hangouts/* reachable). */
export const categoryHref = (c: Category) =>
  process.env.NODE_ENV === "production" ? `https://${c}.synctrip.in` : PATHS[c];

export const categoryUrl = (c: Category) => `https://${c}.synctrip.in`;

/** Links back to the main site must be absolute: on a subdomain "/" is the category page. */
export const SITE = "https://synctrip.in";

/**
 * One date's own page (share it, or send its QR): <category>.synctrip.in/date/<id> in
 * production, /hangouts[/movies|/sports]/date/<id> in dev.
 */
export const dateHref = (c: Category, slotId: string) =>
  process.env.NODE_ENV === "production" ? `/date/${slotId}` : `${PATHS[c]}/date/${slotId}`;
export const dateUrl = (c: Category, slotId: string) => `https://${c}.synctrip.in/date/${slotId}`;
export const movieDateHref = (slotId: string) => dateHref("movies", slotId);
export const movieDateUrl = (slotId: string) => dateUrl("movies", slotId);
