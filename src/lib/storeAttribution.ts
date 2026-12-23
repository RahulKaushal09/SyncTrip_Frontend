/**
 * Install attribution from the website (1 Dec 2026).
 *
 * Which tags win: the visitor's own tags (this page's URL, else the first touch we stored -
 * e.g. utm_source=app&utm_medium=share from a friend's shared link, or an ad) over the
 * button's tags (the page and spot it sits on).
 *
 *   Android: Play's `referrer` carries the tags; the app reads it after install.
 *   iOS:     the App Store can't carry them, so on an App Store tap we copy a small link to
 *            the clipboard: https://synctrip.in/i?utm_source=…&…&ts=… The app reads it once on
 *            first open (and only if the clipboard holds a synctrip.in/i link).
 *
 * Wired site-wide by components/Layout/AttributionCapture (any <a> to a store) and by
 * utils/redirectToStore (buttons that open a store from code).
 */
import { getWebAttribution } from "@/utils/webAttribution";

type Utm = { utm_source: string; utm_medium?: string; utm_campaign?: string; utm_content?: string; utm_term?: string };

const clip = (v: string | null | undefined, n = 80) => (v ? String(v).slice(0, n) : undefined);

/** The visitor's own tags: this URL first, then the stored first touch. */
export function visitorUtm(): Utm | null {
  if (typeof window === "undefined") return null;
  const p = new URLSearchParams(window.location.search);
  if (p.get("utm_source")) {
    return { utm_source: clip(p.get("utm_source"))!, utm_medium: clip(p.get("utm_medium")), utm_campaign: clip(p.get("utm_campaign")), utm_content: clip(p.get("utm_content")), utm_term: clip(p.get("utm_term")) };
  }
  const a = getWebAttribution();
  if (a.utmSource) return { utm_source: clip(a.utmSource)!, utm_medium: clip(a.utmMedium), utm_campaign: clip(a.utmCampaign), utm_content: clip(a.utmContent), utm_term: clip(a.utmTerm) };
  return null;
}

const toQuery = (u: Utm) => {
  const q = new URLSearchParams();
  (Object.keys(u) as (keyof Utm)[]).forEach((k) => { if (u[k]) q.set(k, u[k] as string); });
  return q;
};

const SEARCH_HOSTS: [RegExp, string][] = [
  [/(^|\.)google\./, "google"], [/(^|\.)bing\.com$/, "bing"], [/(^|\.)duckduckgo\.com$/, "duckduckgo"],
  [/(^|\.)(chatgpt|openai)\.com$/, "chatgpt"], [/(^|\.)perplexity\.ai$/, "perplexity"],
  [/(^|\.)instagram\.com$/, "instagram"], [/(^|\.)facebook\.com$/, "facebook"], [/(^|\.)reddit\.com$/, "reddit"],
];

/**
 * Where this visit began, as "<first page>~<came from>", e.g. "city/noida/treks-day-trips~google".
 * Added to the button's utm_content, so someone who lands on a guide from Google and installs
 * from the navbar is still credited to that guide. Only our own public page paths and the name
 * of the referring site are used: pages whose address holds an id or code keep just their section.
 */
function visitStart(): string | null {
  try {
    const a = getWebAttribution();
    if (!a.landingUrl) return null;
    const path = new URL(a.landingUrl).pathname.replace(/^\/+|\/+$/g, "").toLowerCase();
    const named = /^(city|places|location|blogs|games)(\/|$)/.test(path);
    const page = (named ? path : path.split("/")[0]).replace(/[^a-z0-9/_-]+/g, "_").slice(0, 60) || "home";
    let from = "direct";
    if (a.referrer) {
      const host = new URL(a.referrer).hostname;
      from = /(^|\.)synctrip\.in$/.test(host) ? "synctrip" : SEARCH_HOSTS.find(([re]) => re.test(host))?.[1] || "other_site";
    }
    return `${page}~${from}`;
  } catch {
    return null;
  }
}

/** The button's own tags plus where the visit began (split: a second tap sees an already tagged link). */
function buttonUtm(href: string): Utm {
  const tags = buttonTags(href);
  const start = visitStart();
  return start ? { ...tags, utm_content: `${(tags.utm_content || "button").split("~")[0]}~${start}` } : tags;
}

/** The button's own tags, read back from a store URL (Play `referrer`, App Store #fragment or `ct`). */
function buttonTags(href: string): Utm {
  try {
    const url = new URL(href);
    const ref = url.searchParams.get("referrer") || (url.hash.includes("utm_source=") ? url.hash.slice(1) : null);
    if (ref) {
      const r = new URLSearchParams(ref);
      if (r.get("utm_source")) return { utm_source: r.get("utm_source")!, utm_medium: r.get("utm_medium") || undefined, utm_campaign: r.get("utm_campaign") || undefined, utm_content: r.get("utm_content") || undefined, utm_term: r.get("utm_term") || undefined };
    }
    const ct = url.searchParams.get("ct");
    const path = typeof window !== "undefined" ? window.location.pathname.replace(/^\/+/, "") || "home" : "home";
    return { utm_source: "synctrip.in", utm_medium: "website", utm_campaign: ct || "store_button", utm_term: path.slice(0, 80) };
  } catch {
    return { utm_source: "synctrip.in", utm_medium: "website", utm_campaign: "store_button" };
  }
}

export const isPlayStore = (href: string) => /^https:\/\/play\.google\.com\/store\/apps\/details\?id=com\.synctrip\b/.test(href);
export const isAppStore = (href: string) => /^https:\/\/(itunes|apps)\.apple\.com\/.*id6761762665/.test(href);

/** Play link with the winning tags in `referrer`. */
export function tagPlayUrl(href: string): string {
  try {
    const tags = visitorUtm() || buttonUtm(href);
    const url = new URL(href);
    url.searchParams.set("referrer", toQuery(tags).toString());
    return url.toString();
  } catch {
    return href;
  }
}

/** What the app looks for on the clipboard (iOS). */
export function iosClipboardLink(href: string): string {
  const q = toQuery(visitorUtm() || buttonUtm(href));
  q.set("ts", String(Date.now()));
  return `https://synctrip.in/i?${q.toString()}`;
}

/** Copy inside the tap (browsers only allow it during a user gesture). Never throws. */
export function copyForIOSInstall(href: string): void {
  if (typeof window === "undefined") return;
  const text = iosClipboardLink(href);
  try {
    if (navigator.clipboard?.writeText) { navigator.clipboard.writeText(text).catch(() => fallbackCopy(text)); return; }
  } catch { /* fall through */ }
  fallbackCopy(text);
}

function fallbackCopy(text: string) {
  try {
    const ta = document.createElement("textarea");
    ta.value = text; ta.setAttribute("readonly", ""); ta.style.position = "fixed"; ta.style.opacity = "0";
    document.body.appendChild(ta); ta.select(); document.execCommand("copy"); document.body.removeChild(ta);
  } catch { /* nothing else to try */ }
}

/** Site-wide: fix up any store link at the moment it's tapped. */
export function onStoreLinkClick(e: MouseEvent) {
  const a = (e.target as HTMLElement | null)?.closest?.("a[href]") as HTMLAnchorElement | null;
  if (!a) return;
  const href = a.href;
  if (isPlayStore(href)) a.href = tagPlayUrl(href);
  else if (isAppStore(href)) copyForIOSInstall(href);
}
