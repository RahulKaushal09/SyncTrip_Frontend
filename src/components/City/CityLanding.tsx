import React from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { getCityPage, type CityPage } from "@/data/cityPages";
import { ROUTES } from "@/constants";
import { Band, Crumbs, Faqs, MoreLink, s, siteClass } from "@/components/Site/parts";
import AppBar from "@/components/CityGuide/AppBar";
import styles from "./CityLanding.module.css";

/**
 * /city/<city> for a city without a full guide yet (today: Faridabad). Answers
 * "things to do / make friends in <city>" with ideas to post, since nothing is
 * hosted there, and links on to the getaways and the nearby city guides.
 */
export default function CityLanding({ city }: { city: CityPage }) {
  const track = { campaign: `city_guide_${city.slug}`, term: city.slug };
  const nearby = city.nearby.map(getCityPage).filter((c): c is CityPage => c !== null);

  return (
    <div className={siteClass}>
      <Crumbs items={[{ label: "Home", href: "/" }, { label: city.name }]} />

      <header className={s.cityHero}>
        {/* eslint-disable @next/next/no-img-element -- local files, already sized */}
        {city.photo && (
          <img src={city.photo.src} srcSet={`${city.photo.small} 800w, ${city.photo.src} 1600w`} sizes="(max-width: 640px) 100vw, 1100px" alt={city.photo.alt} fetchPriority="high" />
        )}
        <div className={s.cityHeroText}>
          <h1 className={s.h1}>{city.h1}</h1>
          <div className={s.actions}>
            <a href="#get-app" className={s.cta}>Post a plan</a>
            <Link href={ROUTES.PLANS} className={`${s.pill} ${s.onPhoto}`} style={{ minHeight: 50 }}>See plans near you</Link>
          </div>
        </div>
      </header>

      {city.intro.map((t) => <p key={t} className={styles.intro}>{t}</p>)}

      <section className={s.section} aria-labelledby="ideas-title">
        <div>
          <h2 id="ideas-title" className={s.h2}>Start one of these</h2>
          <p className={s.soft}>Pick one and post it in the app. Change the time and place to suit you.</p>
        </div>
        <div className={styles.ideas}>
          {city.activities.map((a) => (
            <article key={a.id} className={styles.idea}>
              {a.image && <img src={a.image.src} alt={a.image.alt} loading="lazy" />}
              <h3>{a.title}</h3>
              <p className={s.soft}>{a.blurb}</p>
              {a.post && <a href="#get-app" className={styles.post}>Post: {a.post}<ArrowRight size={18} aria-hidden="true" /></a>}
            </article>
          ))}
        </div>
      </section>

      <section className={styles.areas} aria-labelledby="areas-title">
        <div>
          <h2 id="areas-title" className={s.h2}>Which side of town?</h2>
          <p>{city.localitiesNote}</p>
        </div>
        <ul>{city.localities.map((l) => <li key={l}>{l}</li>)}</ul>
      </section>

      <section className={s.section} aria-labelledby="getaways-title">
        <h2 id="getaways-title" className={s.h2}>Get out for a day or two</h2>
        <div className={styles.trips}>
          {city.getaways.map((g) => (
            <Link key={g.slug} href={`/location/${g.slug}`} className={styles.trip}>
              {g.image && <img src={g.image} alt="" loading="lazy" />}
              <span className={s.when}>{g.distance}</span>
              <b>{g.name}</b>
              <small>{g.note}</small>
            </Link>
          ))}
        </div>
      </section>

      <section className={s.section} aria-labelledby="nearby-title">
        <h2 id="nearby-title" className={s.h2}>Close by in Delhi NCR</h2>
        <div className={styles.near}>
          {nearby.map((c) => (
            <Link key={c.slug} href={`/city/${c.slug}`} className={s.tile}>
              <img src={`/city-guides/faridabad-near-${c.slug}.webp`} alt="" loading="lazy" />
              <span><b>{c.name}</b></span>
            </Link>
          ))}
        </div>
        {/* eslint-enable @next/next/no-img-element */}
        {city.reads.map((r) => <MoreLink key={r.slug} href={`/blogs/${r.slug}`}>{r.title}</MoreLink>)}
      </section>

      <Faqs title={`New to ${city.name}?`} items={city.faqs} />

      <Band id="get-app" title="Don't wait for your group chat to agree." text={`Post what you want to do in ${city.name}. People who are free can join.`} track={track} />

      {city.credits && (
        <p className={s.fine}>
          Photos:{" "}
          {city.credits.map((c, i) => (
            <React.Fragment key={c.url}>{i > 0 && "; "}{c.label} by <a href={c.url} target="_blank" rel="noopener noreferrer nofollow">{c.author} ({c.license})</a></React.Fragment>
          ))}.
        </p>
      )}
      <AppBar track={track} text={`Find people to go with in ${city.name}`} />
    </div>
  );
}
