"use client";

import { useEffect, useState } from "react";
import { X } from "lucide-react";
import { appStoreUrl, playStoreUrl, type StoreTrack } from "@/lib/storeLinks";
import { detectPlatform, type DevicePlatform } from "@/utils/appDeepLink";
import styles from "./CityGuide.module.css";

const HIDE_KEY = "st_app_bar_hidden";
/** Show once the first screen has been scrolled past, so it never covers the hero's own buttons. */
const SHOW_AFTER_PX = 480;

/**
 * Slim "get the app" bar at the bottom of guide, venue and friendship pages, phones only.
 * One button, for the store that phone uses. Stays closed for the rest of the visit once closed.
 */
export default function AppBar({ track, text = "Meet people through plans", after }: { track: StoreTrack; text?: string; /** Wait until the section with this id reaches the screen. */ after?: string }) {
  const [platform, setPlatform] = useState<DevicePlatform>("desktop");
  const [scrolled, setScrolled] = useState(false);
  const [hidden, setHidden] = useState(false);

  useEffect(() => {
    setPlatform(detectPlatform());
    try { setHidden(sessionStorage.getItem(HIDE_KEY) === "1"); } catch { /* storage blocked */ }
    const start = after ? document.getElementById(after) : null;
    const onScroll = () => setScrolled(start ? start.getBoundingClientRect().top < window.innerHeight / 2 : window.scrollY > SHOW_AFTER_PX);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [after]);

  if (platform === "desktop" || hidden || !scrolled) return null;

  const t = { ...track, content: "app_bar" };
  const close = () => {
    setHidden(true);
    try { sessionStorage.setItem(HIDE_KEY, "1"); } catch { /* storage blocked */ }
  };

  return (
    <aside className={styles.appBar} aria-label="Get the SyncTrip app">
      <button type="button" className={styles.appBarClose} onClick={close} aria-label="Close">
        <X size={18} aria-hidden />
      </button>
      <span className={styles.appBarText}>
        <b>SyncTrip</b>
        <span>{text}</span>
      </span>
      <a
        className={styles.appBarBtn}
        href={platform === "ios" ? appStoreUrl(t) : playStoreUrl(t)}
        target="_blank"
        rel="noopener noreferrer"
      >
        Get the app
      </a>
    </aside>
  );
}
