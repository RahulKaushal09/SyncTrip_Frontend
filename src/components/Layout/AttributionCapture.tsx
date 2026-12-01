"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { captureWebAttribution } from "@/utils/webAttribution";
import { onStoreLinkClick } from "@/lib/storeAttribution";

/**
 * Records where a visitor came from (utm_*, fbclid, gclid, referrer) on
 * whatever page they land on, not just event pages. Someone who arrives on
 * /events or a city guide from an Instagram ad and clicks through to an event
 * keeps that ad as their source when they book. Also tags every app-store tap with those
 * sources (lib/storeAttribution.ts). Renders nothing.
 */
export default function AttributionCapture() {
  const pathname = usePathname();
  useEffect(() => {
    captureWebAttribution();
  }, [pathname]);
  // Any store link on any page: Play gets the tags in its referrer, the App Store tap copies
  // them for the app to read on first open (lib/storeAttribution.ts). Capture phase, so it runs
  // before the link opens.
  useEffect(() => {
    document.addEventListener("click", onStoreLinkClick, true);
    return () => document.removeEventListener("click", onStoreLinkClick, true);
  }, []);
  return null;
}
