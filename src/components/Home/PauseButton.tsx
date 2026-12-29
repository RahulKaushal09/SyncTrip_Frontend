"use client";

import { useState } from "react";
import { Pause, Play } from "lucide-react";

/** Stops or starts the looping video in the same section. */
export default function PauseButton({ className }: { className: string }) {
  const [paused, setPaused] = useState(false);
  return (
    <button
      type="button"
      className={className}
      aria-label={paused ? "Play video" : "Pause video"}
      onClick={(e) => {
        const video = e.currentTarget.closest("section")?.querySelector("video");
        if (!video) return;
        if (video.paused) void video.play().catch(() => {});
        else video.pause();
        setPaused(video.paused);
      }}
    >
      {paused ? <Play size={20} fill="currentColor" aria-hidden /> : <Pause size={20} fill="currentColor" aria-hidden />}
    </button>
  );
}
