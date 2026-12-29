import PlanInvite from "@/components/Invite/PlanInvite";
import OpenInApp from "@/components/Invite/OpenInApp";
import { inviteSummary, isPlanType, planInvite, type InviteData } from "@/lib/planInvite";
import { tripInvite, tripPlace } from "@/lib/tripInvite";
import { photoUrl } from "@/utils/photoUrl";
import { UserTripPreview, PlanPreview } from "@/types";
import { ApiService } from "@/utils";
import { Metadata } from "next";
import { notFound } from "next/navigation"; // 👈 Import notFound for 404 handling

// ─── Types ───────────────────────────────────────────────────────────────────

type JsonLd = {
  "@context": string;
  "@graph": Array<Record<string, unknown>>;
};

type InviteType = "trips" | "sports" | "riders" | "outing" | "movies";

// ─── Helpers ─────────────────────────────────────────────────────────────────

const SITE = "https://synctrip.in";
const APP_STORE_ID = "6761762665";

/** Plan text is written by users: "<" must never close the script tag it sits in. */
const jsonLdHtml = (data: JsonLd) => ({ __html: JSON.stringify(data).replace(/</g, "\\u003c") });

const getTripIdFromSlug = (slug: string): string => {
  const parts = slug.split("_");
  return parts[parts.length - 1];
};

// ─── Data fetching ────────────────────────────────────────────────────────────

async function getTripData(tripId: string): Promise<UserTripPreview | null> {
  try {
    return await ApiService.fetchTripPreviewById(tripId);
  } catch (error) {
    console.error("Failed to fetch trip data:", error);
    return null;
  }
}

async function getPlanData(type: InviteType, planId: string): Promise<PlanPreview | null> {
  const fetchers: Record<string, () => Promise<PlanPreview>> = {
    sports: () => ApiService.fetchSportPreviewById(planId),
    riders: () => ApiService.fetchRidePreviewById(planId),
    outing: () => ApiService.fetchHangoutPreviewById(planId),
    movies: () => ApiService.fetchMoviePreviewById(planId),
  };

  const fetcher = fetchers[type];
  if (!fetcher) return null;

  // 👈 Wrap in try/catch to handle the thrown errors from ApiService
  try {
    return await fetcher();
  } catch (error) {
    console.error(`Failed to fetch ${type} data:`, error);
    return null;
  }
}

// ─── JSON-LD builders ────────────────────────────────────────────────────────

/** 1200 x 630, the shape link previews use. */
const tripImage = (trip: UserTripPreview) => (trip.tripImage ? photoUrl(trip.tripImage, 1200, 630) : `${SITE}/og-home.png`);

function buildTripJsonLd(trip: UserTripPreview, x: InviteData, url: string): JsonLd {
  return {
    "@context": "https://schema.org",
    "@graph": [
      { "@type": "Organization", name: "SyncTrip", url: SITE, logo: `${SITE}/logo_main_withoutBG.png`, foundingDate: "2025" },
      { "@type": "TouristTrip", name: x.title, description: inviteSummary(x), image: tripImage(trip), url, touristType: x.likes?.length ? x.likes : undefined },
    ],
  };
}

function buildPlanJsonLd(plan: PlanPreview, x: InviteData, url: string): JsonLd {
  return {
    "@context": "https://schema.org",
    "@graph": [
      { "@type": "Organization", name: "SyncTrip", url: SITE, logo: `${SITE}/logo_main_withoutBG.png`, foundingDate: "2025" },
      {
        "@type": "SocialEvent",
        name: x.title,
        description: inviteSummary(x),
        image: plan.image ?? `${SITE}${x.photo?.src ?? "/og-home.png"}`,
        url,
        startDate: plan.scheduleDate ?? undefined,
        location: x.where ? { "@type": "Place", name: x.where.replace(/^Starts from /, "") } : undefined,
      },
    ],
  };
}

// ─── generateMetadata ────────────────────────────────────────────────────────

export async function generateMetadata({
  params,
}: {
  params: Promise<{ type: string; slug: string }>;
}): Promise<Metadata> {
  const { type, slug } = await params;
  const id = getTripIdFromSlug(slug);

  const other = { "apple-itunes-app": `app-id=${APP_STORE_ID}, app-argument=${SITE}/invite/${type}/${slug}` };
  if (type !== "trips" && !isPlanType(type)) return { title: "You have an invite", robots: { index: false }, other };

  if (type === "trips") {
    const trip = await getTripData(id);
    if (!trip) return { title: "Trip not found" };
    const x = tripInvite(trip);
    const url = `${SITE}/invite/trips/${slug}`;
    const description = inviteSummary(x);
    const image = tripImage(trip);
    return {
      title: x.title,
      description,
      openGraph: { title: x.title, description, url, siteName: "SyncTrip", type: "website", images: [{ url: image, alt: x.title }] },
      twitter: { card: "summary_large_image", site: "@synctrip", title: x.title, description, images: [image] },
      alternates: { canonical: url },
      other,
    };
  }

  const plan = isPlanType(type) ? await getPlanData(type, id) : null;
  if (!plan || !isPlanType(type)) return { title: "Plan not found" };

  const x = planInvite(plan, type);
  const title = x.title;
  const description = inviteSummary(x);
  const url = `${SITE}/invite/${type}/${slug}`;
  const image = plan.image ?? `${SITE}${x.photo?.src ?? "/og-home.png"}`;

  return {
    title,
    description,
    openGraph: { title: x.title, description, url, siteName: "SyncTrip", type: "website", images: [{ url: image, alt: x.title }] },
    twitter: { card: "summary_large_image", site: "@synctrip", title: x.title, description, images: [image] },
    alternates: { canonical: url },
    other,
  };
}

// ─── Page ─────────────────────────────────────────────────────────────────────

const InvitePage = async ({
  params,
}: {
  params: Promise<{ type: string; slug: string }>;
}) => {
  const { type, slug } = await params;
  const id = getTripIdFromSlug(slug);

  const path = `/invite/${type}/${slug}`;
  if (type !== "trips" && !isPlanType(type)) return <OpenInApp path={path} type={type} />;

  if (type === "trips") {
    const trip = await getTripData(id);
    if (!trip) notFound();
    const x = tripInvite(trip);
    const there = await tripPlace(trip);
    return (
      <>
        <script type="application/ld+json" dangerouslySetInnerHTML={jsonLdHtml(buildTripJsonLd(trip, x, `${SITE}${path}`))} />
        <PlanInvite x={x} type="trips" id={id} url={`${SITE}${path}`} path={path} there={there} />
      </>
    );
  }

  const plan = isPlanType(type) ? await getPlanData(type, id) : null;

  // 👈 Redirects to the closest default Next.js 404 page
  if (!plan || !isPlanType(type)) notFound();

  const x = planInvite(plan, type);
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLdHtml(buildPlanJsonLd(plan, x, `${SITE}${path}`))} />
      <PlanInvite x={x} type={type} id={id} url={`${SITE}${path}`} path={path} />
    </>
  );
};

export default InvitePage;