"use client";

import dynamic from "next/dynamic";
import { useState } from "react";
import { Map as MapIcon, Share2, X } from "lucide-react";
import toast from "react-hot-toast";
import { redirectToStore } from "@/utils/redirectToStore";
import type { MapPin } from "./GuideMap";
import styles from "./LocationGuide.module.css";

const GuideMap = dynamic(() => import("./GuideMap"), { ssr: false, loading: () => <div className={styles.mapCanvas} /> });

export function AppButton({ children, spot, slug, variant = "solid" }: { children: React.ReactNode; spot: string; slug: string; variant?: "solid" | "outline" }) {
  return (
    <button type="button" className={variant === "solid" ? styles.btnSolid : styles.btnOutline}
      onClick={() => redirectToStore({ campaign: "location_page", term: `location/${slug}`, content: spot })}>
      {children}
    </button>
  );
}

export function ShareButton({ name }: { name: string }) {
  const share = async () => {
    const url = window.location.href;
    try {
      if (navigator.share) await navigator.share({ title: `${name} on SyncTrip`, url });
      else { await navigator.clipboard.writeText(url); toast.success("Link copied"); }
    } catch (err) {
      if ((err as Error)?.name !== "AbortError") toast.error("Could not share. Copy the link from your browser.");
    }
  };
  return <button type="button" className={`${styles.btnOutline} ${styles.shareBtn}`} onClick={share}><Share2 size={16} aria-hidden /> <span>Share</span></button>;
}

/** The map loads only when asked for: it is heavy and most people scroll the list. */
export function PlacesMapToggle({ pins }: { pins: MapPin[] }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" className={styles.btnOutline} onClick={() => setOpen(!open)} aria-expanded={open}>
        {open ? <X size={16} aria-hidden /> : <MapIcon size={16} aria-hidden />} {open ? "Hide map" : "Show map"}
      </button>
      {open && <div className={styles.map}><GuideMap pins={pins} /></div>}
    </>
  );
}
