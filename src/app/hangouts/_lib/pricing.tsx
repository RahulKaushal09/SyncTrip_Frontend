/**
 * Standard pass prices + Ladies' Pass rules for the category pages, from the backend
 * (GET /hangouts/prices, set in the panel → Hangouts → Prices). Falls back to the old
 * standard prices if the call fails or the server is older.
 *
 *   ladiesPass.enabled    false = no Ladies' Pass card, FAQ or option in the join form
 *   ladiesPass.creditBack true  = "₹x comes back as credit at check-in" (free in the end)
 *                         false = a women's price, nothing comes back
 */
import React from "react";

export type Variant = "movies" | "hangouts" | "sports";
export type PassPrices = { solo: number; duo: number; ladies?: number };
export type Pricing = {
  prices: Record<Variant, PassPrices>;
  ladiesPass: { enabled: boolean; creditBack: boolean };
  /** Booking fee inside the price, as a % of the ticket. 0 = off, or an older server. */
  feePct: number;
  /** The fee comes back too when we can't make the group. */
  feeBackIfWeFail: boolean;
};

const BASE = process.env.NEXT_PUBLIC_BACKEND_BASE_URL || "https://synctrip.in/api";

export const DEFAULT_PRICING: Pricing = {
  prices: {
    movies: { solo: 449, ladies: 99, duo: 799 },
    hangouts: { solo: 449, ladies: 99, duo: 849 },
    sports: { solo: 249, ladies: 99, duo: 449 },
  },
  ladiesPass: { enabled: true, creditBack: true },
  feePct: 0,
  feeBackIfWeFail: false,
};

/** Server-side, cached 5 minutes. */
export async function getPricing(): Promise<Pricing> {
  try {
    const res = await fetch(`${BASE}/hangouts/prices`, { next: { revalidate: 300 } });
    if (!res.ok) return DEFAULT_PRICING;
    const data = await res.json();
    const prices = { ...DEFAULT_PRICING.prices, ...(data?.prices || {}) } as Pricing["prices"];
    const lp = data?.ladiesPass;
    const bf = data?.bookingFee;
    return {
      prices,
      // Older servers send no ladiesPass: the Ladies' Pass is on with money back (the old ₹99 deposit).
      ladiesPass: lp ? { enabled: lp.enabled !== false, creditBack: lp.creditBack !== false } : DEFAULT_PRICING.ladiesPass,
      feePct: bf?.enabled && Number(bf.pct) > 0 ? Number(bf.pct) : 0,
      feeBackIfWeFail: bf?.backIfWeFail === true,
    };
  } catch {
    return DEFAULT_PRICING;
  }
}

/** The booking fee inside a price. Same maths as the server and the app. */
export const feeIn = (amount: number, p: Pricing) =>
  p.feePct > 0 && amount > 1 ? Math.min(Math.round((amount * p.feePct) / (100 + p.feePct)), amount - 1) : 0;

/** True when a refund from us keeps the booking fee, so "full refund" would be wrong. */
export const feeStays = (p: Pricing) => p.feePct > 0 && !p.feeBackIfWeFail;

/** The "What if you can't find my group?" answer. */
export function refundAnswer(p: Pricing, what: "group" | "game", booked: string) {
  const back = feeStays(p)
    ? "you get your ticket money back within 48 hours (the booking fee isn't refundable)"
    : "you get a full refund within 48 hours";
  const cancel = p.feePct > 0
    ? "get the full amount back as SyncTrip credit instantly"
    : "get the full amount back as SyncTrip credit instantly, or to your bank minus a 3% processing fee";
  return `If we can't make a ${what} for your date, ${back}, or move to the next date if you prefer. Changed your mind? Until bookings close (8 pm the day before) you can cancel in the SyncTrip app: ${cancel}. After bookings close we've booked ${booked}, so it can't be cancelled.`;
}

export const rupees = (n?: number | null) => (n ? `₹${n.toLocaleString("en-IN")}` : "");

const WHAT: Record<Variant, { thing: string; free: string; icon: string; deposit: string; when: string }> = {
  movies: { thing: "ticket", free: "Free ticket", icon: "i-ticket", deposit: "seats don't go empty", when: "show up" },
  hangouts: { thing: "meal up to ₹250", free: "Free meal", icon: "i-meal", deposit: "tables don't go empty", when: "check in" },
  sports: { thing: "court", free: "Free court", icon: "i-court", deposit: "games don't fall short", when: "check in" },
};

/** The Ladies' Pass price card (none when the pass is off). Spread into the cards list. */
export function ladiesCard(v: Variant, p: Pricing) {
  if (!p.ladiesPass.enabled || !p.prices[v]?.ladies) return [];
  const w = WHAT[v];
  const amount = rupees(p.prices[v].ladies);
  if (p.ladiesPass.creditBack) {
    return [{
      pass: "ladies", ladies: true, name: "Ladies' Pass", badge: w.free, amount, unit: "refundable",
      fine: `Your ${w.thing} is free. The ${amount} is a holding deposit so ${w.deposit}.`,
      payIcon: "i-refund", payLine: <><b>{amount} comes back</b> as SyncTrip credit when you {w.when}</>,
      bullets: [`${w.free}, booked by us`, "Never the only woman in a group", "Women-only groups if you prefer"],
      cta: `Claim ${w.free.toLowerCase()}`,
    }];
  }
  return [{
    pass: "ladies", ladies: true, name: "Ladies' Pass", badge: "Women's price", amount, unit: "/ person",
    fine: `A women's price, with your ${w.thing} included.`,
    payIcon: w.icon, payLine: <><b>{w.thing[0].toUpperCase() + w.thing.slice(1)}</b> included</>,
    bullets: [`Your ${w.thing}, booked by us`, "Never the only woman in a group", "Women-only groups if you prefer"],
    cta: "Choose Ladies' Pass",
  }];
}

/** The Ladies' Pass FAQ entry (none when the pass is off). Spread into the FAQ list. */
export function ladiesFaq(v: Variant, p: Pricing): [string, string][] {
  if (!p.ladiesPass.enabled || !p.prices[v]?.ladies) return [];
  const w = WHAT[v];
  const amount = rupees(p.prices[v].ladies);
  return [["How does the Ladies' Pass work?", p.ladiesPass.creditBack
    ? `Your ${w.thing} is free. You pay a ${amount} holding deposit so ${w.deposit}. When you check in with your group, the ${amount} comes back as SyncTrip credit.`
    : `It's a women's price: ${amount} with your ${w.thing} included. You're never the only woman in a group, and you can ask for a women-only group.`]];
}

/** Ladies' Pass line in the join form for this price. */
export function ladiesLine(v: Variant, p: Pricing, amount: string, ownPrice: boolean) {
  const w = WHAT[v];
  if (p.ladiesPass.creditBack) return ownPrice ? `Price for this date · ${amount} back as credit when you check in` : `${w.free} · ${amount} back as credit when you ${w.when}`;
  return ownPrice ? "Price for this date · women's price" : `Women's price · ${w.thing} included`;
}
