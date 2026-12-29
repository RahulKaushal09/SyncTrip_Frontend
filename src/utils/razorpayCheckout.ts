const RAZORPAY_SRC = "https://checkout.razorpay.com/v1/checkout.js";

/**
 * Seconds until the seat hold runs out, minus a little for the network -
 * Razorpay's `timeout` closes checkout then, so nobody pays for seats that
 * were already released. At least a minute; undefined if we don't know.
 * (A payment that still lands late: the server re-takes the seats when it can
 * and only refunds when they're gone.)
 */
export function checkoutTimeout(holdExpiresAt?: string | null): number | undefined {
  if (!holdExpiresAt) return undefined;
  const left = Math.floor((new Date(holdExpiresAt).getTime() - Date.now()) / 1000) - 15;
  return Number.isFinite(left) ? Math.max(60, left) : undefined;
}

export function loadRazorpay(): Promise<boolean> {
  if (typeof window === "undefined") return Promise.resolve(false);
  if (window.Razorpay) return Promise.resolve(true);
  return new Promise((resolve) => {
    const existing = document.querySelector<HTMLScriptElement>(`script[src="${RAZORPAY_SRC}"]`);
    const el = existing || document.createElement("script");
    el.addEventListener("load", () => resolve(true));
    el.addEventListener("error", () => resolve(false));
    if (!existing) {
      el.src = RAZORPAY_SRC;
      el.async = true;
      document.body.appendChild(el);
    }
  });
}
