import { unstable_cache } from "next/cache";
import { BlogsApiServices } from "@/utils";
import type { BlogPost } from "@/types";

/** What a list needs; the full text of every post stays on the server. */
export type BlogCardData = { slug: string; title: string; image: string; excerpt: string; topic: string; minutes: string };

export const TOPICS = ["Weekend plans", "Going solo", "Travel guides", "With friends", "More ideas"];
const TOPIC: Record<string, string> = {
  "Weekend Trips": "Weekend plans", "City Plans": "Weekend plans", "Local Experiences": "Weekend plans",
  Solo: "Going solo", Backpacking: "Going solo", Budget: "Going solo",
  Guides: "Travel guides", "Travel Guides": "Travel guides", "Road Trips": "Travel guides", Offbeat: "Travel guides", Beaches: "Travel guides",
  "Group Travel": "With friends", Family: "With friends", Couples: "With friends",
};

/** Saved as "8" on some posts and "7 min read" on others. */
export const minutes = (t: string | undefined) => { const n = parseInt(t ?? "", 10); return n > 0 ? `${n} min read` : ""; };

/** House style: plain dashes only. */
const dashes = (t: string) => t.replace(/\s*[\u2013\u2014]\s*/g, " - ").trim();

export const toCard = (b: BlogPost): BlogCardData => ({
  slug: b.slug,
  title: dashes(b.title),
  image: b.featuredImage,
  excerpt: dashes(b.seo?.seo_description ?? ""),
  topic: TOPIC[b.category] ?? "More ideas",
  minutes: minutes(b.readTime),
});

const cachedCards = unstable_cache(async () => {
  const all = await BlogsApiServices.fetchAllBlogs();
  if (!all.length) throw new Error("no blogs"); // never keep an empty list
  return all.map(toCard);
}, ["blog-cards"], { revalidate: 3600 });

/** For "Read next": a list that may be up to an hour old, or nothing if it cannot load. */
export const getBlogCards = () => cachedCards().catch(() => [] as BlogCardData[]);

const plain = (html: string) =>
  html.replace(/<[^>]+>/g, " ").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&(#39|rsquo|lsquo|apos);/g, "'").replace(/&(quot|ldquo|rdquo);/g, '"').replace(/&(ndash|mdash);/g, "-").replace(/\s+/g, " ").trim();

/**
 * Makes editor HTML match the page: one H1 only, no pasted inline styles, and an id on
 * every H2 so "On this page" can link to it.
 */
export function prepareArticle(content: string): { html: string; headings: { id: string; text: string }[] } {
  const headings: { id: string; text: string }[] = [];
  const used = new Set<string>();
  const html = content
    .replace(/<(\/?)h1(?=[\s>])/gi, "<$1h2")
    .replace(/<(?!script|style)([a-z][^>]*?)\sstyle=("[^"]*"|'[^']*')/gi, "<$1")
    .replace(/<img(?![^>]*\sloading=)/gi, '<img loading="lazy"')
    .replace(/<h2([^>]*)>([\s\S]*?)<\/h2>/gi, (whole, attrs: string, inner: string) => {
      const text = plain(inner);
      if (!text) return whole;
      const own = /\sid=["']([^"']+)["']/i.exec(attrs)?.[1];
      const base = own ?? (text.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60) || "part");
      let id = base;
      for (let n = 2; used.has(id); n++) id = `${base}-${n}`;
      used.add(id);
      headings.push({ id, text });
      return `<h2${attrs.replace(/\sid=["'][^"']*["']/i, "")} id="${id}">${inner}</h2>`;
    });
  return { html, headings };
}
