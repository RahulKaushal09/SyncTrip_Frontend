import { leadPass } from "@/components/Share/shareFormat";
import { pickPasses } from "@/utils/eventTickets";

const BASE = process.env.NEXT_PUBLIC_BACKEND_BASE_URL || "https://synctrip.in/api";

/**
 * Event lists carry the cheapest ticket ever made, even one whose sales have
 * ended. This is the cheapest ticket people can still buy, so a card never
 * promises a price the event page doesn't have. null = keep the list's price.
 */
async function buyable(id: string): Promise<{ price: number; wasPrice: number | null } | null> {
  try {
    const res = await fetch(`${BASE}/club-events/${encodeURIComponent(id)}`, { next: { revalidate: 300 }, signal: AbortSignal.timeout(6000) });
    if (!res.ok) return null;
    const data = await res.json();
    const e = data?.event ?? data;
    const lead = leadPass(pickPasses(e?.passes), { capacity: e?.capacity, seatsLeft: e?.seatsLeft });
    return lead ? { price: lead.pass.price, wasPrice: lead.pass.wasPrice ?? null } : null;
  } catch {
    return null;
  }
}

/** The same list with `price` (and `wasPrice`) put right. */
export async function withBuyablePrices<T extends { id: string; price: number | null }>(list: T[]): Promise<T[]> {
  return Promise.all(list.map(async (e) => {
    const now = await buyable(e.id);
    if (!now) return e;
    return { ...e, price: now.price, ...("wasPrice" in e ? { wasPrice: now.wasPrice } : {}) };
  }));
}
