import type { Metadata } from "next";
import { notFound } from "next/navigation";
import GetAppCta from "@/components/Share/GetAppCta";
import { APP_LINKS } from "@/constants";
import { OG_FALLBACK_IMAGE, absoluteUrl } from "@/utils/og.utils";

/**
 * /share/user/:userId - where a shared profile link lands when SyncTrip isn't
 * installed (DeepLinks.userProfile in the app). With the app, the OS opens the
 * profile directly and this page is never seen.
 *
 * Private on purpose: it shows no name, photo or anything else about the
 * person, and looks nothing up, so a link can't be used to view members
 * outside the app. Never indexed.
 */

const APP_STORE_ID = "6761762665";
const TITLE = "Open this profile in the SyncTrip app";
const DESCRIPTION = "Someone shared a SyncTrip profile with you. Profiles are in the mobile app.";

type PageProps = { params: Promise<{ userId: string }> };

const isUserId = (id: string) => /^[A-Za-z0-9-]{8,64}$/.test(id);

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { userId } = await params;
  const url = absoluteUrl(`/share/user/${encodeURIComponent(userId)}`);
  return {
    title: TITLE,
    description: DESCRIPTION,
    robots: { index: false, follow: false },
    openGraph: { title: TITLE, description: DESCRIPTION, url, siteName: "SyncTrip", locale: "en_IN", type: "website", images: [{ url: OG_FALLBACK_IMAGE, alt: "SyncTrip" }] },
    twitter: { card: "summary", title: TITLE, description: DESCRIPTION, images: [OG_FALLBACK_IMAGE] },
    other: { "apple-itunes-app": `app-id=${APP_STORE_ID}, app-argument=${url}` },
  };
}

export default async function SharedProfilePage({ params }: PageProps) {
  const { userId } = await params;
  if (!isUserId(userId)) notFound();

  const store = "flex min-h-12 items-center justify-center rounded-full border border-white/25 px-4 text-sm font-bold text-white";

  return (
    <main className="mt-8 flex min-h-[80vh] items-center justify-center bg-[#16324F] px-6 py-16 text-white">
      <div className="w-full max-w-md text-center">
        <h1 className="text-3xl font-black leading-tight" style={{ fontFamily: "inherit" }}>Someone shared a SyncTrip profile with you</h1>
        <p className="mb-8 mt-4 text-base leading-relaxed text-white/80">
          Profiles stay inside the app. Open it to see who they are and say hi.
        </p>
        <GetAppCta appPath={`/share/user/${userId}`} label="Open in SyncTrip" />
        <div className="mt-8 grid grid-cols-2 gap-3">
          <a href={APP_LINKS.PLAY_STORE} className={store}>Google Play</a>
          <a href={APP_LINKS.APP_STORE} className={store}>App Store</a>
        </div>
      </div>
    </main>
  );
}
