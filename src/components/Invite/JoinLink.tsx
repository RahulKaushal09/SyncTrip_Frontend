"use client";

import { useEffect, useState } from "react";
import { appOpenUrl, detectPlatform } from "@/utils/appDeepLink";
import { appStoreUrl, playStoreUrl, type StoreTrack } from "@/lib/storeLinks";

/**
 * Opens this page in the app on Android (or Play when it is not installed), the App Store on
 * iPhone, and Play elsewhere. Never moves by itself: people get to read the plan first.
 */
export default function JoinLink({ path, track, className, children }: { path?: string; track: StoreTrack; className: string; children: React.ReactNode }) {
  const [href, setHref] = useState(() => playStoreUrl(track));
  const { campaign, term, content } = track;
  useEffect(() => {
    const t = { campaign, term, content };
    const on = detectPlatform();
    setHref(on === "ios" ? appStoreUrl(t) : on === "android" && path ? appOpenUrl(path) : playStoreUrl(t));
  }, [path, campaign, term, content]);
  return <a href={href} className={className} rel="noopener">{children}</a>;
}
