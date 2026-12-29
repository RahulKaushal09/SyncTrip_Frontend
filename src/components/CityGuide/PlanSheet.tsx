"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { X } from "lucide-react";
import { ROUTES } from "@/constants/config";
import { appStoreUrl, playStoreUrl, type StoreTrack } from "@/lib/storeLinks";
import type { GuideVenue } from "@/lib/cityGuideApi";
import styles from "./CityGuide.module.css";

/** Three steps from "I want to go here" to a plan with people, then the store buttons. */
export default function PlanSheet({ venue, cityName, track, onClose }: { venue: GuideVenue; cityName: string; track: StoreTrack; onClose: () => void }) {
  const [platform, setPlatform] = useState<"android" | "ios" | "other">("other");

  useEffect(() => {
    const ua = navigator.userAgent;
    setPlatform(/android/i.test(ua) ? "android" : /iphone|ipad|ipod/i.test(ua) ? "ios" : "other");
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [onClose]);

  const kind = venue.plan.category === "sports"
    ? `a ${venue.plan.sportType && venue.plan.sportType !== "other" ? venue.plan.sportType : "sport"} plan`
    : venue.plan.outingType === "nightlife" ? "a night-out plan" : venue.plan.outingType === "cafe" ? "a café outing" : "an outing";

  return (
    <div className={styles.sheetBackdrop} onClick={onClose} role="presentation">
      <div className={styles.sheet} role="dialog" aria-modal="true" aria-labelledby="plan-sheet-title" onClick={(e) => e.stopPropagation()}>
        <div className={styles.sheetHead}>
          <div>
            <h3 id="plan-sheet-title">Go to {venue.name} with people</h3>
            <p>{[venue.locality, venue.area].filter(Boolean).join(", ")}</p>
          </div>
          <button type="button" className={styles.sheetClose} onClick={onClose} aria-label="Close">
            <X size={18} aria-hidden />
          </button>
        </div>
        <ol className={styles.steps}>
          <li><span className={styles.stepNum}>1</span><span>Open SyncTrip (free) and set your city to <b>{cityName}</b>.</span></li>
          <li><span className={styles.stepNum}>2</span><span>Create {kind}, pick a date and time, and add <b>{venue.name}</b> as the venue.</span></li>
          <li><span className={styles.stepNum}>3</span><span>People nearby join. Chat in the plan, then meet at the venue.</span></li>
        </ol>
        <div className={styles.sheetStores}>
          {platform !== "ios" && (
            <a className={styles.storeBtn} style={platform === "other" ? undefined : { gridColumn: "1 / -1" }} href={playStoreUrl({ ...track, content: "plan_sheet" })} target="_blank" rel="noopener noreferrer">Get it on Android</a>
          )}
          {platform !== "android" && (
            <a className={styles.storeBtn} style={platform === "other" ? undefined : { gridColumn: "1 / -1" }} href={appStoreUrl({ ...track, content: "plan_sheet" })} target="_blank" rel="noopener noreferrer">Download for iPhone</a>
          )}
          <Link className={styles.btnLight} href={ROUTES.PLANS} style={{ gridColumn: "1 / -1" }}>
            Or browse open plans in {cityName}
          </Link>
        </div>
      </div>
    </div>
  );
}
