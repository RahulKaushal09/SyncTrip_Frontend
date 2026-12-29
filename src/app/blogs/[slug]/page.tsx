// src/app/blogs/[slug]/page.tsx

import { notFound } from "next/navigation";
import { Metadata } from "next";
import { ApiService, BlogsApiServices } from "@/utils";
import { BlogPost } from "@/types";
import Article from "@/components/Blogs/Article";
import { guideCitiesIn } from "@/components/CityGuide/GuideLinksStrip";
import { cityOf } from "@/components/Events/cities";
import { getBlogCards, toCard } from "@/lib/blogs";
import { ClubApiService } from "@/utils/club.api.utils";
import { cache } from 'react';
import { LocationFields } from "@/constants";

interface BlogDetailProps {
  params: Promise<{ slug: string }>;
}

// ✅ Cache the fetch so it's called ONCE per slug, reused by both
// generateMetadata and the page component during the same build/request

// Wrap with React cache - guarantees single fetch per slug per render

/**
 * Google shows ~60 characters of a title and the layout appends " | SyncTrip"
 * (11). Long titles keep their main clause ("Weather in Goa in May: Complete
 * Guide (Temperature…)" → "Weather in Goa in May"), then clip on a word.
 */
function fitTitle(title: string, max = 49): string {
  if (title.length <= max) return title;
  const head = title.split(/\s*[:|–—]\s*|\s+-\s+|\s*\(/)[0].trim();
  if (head.length >= 20 && head.length <= max) return head;
  const cut = title.slice(0, max);
  return cut.slice(0, cut.lastIndexOf(" ")).replace(/[,:;–—-]+$/, "").trim();
}

/** ≤ 155 chars on a word boundary, whitespace collapsed. */
function fitDescription(text: string, max = 155): string {
  const t = text.replace(/\s+/g, " ").trim();
  if (t.length <= max) return t;
  const cut = t.slice(0, max - 1);
  return `${cut.slice(0, cut.lastIndexOf(" ")).replace(/[,:;–—-]+$/, "")}…`;
}

const getBlog = cache(async (slug: string): Promise<BlogPost | null> => {
  try {
    return await BlogsApiServices.fetchBlogBySlug(slug) ?? null;
  } catch {
    return null;
  }
});

// ✅ Pre-build all blog slugs at deploy time
export async function generateStaticParams() {
  try {
    const res = await fetch(`${process.env.NEXT_PUBLIC_BACKEND_BASE_URL}/blogs/slugs`, {
      cache: 'force-cache',

    });
    const slugs: string[] = await res.json();
    return slugs.map((slug) => ({ slug }));
  } catch {
    return []; // build won't fail if backend is down
  }
}

// ✅ Built once, never revalidated - blogs don't change after publish
export const revalidate = 3600; // 1 hour - blogs don't change so this barely matters
export const dynamicParams = true; // new blog slug → SSR on first hit → cached forever after

export async function generateMetadata({ params }: BlogDetailProps): Promise<Metadata> {
  const { slug } = await params;
  const blog = await getBlog(slug); // ✅ Next.js dedupes this automatically (React cache)
  if (!blog) return {};

  /**
   * layout.tsx applies the `%s | SyncTrip` title template, and most backend
   * seo_title values already end in "| SyncTrip" - which was shipping titles
   * like "Best Time to Visit Goa ... | SyncTrip | SyncTrip" and burning ~11
   * characters of the ~60 Google actually displays.
   */
  const rawTitle = blog.seo?.seo_title || blog.title;
  const fullTitle = rawTitle?.replace(/\s*[|\-–]\s*SyncTrip\s*$/i, "").trim() || blog.title;
  const title = fitTitle(fullTitle);

  return {
    title,
    description: fitDescription(blog.seo?.seo_description || blog.content?.replace(/<[^>]+>/g, " ") || ""),
    keywords: blog.seo?.seo_keywords?.join(", "),
    openGraph: {
      title,
      description: fitDescription(blog.seo?.seo_description || ""),
      images: [{ url: blog.seo?.seo_image || blog.featuredImage, alt: blog.title }],
      type: "article",
    },
    twitter: {
      card: "summary_large_image",
      title,
      description: blog.seo?.seo_description,
      images: [blog.seo?.seo_image || blog.featuredImage],
    },
    alternates: {
      canonical: blog.seo?.canonical_url || `https://synctrip.in/blogs/${blog.slug}`,
    },
  };
}

const BlogDetailPage = async ({ params }: BlogDetailProps) => {
  const { slug } = await params;
  const blog = await getBlog(slug); // ✅ same call, Next.js serves from cache - no second network hit

  if (!blog) return notFound();

  const relatedLocations = blog.relatedLocations || [];
  const cities = guideCitiesIn(`${blog.title} ${blog.content || ""}`);
  const [relatedLocDetails, cards, events] = await Promise.all([
    relatedLocations.length ?  ApiService.fetchLocationsByIds(relatedLocations, [LocationFields.ID, LocationFields.TITLE, LocationFields.SLUG, LocationFields.COUNTRY, LocationFields.STATE, LocationFields.PHOTOS]) : [],
    getBlogCards(),
    cities.length ? ClubApiService.getUpcomingEventCards().catch(() => []) : [],
  ]);
  // The next hosted event in the city this post is about (the title decides, then the text).
  const inTitle = guideCitiesIn(blog.title);
  const event = events.find((e) => { const c = cityOf(e); return !!c && (inTitle.length ? inTitle : cities).includes(c); }) ?? null;
  const topic = toCard(blog).topic;
  const others = cards.filter((c) => c.slug !== blog.slug);
  const next = [...others.filter((c) => c.topic === topic), ...others.filter((c) => c.topic !== topic)].slice(0, 3);

  const articleSchema = {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    "headline": blog.seo?.seo_title || blog.title,
    "description": blog.seo?.seo_description || blog.content?.replace(/<[^>]+>/g, '').slice(0, 155),
    "image": [blog.seo?.seo_image || blog.featuredImage],
    "datePublished": blog.createdAt,
    "dateModified": blog.createdAt,
    "author": {
      "@type": "Person",
      "name": blog.author || "Verified Explorer",
      "url": "https://synctrip.in/community"
    },
    "publisher": {
      "@type": "Organization",
      "name": "SyncTrip",
      "logo": { "@type": "ImageObject", "url": "https://synctrip.in/logo_main_withoutBG.png" }
    },
    "mainEntityOfPage": {
      "@type": "WebPage",
      "@id": `https://synctrip.in/blogs/${blog.slug}`
    }
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(articleSchema) }}
      />
      <Article blog={blog} locations={relatedLocDetails ?? []} event={event} next={next} cities={cities} />
    </>
  );
};

export default BlogDetailPage;
