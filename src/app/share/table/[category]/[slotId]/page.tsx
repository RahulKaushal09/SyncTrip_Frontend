import { redirect, notFound } from "next/navigation";

/**
 * /share/table/:category/:slotId - a SyncTrip table date link. With the app installed the OS
 * opens it in the app (universal / app links cover /share/*). Without the app it lands here
 * and forwards to that date on the category site, keeping the utm tags: a movie goes to its
 * show page (movies.synctrip.in/date/<id>), other categories to the booking form.
 */
const SITE: Record<string, string> = {
  movies: "https://movies.synctrip.in",
  hangouts: "https://hangouts.synctrip.in",
  sports: "https://sports.synctrip.in",
};

type PageProps = {
  params: Promise<{ category: string; slotId: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export default async function TableShareRedirect({ params, searchParams }: PageProps) {
  const { category, slotId } = await params;
  const base = SITE[category];
  if (!base || !slotId) notFound();
  const sp = await searchParams;
  const utm = new URLSearchParams();
  for (const k of ["utm_source", "utm_medium", "utm_campaign"]) {
    const v = sp[k];
    if (typeof v === "string") utm.set(k, v);
  }
  // Movies: the show's own page (poster, details, share, booking with the date fixed).
  if (category === "movies") {
    const qs = utm.toString();
    redirect(`${base}/date/${encodeURIComponent(slotId)}${qs ? `?${qs}` : ""}`);
  }
  const q = new URLSearchParams({ slot: slotId });
  utm.forEach((v, k) => q.set(k, v));
  redirect(`${base}/?${q.toString()}#join`);
}
