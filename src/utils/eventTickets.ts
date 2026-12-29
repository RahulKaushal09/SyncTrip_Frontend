import type { ClubEvent, EventPass } from "@/types";

/** Ticket types and the running discount, picked field by field from the API. Safe on server and client. */

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Raw = Record<string, any>;

const str = (v: unknown): string | null => (typeof v === "string" && v.trim() ? v : null);
const num = (v: unknown): number | undefined => (typeof v === "number" && Number.isFinite(v) ? v : undefined);

export function pickSale(sale: Raw | null | undefined): NonNullable<ClubEvent["pricing"]>["sale"] {
  return sale ? { badge: String(sale.badge ?? ""), endsAt: String(sale.endsAt ?? "") } : undefined;
}

export function pickPasses(raw: unknown): EventPass[] | null {
  if (!Array.isArray(raw) || !raw.length) return null;
  return raw
    // "unavailable" = switched off by the organiser: not shown on the website.
    .filter((p: Raw) => typeof p?.id === "string" && typeof p?.name === "string" && p.state !== "unavailable")
    .map((p: Raw) => {
      const full = num(p.price) ?? 0;
      const now = num(p.salePrice) ?? full;
      return {
        id: p.id as string,
        name: p.name as string,
        description: str(p.description),
        highlights: Array.isArray(p.highlights) ? p.highlights.filter((h: unknown): h is string => typeof h === "string" && !!h.trim()) : [],
        price: now,
        wasPrice: now < full ? full : undefined,
        admits: num(p.admits) ?? 1,
        imageUrl: str(p.imageUrl),
        imageFullUrl: str(p.imageFullUrl),
        maxPerBooking: num(p.maxPerBooking) ?? null,
        salesEndAt: str(p.salesEndAt),
        remaining: num(p.remaining) ?? null,
        state: (["on_sale", "sold_out", "ended", "unavailable"].includes(p.state) ? p.state : "on_sale") as EventPass["state"],
      };
    });
}
