import axios, { AxiosError } from "axios";
import type { ClubEvent } from "@/types";
import { pickPasses, pickSale } from "./eventTickets";
import type { WebAttribution } from "./webAttribution";

/**
 * Website club-event checkout → backend /api/web-checkout.
 * Its own axios instance: no cookies, no app token. The only credential is the
 * short-lived checkout token /book returns after the phone OTP.
 */

const BASE = process.env.NEXT_PUBLIC_BACKEND_BASE_URL || "http://localhost:5000";
const http = axios.create({ baseURL: BASE, timeout: 20000, headers: { "Content-Type": "application/json" } });

export type CheckoutQuote = {
  seats: number;
  currency: string;
  ticketPrice: number;
  subtotal: number;
  tierLines?: { label?: string; price: number; seats: number }[];
  platformFee: number;
  amountPayable: number;
  memberDiscountPercent?: number;
  seatsLeft: number;
};

export type PassCartItem = { passId: string; quantity: number };
export type PassAnswer = { questionId: string; value: string | number | boolean | string[] };

/** Pass events: price of a cart, and the questions that apply to it. */
export type PassQuote = {
  lines: { passId: string; name: string; price: number; admits: number; quantity: number; lineTotal: number }[];
  summary: string;
  seats: number;
  maxPeople: number;
  currency: string;
  subtotal: number;
  isFree: boolean;
  platformFee: number;
  amountPayable: number;
  memberDiscountPercent?: number;
  seatsLeft: number;
  questions: import("@/types").EventQuestion[];
  collectAttendeeNames: boolean;
};

export type CheckoutOrder = {
  bookingId: string;
  orderId: string;
  amount: number;
  currency: string;
  subtotal: number;
  platformFee: number;
  seats: number;
  razorpayKeyId?: string;
  prefill: { name?: string; contact?: string };
};

export type BookResult =
  | { token: string; free: true; status: "confirmed"; seats: number; name: string; isNewUser: boolean }
  | { token: string; free: false; name: string; isNewUser: boolean; checkout: CheckoutOrder };

export class CheckoutError extends Error {
  code: string;
  supportEmail?: string;
  constructor(code: string, message: string, supportEmail?: string) {
    super(message);
    this.code = code;
    this.supportEmail = supportEmail;
  }
}

function toError(e: unknown): CheckoutError {
  const ax = e as AxiosError<{ code?: string; error?: string; supportEmail?: string }>;
  const d = ax?.response?.data;
  if (d?.code) return new CheckoutError(d.code, d.error || "Something went wrong", d.supportEmail);
  if (ax?.response?.status === 429) return new CheckoutError("RATE_LIMITED", "Too many attempts. Please wait a few minutes.");
  return new CheckoutError("NETWORK", "Couldn't reach SyncTrip. Check your connection and try again.");
}

export async function getQuote(eventId: string, seats: number): Promise<CheckoutQuote> {
  try {
    const r = await http.get<CheckoutQuote>(`/web-checkout/club-events/${encodeURIComponent(eventId)}/quote`, { params: { seats } });
    return r.data;
  } catch (e) {
    throw toError(e);
  }
}

export async function getPassQuote(eventId: string, items: PassCartItem[]): Promise<PassQuote> {
  try {
    const r = await http.post<PassQuote>(`/web-checkout/club-events/${encodeURIComponent(eventId)}/quote-passes`, { items });
    return r.data;
  } catch (e) {
    throw toError(e);
  }
}

export async function sendOtp(phone: string): Promise<void> {
  try {
    await http.post("/web-checkout/otp/send", { phone });
  } catch (e) {
    throw toError(e);
  }
}

export async function book(eventId: string, body: {
  phone: string; otp: string; name: string; gender: string; seats?: number; attribution: WebAttribution;
  /** Pass events. */
  items?: PassCartItem[];
  answers?: PassAnswer[];
  attendeeNames?: string[];
  /** "Book for someone else" (see GiftBuyPage). */
  gift?: { recipientName: string; message?: string };
}): Promise<BookResult> {
  try {
    const r = await http.post<BookResult>(`/web-checkout/club-events/${encodeURIComponent(eventId)}/book`, body);
    return r.data;
  } catch (e) {
    throw toError(e);
  }
}

export async function verifyPayment(eventId: string, token: string, resp: {
  razorpay_order_id?: string; razorpay_payment_id: string; razorpay_signature: string;
}): Promise<{ status: string; bookingId?: string }> {
  try {
    const r = await http.post(`/web-checkout/club-events/${encodeURIComponent(eventId)}/verify`, resp, {
      headers: { Authorization: `Bearer ${token}` },
    });
    return r.data;
  } catch (e) {
    throw toError(e);
  }
}

// ── Gift a ticket ───────────────────────────────────────────────────────────

export type GiftLink = { token: string; recipientName: string; status: "open" | "claimed" };

export type GiftView = {
  state: "open" | "claimed" | "cancelled" | "ended";
  fromName: string | null;
  recipientName: string | null;
  message: string | null;
  event: {
    id: string; title: string; startsAt: string; endsAt: string | null;
    imageUrl: string | null; venueName: string | null; locality: string | null;
  };
};

export type GiftTicket = { status: "claimed"; bookingCode: string; eventId: string; name: string | null };

/**
 * Tickets left and prices as they are right now. The event page itself is
 * cached, and "Only 1 left" must never be old news. null when it can't be read.
 */
export async function getLiveTickets(eventId: string): Promise<Pick<ClubEvent, "seatsLeft" | "status" | "passes" | "pricing"> | null> {
  try {
    const { data } = await http.get(`/club-events/${encodeURIComponent(eventId)}`);
    const e = data?.event ?? data;
    if (typeof e?.id !== "string" || typeof e.seatsLeft !== "number") return null;
    return { seatsLeft: e.seatsLeft, status: e.status, passes: pickPasses(e.passes), pricing: { sale: pickSale(e.pricing?.sale) } };
  } catch {
    return null;
  }
}

/** Which of an event's passes can be bought for someone else (none = gifting is off). */
export async function getGiftPasses(eventId: string): Promise<string[]> {
  try {
    const r = await http.get<{ available: boolean; passIds: string[] }>(`/web-checkout/club-events/${encodeURIComponent(eventId)}/gift`);
    return r.data.available ? r.data.passIds : [];
  } catch {
    return [];
  }
}

/** The buyer's links: with the checkout token right after paying, or by OTP later. */
export async function getGiftLinks(eventId: string, auth: { token: string } | { phone: string; otp: string }): Promise<GiftLink[]> {
  try {
    const byToken = "token" in auth;
    const r = await http.post<{ gifts: GiftLink[] }>(
      `/web-checkout/club-events/${encodeURIComponent(eventId)}/gift-links`,
      byToken ? {} : auth,
      byToken ? { headers: { Authorization: `Bearer ${auth.token}` } } : undefined,
    );
    return r.data.gifts;
  } catch (e) {
    throw toError(e);
  }
}

export async function getGift(token: string): Promise<GiftView> {
  try {
    return (await http.get<GiftView>(`/web-checkout/gifts/${encodeURIComponent(token)}`)).data;
  } catch (e) {
    throw toError(e);
  }
}

export async function claimGift(token: string, body: { phone: string; otp: string; name: string; gender: string }): Promise<GiftTicket> {
  try {
    return (await http.post<GiftTicket>(`/web-checkout/gifts/${encodeURIComponent(token)}/claim`, body)).data;
  } catch (e) {
    throw toError(e);
  }
}
