import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { OG_IMAGE_HEIGHT, OG_IMAGE_WIDTH, absoluteUrl, toOgImageUrl } from "@/utils/og.utils";

/**
 * /moment/:slug - the public page of a night photo (a game night or SyncTrip table group
 * photo). Shared from the app by people tagged in it. Shows the photo, the night, how many
 * people met, and a "join the next one" button. No names or profiles (privacy): those stay
 * in the app for the people in the photo. Data: GET /api/stories/public/moment/:slug.
 */

export const revalidate = 300;

const BASE = process.env.NEXT_PUBLIC_BACKEND_BASE_URL || "https://synctrip.in/api";
const PLAY = "https://play.google.com/store/apps/details?id=com.synctrip&referrer=utm_source%3Dmoment%26utm_medium%3Dshare%26utm_campaign%3Dphoto_share";
const APPLE = "https://apps.apple.com/in/app/synctrip-plan-meet-explore/id6761762665";

type Moment = {
  title: string;
  caption: string;
  dateLabel: string;
  imageUrl: string;
  ogImageUrl: string;
  locationLabel: string | null;
  peopleCount: number;
  next: { label: string; url: string };
};

type PageProps = { params: Promise<{ slug: string }> };

async function getMoment(slug: string): Promise<Moment | null> {
  try {
    const res = await fetch(`${BASE}/stories/public/moment/${encodeURIComponent(slug)}`, { next: { revalidate } });
    if (!res.ok) return null;
    const data = await res.json();
    return data?.moment ?? null;
  } catch {
    return null;
  }
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const m = await getMoment(slug);
  if (!m) return { title: "Photo not found | SyncTrip", robots: { index: false, follow: false } };
  const title = `${m.title}${m.dateLabel ? ` · ${m.dateLabel}` : ""} | SyncTrip`;
  const description = m.peopleCount > 1
    ? `${m.peopleCount} people met at ${m.title}. Come to the next one in Chandigarh.`
    : `${m.title} with SyncTrip. Come to the next one.`;
  const image = toOgImageUrl(m.ogImageUrl || m.imageUrl);
  const canonical = absoluteUrl(`/moment/${slug}`);
  return {
    title,
    description,
    alternates: { canonical },
    // A private night: shareable, but not something to put in search results.
    robots: { index: false, follow: true },
    openGraph: {
      title, description, url: canonical, siteName: "SyncTrip", locale: "en_IN", type: "website",
      images: [{ url: image, width: OG_IMAGE_WIDTH, height: OG_IMAGE_HEIGHT, alt: m.title }],
    },
    twitter: { card: "summary_large_image", title, description, images: [image] },
    other: { "apple-itunes-app": "app-id=6761762665" },
  };
}

export default async function MomentPage({ params }: PageProps) {
  const { slug } = await params;
  const m = await getMoment(slug);
  if (!m) notFound();

  return (
    <main style={st.page}>
      <div style={st.card}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={m.imageUrl} alt={m.title} style={st.photo} />
        <div style={st.body}>
          <div style={st.kicker}>SYNCTRIP · REAL MEETUP</div>
          <h1 style={st.h1}>{m.title}</h1>
          <div style={st.meta}>{[m.dateLabel, m.locationLabel].filter(Boolean).join(" · ")}</div>
          {m.peopleCount > 1 && <div style={st.pill}>{m.peopleCount} people met here</div>}
          {!!m.caption && <p style={st.caption}>{m.caption}</p>}
          <a href={m.next.url} style={st.cta}>{m.next.label} →</a>
          <div style={st.apps}>
            <span style={st.appsText}>Or get the app:</span>
            <a href={PLAY} style={st.appLink}>Android</a>
            <a href={APPLE} style={st.appLink}>iPhone</a>
          </div>
        </div>
      </div>
      <p style={st.foot}>Meet new people at game nights, movie nights and tables in Chandigarh, Mohali &amp; Panchkula.</p>
    </main>
  );
}

const st: Record<string, React.CSSProperties> = {
  page: { minHeight: "100vh", background: "linear-gradient(180deg,#EAF7FE 0%,#FFFFFF 60%)", padding: "32px 16px", display: "flex", flexDirection: "column", alignItems: "center", fontFamily: "Satoshi, system-ui, sans-serif" },
  card: { width: "100%", maxWidth: 560, background: "#fff", borderRadius: 24, overflow: "hidden", boxShadow: "0 12px 40px rgba(22,50,79,.14)", border: "1px solid #E2EEF6" },
  photo: { width: "100%", display: "block", maxHeight: 640, objectFit: "cover" },
  body: { padding: "20px 22px 24px", display: "flex", flexDirection: "column", gap: 10 },
  kicker: { fontSize: 12, fontWeight: 700, letterSpacing: 1, color: "#3ABEF5" },
  h1: { margin: 0, fontSize: 26, lineHeight: 1.2, color: "#16324F", fontWeight: 800 },
  meta: { fontSize: 15, color: "#5B6B7B" },
  pill: { alignSelf: "flex-start", background: "rgba(58,190,245,.14)", color: "#0B7FB0", fontWeight: 700, fontSize: 14, padding: "6px 12px", borderRadius: 999 },
  caption: { margin: 0, fontSize: 16, lineHeight: 1.5, color: "#0D344B" },
  cta: { marginTop: 6, display: "block", textAlign: "center", background: "#16324F", color: "#fff", textDecoration: "none", fontWeight: 700, fontSize: 17, padding: "15px 18px", borderRadius: 14 },
  apps: { display: "flex", gap: 14, alignItems: "center", justifyContent: "center", fontSize: 14 },
  appsText: { color: "#5B6B7B" },
  appLink: { color: "#0B7FB0", fontWeight: 700, textDecoration: "none" },
  foot: { maxWidth: 560, textAlign: "center", color: "#5B6B7B", fontSize: 14, marginTop: 18 },
};
