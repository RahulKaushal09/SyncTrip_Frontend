import React from "react";
import Link from "next/link";
import { ArrowRight, ChevronDown, Lock, Star } from "lucide-react";
import { Band, Crumbs, Faqs, s, siteClass } from "@/components/Site/parts";
import type { Culture, Festival, Location } from "@/types";
import { areaName, bestMonths, currentSeo, paragraphs, photoUrl, type GuidePlace, type Happening, type LocationIndexRow } from "@/lib/locationPage";
import GuideGallery from "./GuideGallery";
import { AppButton, PlacesMapToggle, ShareButton } from "./GuideButtons";
import styles from "./LocationGuide.module.css";

/**
 * /location/<slug>. Rendered on the server so phones, Google and AI crawlers all get the same full
 * text; layout differences are CSS only. Only the photo viewer, map and buttons run in the browser.
 */

const IST = "Asia/Kolkata";
const day = (d: string) => new Intl.DateTimeFormat("en-IN", { timeZone: IST, day: "numeric", month: "short" }).format(new Date(d));
const dates = (from: string, to: string) => (day(from) === day(to) ? day(from) : `${day(from)} - ${day(to)}`);
const score = (r?: string) => {
  const n = parseFloat(String(r || "").split("/")[0]);
  return n > 0 && n <= 5 ? n.toFixed(1) : null;
};
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

function Section({ id, title, action, children }: { id: string; title: string; action?: React.ReactNode; children: React.ReactNode }) {
  return (
    <section className={s.section} aria-labelledby={id}>
      <div className={styles.head}><h2 id={id} className={s.h2}>{title}</h2>{action}</div>
      {children}
    </section>
  );
}

const Prose = ({ items }: { items: string[] }) => <div className={styles.prose}>{items.map((p) => <p key={p.slice(0, 60)}>{p}</p>)}</div>;

function WhenToGo({ name, best }: { name: string; best?: string }) {
  if (!best) return null;
  const months = bestMonths(best);
  return (
    <Section id="when" title="When to go">
      {months.length > 0 && (
        <ol className={styles.months} aria-hidden="true">
          {MONTHS.map((m, i) => <li key={m} data-best={months.includes(i)}>{m.slice(0, 3)}</li>)}
        </ol>
      )}
      <p className={s.soft}><b className={styles.ink}>{best}</b>{months.length > 0 ? ` is the best time to visit ${name}.` : ""}</p>
    </Section>
  );
}

function HappeningSection({ name, slug, happening }: { name: string; slug: string; happening: Happening }) {
  const { events, plans } = happening;
  if (!events.length && !plans.length) return null;
  return (
    <Section id="happening" title={`Who is going to ${name}`}>
      {events.map((e) => (
        <article key={e.id} className={s.agendaCard}>
          {/* eslint-disable-next-line @next/next/no-img-element -- sized by the photo CDN */}
          {e.image && <img src={photoUrl(e.image, 360, 360)} alt="" loading="lazy" />}
          <div>
            <span className={s.when}>{dates(e.startsAt, e.endsAt || e.startsAt)}</span>
            <h3 className={s.h3}><Link href={e.url} className={s.plain}>{e.title}</Link></h3>
            {(e.venueName || e.clubName) && <span className={s.soft}>{e.venueName || `By ${e.clubName}`}</span>}
            {e.soldOut ? <span className={s.full}>Sold out</span>
              : <Link href={e.url} className={`${s.cta} ${s.small}`} aria-label={`Book ${e.title}`}>{e.price ? `From ₹${e.price.toLocaleString("en-IN")}` : "Reserve a spot"}</Link>}
          </div>
        </article>
      ))}
      {plans.length > 0 && (
        <div>
          <p className={s.soft}>Free plans by SyncTrip members. They open in the app.</p>
          <ul className={styles.plans}>
            {plans.map((p) => (
              <li key={`${p.startDate}${p.endDate}`}>
                <Lock size={18} aria-hidden="true" />
                <span><b>Trip to {name}</b>{dates(p.startDate, p.endDate)}</span>
                <AppButton spot="locked_plan" slug={slug} variant="outline">Join in the app</AppButton>
              </li>
            ))}
          </ul>
        </div>
      )}
    </Section>
  );
}

function PlacesSection({ name, places }: { name: string; places: GuidePlace[] }) {
  if (!places.length) return null;
  const pins = places
    .map((p, i) => ({ id: p.id, title: p.title, lat: Number(p.coordinates?.lat), long: Number(p.coordinates?.long), number: i + 1 }))
    .filter((p) => p.lat && p.long);
  // Long lists fold after ten; a list just over that is shown whole.
  const shown = places.length > 13 ? 10 : places.length;
  const row = (p: GuidePlace, i: number) => {
      const rating = score(p.rating);
      return (
        <li key={p.id}>
          {/* eslint-disable-next-line @next/next/no-img-element -- sized by the photo CDN */}
          {p.image?.[0] && <img src={photoUrl(p.image[0], 420, 280)} alt={`${p.title}, ${name}`} loading="lazy" />}
          <div>
            <h3 className={s.h3}>{i + 1}. {p.title}</h3>
            {rating && <span className={styles.rating}><Star size={14} aria-hidden="true" /> {rating}<span className={styles.hidden}> out of 5</span></span>}
            {p.summary && <p className={s.soft}>{p.summary}</p>}
          </div>
        </li>
      );
  };
  return (
    <Section id="places" title={`${places.length} ${places.length === 1 ? "place" : "places"} to visit`} action={pins.length > 0 && <PlacesMapToggle pins={pins} />}>
      <ol className={styles.places}>{places.slice(0, shown).map(row)}</ol>
      {places.length > shown && (
        <details className={styles.more}>
          <summary>Show all {places.length} places <ChevronDown size={18} aria-hidden="true" /></summary>
          <ol className={styles.places} start={shown + 1}>{places.slice(shown).map((p, i) => row(p, i + shown))}</ol>
        </details>
      )}
    </Section>
  );
}

function Traditions({ id, title, items }: { id: string; title: string; items: (Culture | Festival)[] }) {
  if (!items.length) return null;
  return (
    <Section id={id} title={title}>
      <div>
        {items.map((x, i) => (
          <details key={`${x.name}${i}`} className={s.area} open={i === 0}>
            <summary><h3 className={styles.foldTitle}>{x.name}</h3><ChevronDown size={20} aria-hidden="true" /></summary>
            <div className={s.areaBody}><p>{x.description}</p><p className={s.fine}>{[x.timings && `When: ${x.timings}`, x.village && `Where: ${x.village}`].filter(Boolean).join(". ")}</p></div>
          </details>
        ))}
      </div>
    </Section>
  );
}

export default function LocationGuide({ location, slug, state, places, happening, nearby, stateLink, cityLinks }: {
  location: Location & { ideal_duration?: string };
  slug: string;
  state?: string | null;
  places: GuidePlace[];
  happening: Happening;
  nearby: LocationIndexRow[];
  /** The list of places in the same state, when there is one. */
  stateLink?: { name: string; href: string } | null;
  cityLinks?: React.ReactNode;
}) {
  const name = location.title;
  const seo = currentSeo(location);
  const area = areaName({ title: name, state, country: location.country });
  const region = areaName({ state, country: location.country }).split(",")[0];
  const about = paragraphs(location.fullDetails?.full_description || location.description);
  const tips = (location.fullDetails?.additional_info || []).map((t) => paragraphs(t).join(" ")).filter(Boolean);
  const allSections = (seo.sections || []).filter((x) => x?.title && x?.body);
  const sections = allSections.filter((x) => x.key !== "photo-credits");
  const credits = paragraphs(allSections.find((x) => x.key === "photo-credits")?.body);
  const faqs = (seo.faq || []).flatMap((f) => (f?.question && f?.answer ? [{ question: f.question, answer: f.answer }] : []));
  const rating = score(location.rating);
  const going = happening.events.length + happening.plans.length > 0;

  return (
    <article className={siteClass}>
      <Crumbs items={[{ label: "Home", href: "/" }, { label: "Places", href: "/explore" }, ...(stateLink ? [{ label: stateLink.name, href: stateLink.href }] : []), { label: name }]} />
      <header className={styles.top}>
        <div className={styles.head}>
          <h1 className={s.h1}>{seo.h1 || name}</h1>
          <ShareButton name={name} />
        </div>
        <p className={styles.facts}>
          <span>{area}</span>
          {rating && <span><Star size={16} aria-hidden="true" /> {rating}<span className={styles.hidden}> out of 5</span></span>}
          {location.ideal_duration && <span>Ideal stay: {location.ideal_duration}</span>}
        </p>
        <GuideGallery photos={location.photos?.length ? location.photos : location.images || []} name={name} />
      </header>

      <div className={styles.columns}>
        <aside className={styles.side}>
          <h2 className={s.h2}>Go with people, not alone.</h2>
          <p>{going ? `See who is planning ${name}, or post your dates and starting city.` : `Post your dates and starting city, and find people going to ${name}.`} Trips can start anywhere.</p>
          {going && <a href="#happening" className={s.cta}>See who is going</a>}
          <AppButton spot="plan_card" slug={slug} variant={going ? "outline" : "solid"}>Post your dates</AppButton>
        </aside>

        <div className={styles.main}>
          {about.length > 0 && (
            <Section id="about" title={`About ${name}`}>
              <Prose items={about.slice(0, 2)} />
              {about.length > 2 && <details className={styles.more}><summary>Read more <ChevronDown size={18} aria-hidden="true" /></summary><Prose items={about.slice(2)} /></details>}
            </Section>
          )}
          <WhenToGo name={name} best={location.best_time?.trim()} />
          <HappeningSection name={name} slug={slug} happening={happening} />
          <PlacesSection name={name} places={places} />
          {tips.length > 0 && <Section id="tips" title="Before you go"><ul className={styles.tips}>{tips.map((t) => <li key={t.slice(0, 60)}>{t}</li>)}</ul></Section>}
          {sections.map((x, i) => <Section key={x.key || i} id={`section-${i}`} title={x.title as string}><Prose items={paragraphs(x.body)} /></Section>)}
          <Traditions id="cultures" title={`Local culture of ${name}`} items={(location.cultures || []) as Culture[]} />
          <Traditions id="festivals" title={`Festivals of ${name}`} items={(location.festivals || []) as Festival[]} />
        </div>
      </div>

      {faqs.length > 0 && <Faqs title={`Questions about ${name}`} items={faqs} />}

      {nearby.length > 0 && (
        <Section id="more-places" title={`More places in ${region}`} action={stateLink && <Link href={stateLink.href} className={s.link}>See all of {stateLink.name}<ArrowRight size={18} aria-hidden="true" /></Link>}>
          <div className={s.pills}>{nearby.map((l) => <Link key={l.slug} href={`/location/${l.slug}`} className={s.pill}>{l.title}</Link>)}</div>
        </Section>
      )}
      {cityLinks}
      <Band title={`Going to ${name}? Find your people first.`} text="Make a plan or join one in the SyncTrip app, and get to know your group before you go." track={{ campaign: "location_page", term: `location/${slug}` }} />
      {credits.length > 0 && <p className={styles.credits}>Photos: {credits.join("; ")}</p>}
    </article>
  );
}
