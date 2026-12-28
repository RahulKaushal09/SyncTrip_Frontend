import type { Metadata } from "next";
import GiftClaimPage from "@/components/Share/GiftClaimPage";

/**
 * /gift/:token - what a friend opens when someone sends them a ticket.
 *
 * Not under /share or /invite on purpose: the installed app takes over those
 * links and has no gift screen. The gift itself loads in the browser, so a chat
 * app's link preview never carries anyone's name or message.
 */
export const metadata: Metadata = {
  title: "You've been sent a ticket",
  description: "Open it to see the event and accept your ticket.",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

export default async function GiftPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  return <GiftClaimPage token={token} />;
}
