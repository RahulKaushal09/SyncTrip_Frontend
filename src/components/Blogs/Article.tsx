import React from "react";
import Link from "next/link";
import { ArrowLeft, ChevronDown } from "lucide-react";
import type { BlogPost, Location } from "@/types";
import { CITY_GUIDES } from "@/data/cityGuides";
import { minutes, prepareArticle, type BlogCardData } from "@/lib/blogs";
import type { EventCard } from "@/utils/club.api.utils";
import { Band, rupees, s, siteClass } from "@/components/Site/parts";
import { formatDate, formatTime } from "@/components/Share/shareFormat";
import { photoUrl, wholePhotoUrl } from "@/utils/photoUrl";
import ShareButton from "./ShareButton";

type Props = {
  blog: BlogPost;
  locations: Partial<Location>[];
  /** The next hosted event in the city the post is about. */
  event: EventCard | null;
  next: BlogCardData[];
  /** Guide cities the post mentions. */
  cities: string[];
};

export default function Article({ blog, locations, event, next, cities }: Props) {
  const { html, headings } = prepareArticle(blog.content || "");
  const guides = CITY_GUIDES.filter((c) => cities.includes(c.citySlug));
  const date = new Date(blog.createdAt).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Kolkata" });
  const toc = headings.map((h) => <a key={h.id} href={`#${h.id}`}>{h.text}</a>);

  return (
    <div className={siteClass}>
      <header className={s.articleHead}>
        <Link href="/blogs" className={s.link}><ArrowLeft size={18} aria-hidden="true" />All stories</Link>
        <h1 className={s.h1}>{blog.title}</h1>
        <div className={s.byline}>
          <span>{[blog.author, date, minutes(blog.readTime)].filter(Boolean).join(", ")}</span>
          <ShareButton title={blog.title} text={blog.seo?.seo_description || ""} />
        </div>
      </header>

      {/* eslint-disable-next-line @next/next/no-img-element -- CDN, sized here */}
      {blog.featuredImage && <img className={s.articlePhoto} src={photoUrl(blog.featuredImage, 1280, 960)} alt={blog.title} fetchPriority="high" />}

      <div className={s.article}>
        <div>
          {headings.length > 1 && (
            <>
              <nav className={s.toc} aria-label="On this page"><b>On this page</b>{toc}</nav>
              <details className={s.tocPhone}><summary>On this page<ChevronDown size={20} aria-hidden="true" /></summary>{toc}</details>
            </>
          )}
        </div>
        <div className={s.articleMain}>
          <article className={s.prose} dangerouslySetInnerHTML={{ __html: html }} />

          {event && (
            <aside className={s.agendaCard} aria-label="Coming up nearby">
              {/* eslint-disable-next-line @next/next/no-img-element -- CDN, sized here */}
              {event.imageUrl && <img src={photoUrl(event.imageUrl, 360, 360)} alt="" loading="lazy" />}
              <div>
                <span className={s.when}>{formatDate(event.startsAt)}, {formatTime(event.startsAt)}</span>
                <h2 className={s.h3}><Link className={s.plain} href={`/share/club-event/${event.id}`}>{event.title}</Link></h2>
                <span className={s.soft}>{[event.venueName, event.locality].filter(Boolean).join(", ")}</span>
                <Link className={`${s.cta} ${s.small}`} href={`/share/club-event/${event.id}`}>{event.isFree || !event.price ? "Reserve a spot" : `Book for ${rupees(event.price)}`}</Link>
              </div>
            </aside>
          )}

          {guides.map((g) => (
            <section key={g.citySlug} className={s.section} aria-labelledby={`guide-${g.citySlug}`}>
              <h2 id={`guide-${g.citySlug}`} className={s.h2}>Things to do in {g.cityName} with people</h2>
              <div className={s.pills}>
                <Link href={`/city/${g.citySlug}`} className={s.pill}>All of {g.cityName}</Link>
                {g.activities.slice(0, 6).map((a) => <Link key={a.slug} href={`/city/${g.citySlug}/${a.slug}`} className={s.pill}>{a.navLabel}</Link>)}
              </div>
            </section>
          ))}
          {guides.length > 0 && <Link href="/friendship-app" className={s.link}>New in town? How SyncTrip helps you make friends offline</Link>}
        </div>
      </div>

      {locations.length > 0 && (
        <section className={s.section} aria-labelledby="places-in-story">
          <h2 id="places-in-story" className={s.h2}>Read more about</h2>
          <div className={s.nextCards}>
            {locations.map((l) => (
              <Link key={l.id} href={`/location/${l.slug}`} className={s.nextCard}>
                {/* eslint-disable-next-line @next/next/no-img-element -- CDN, sized here */}
                {l.photos?.[0] && <img src={wholePhotoUrl(l.photos[0], { w: 640 })} alt="" loading="lazy" />}
                <span><b>{l.title}</b><small>{[l.state, l.country].filter(Boolean).join(", ")}</small></span>
              </Link>
            ))}
          </div>
        </section>
      )}

      {next.length > 0 && (
        <section className={s.section} aria-labelledby="read-next">
          <h2 id="read-next" className={s.h2}>Read next</h2>
          <div className={s.nextCards}>
            {next.map((n) => (
              <Link key={n.slug} href={`/blogs/${n.slug}`} className={s.nextCard}>
                {/* eslint-disable-next-line @next/next/no-img-element -- CDN, sized here */}
                <img src={photoUrl(n.image, 640, 427)} alt="" loading="lazy" />
                <span><b>{n.title}</b><small>{n.minutes}</small></span>
              </Link>
            ))}
          </div>
        </section>
      )}

      <Band title="Pick one plan. Go this week." text="Find people nearby who want to go too. Free on Android and iOS." track={{ campaign: "blog", term: `blogs/${blog.slug}`, content: "post_cta" }} />
    </div>
  );
}
