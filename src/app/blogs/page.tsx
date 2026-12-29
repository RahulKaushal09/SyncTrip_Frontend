// src/app/blogs/page.tsx
// Prepared in advance and refreshed in the background, like the rest of the site.
export const revalidate = 3600;

import { Metadata } from "next";
import Script from "next/script";

// import { sampleBlogs } from "@/data/sampleData";
import Link from "next/link";
import StoryList from "@/components/Blogs/StoryList";
import { Band, s, siteClass } from "@/components/Site/parts";
import { TOPICS, toCard } from "@/lib/blogs";
import { photoUrl } from "@/utils/photoUrl";
import { BlogPost } from "@/types";
import { BlogsApiServices } from "@/utils";
export const generateMetadata = async (): Promise<Metadata> => {
  return {
    title: "Solo Travel Tips & India Travel Guides",
    description: "Discover inspiring travel stories, guides, and experiences from real travelers. Explore blogs to plan your next adventure.",
    keywords: [
      "travel blogs",
      "destination guides",
      "SyncTrip blogs",
      "travel stories",
      "travel experiences",
    ].join(", "),
    alternates: {
      canonical: "https://synctrip.in/blogs",
    },
    openGraph: {
      title: "Solo Travel Tips & India Travel Guides",
      description: "Discover inspiring travel stories, guides, and experiences from real travelers.",
      url: "https://synctrip.in/blogs",
      type: "website",
      images: [
        {
          url: "https://synctrip.in/logo_main.jpg", // ✅ Replace with your OG image
          alt: "Explore Travel Blogs",
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: "Solo Travel Tips & India Travel Guides",
      description: "Read blogs and plan your next trip with SyncTrip.",
      images: ["https://synctrip.in/logo_main.jpg"], // ✅ Replace with your image
    },
  };
};
// export const generateMetadata = async (): Promise<Metadata> => {
//   return {
//     /* TARGET: Breakout keyword "Solo Travel Tips" (+9,900% growth) 
//        and "Verified Travel Buddy" 
//     */
//     title: "Solo Travel Tips & DIY Trip Planning Guides | SyncTrip Community",

//     description: "Master the art of DIY travel. From safety tips for solo female travelers to hosting your own group trips-read verified guides that put you in the driver’s seat.",

//     keywords: [
//       "solo travel tips India",
//       "host your own group trip",
//       "verified travel buddy guide",
//       "how to split travel costs",
//       "safe solo travel for women",
//       "DIY itinerary planning",
//       "SyncTrip explorer blogs",
//     ].join(", "),

//     alternates: {
//       canonical: "https://synctrip.in/blogs",
//     },

//     openGraph: {
//       title: "SyncTrip Blog: Lead Your Own Journey with Verified Tips",
//       description: "Expert advice on finding crews, sharing costs, and planning solo adventures safely. Stop reading, start leading.",
//       url: "https://synctrip.in/blogs",
//       type: "website",
//       images: [
//         {
//           url: "https://synctrip.in/og-blogs-community.jpg",
//           width: 1200,
//           height: 630,
//           alt: "SyncTrip Solo Traveler Knowledge Hub",
//         },
//       ],
//     },

//     twitter: {
//       card: "summary_large_image",
//       title: "Master Solo Travel with SyncTrip Guides",
//       description: "Everything you need to host trips and find your tribe. Verified, safe, and traveler-led.",
//       images: ["https://synctrip.in/og-blogs-community.jpg"],
//     },
//   };
// };
const CITY_STORIES: [string, RegExp][] = [
  ["Chandigarh", /chandigarh/i], ["Delhi", /delhi/i], ["Jaipur", /jaipur/i], ["Pune", /pune/i], ["Bangalore", /bangalore|bengaluru/i], ["Hyderabad", /hyderabad/i],
];

const Blog = async () => {
  const blogs: BlogPost[] = await BlogsApiServices.fetchAllBlogs();
  // Never save an empty list over a good one.
  if (!blogs.length) throw new Error("Blogs list could not be loaded");
  const cards = blogs.map(toCard);
  const [lead, ...rest] = cards;
  const cities = CITY_STORIES.flatMap(([city, re]) => {
    const hit = rest.find((b) => re.test(b.title) && /weekend plans/i.test(b.title));
    return hit ? [{ city, ...hit }] : [];
  });
  return (
    <div className={siteClass}>
      <Script id="blog-listing-schema" type="application/ld+json">
        {JSON.stringify({
          "@context": "https://schema.org",
          "@type": "CollectionPage",
          name: "Travel Blogs | SyncTrip",
          description: "Read expert travel blogs and destination guides curated by SyncTrip.",
          mainEntity: blogs.map((blog) => ({
            "@type": "BlogPosting",
            headline: blog.seo?.seo_title || blog.title,
            url: `https://synctrip.in/blogs/${blog.slug}`,
            image: blog.seo?.seo_image || blog.featuredImage,
            datePublished: blog.createdAt,
            author: {
              "@type": "Person",
              name: blog.author,
            },
          })),
        })}
      </Script>
      <header className={s.head}>
        <h1 className={s.h1}>Stories that inspire your next journey</h1>
        <p className={s.lead}>Weekend plans, travel guides and tips for going solo, from the SyncTrip community.</p>
      </header>

      {lead && (
        <Link href={`/blogs/${lead.slug}`} className={s.story}>
          {/* eslint-disable-next-line @next/next/no-img-element -- CDN, sized here */}
          <img src={photoUrl(lead.image, 1080, 810)} alt="" fetchPriority="high" />
          <span>
            <span className={s.when}>{[lead.topic, lead.minutes].filter(Boolean).join(", ")}</span>
            <b>{lead.title}</b>
            <p className={s.clamp} style={{ WebkitLineClamp: 3 }}>{lead.excerpt}</p>
            <span className={`${s.cta} ${s.small}`}>Read the guide</span>
          </span>
        </Link>
      )}

      {cities.length > 2 && (
        <section className={s.section} aria-labelledby="city-stories">
          <h2 id="city-stories" className={s.h2}>Weekend plans in your city</h2>
          <div className={s.cityCards}>
            {cities.map((c) => (
              <Link key={c.city} href={`/blogs/${c.slug}`} className={s.cityCard} aria-label={c.title}>
                {/* eslint-disable-next-line @next/next/no-img-element -- CDN, sized here */}
                <img src={photoUrl(c.image, 420, 560)} alt="" loading="lazy" />
                {c.city}
              </Link>
            ))}
          </div>
        </section>
      )}

      {rest.length > 0 && <StoryList posts={rest} topics={TOPICS.filter((t) => rest.some((p) => p.topic === t))} />}

      <Band title="Reading about it is step one." text="Find people nearby who want to go too. Free on Android and iOS." track={{ campaign: "blog", term: "blogs" }} />
    </div>
  );
};

export default Blog;
