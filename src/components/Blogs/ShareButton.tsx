"use client";

import React, { useState } from "react";
import { Share2 } from "lucide-react";

export default function ShareButton({ title, text }: { title: string; text: string }) {
  const [copied, setCopied] = useState(false);
  const share = async () => {
    const url = window.location.href;
    try {
      if (navigator.share) await navigator.share({ title, text, url });
      else {
        await navigator.clipboard.writeText(url);
        setCopied(true);
        setTimeout(() => setCopied(false), 2500);
      }
    } catch { /* closed without sharing */ }
  };
  return <button type="button" onClick={share}><Share2 size={18} aria-hidden="true" /><span aria-live="polite">{copied ? "Link copied" : "Share"}</span></button>;
}
