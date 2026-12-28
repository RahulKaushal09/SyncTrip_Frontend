import React from "react";
import Link from "next/link";
import { CalendarDays, ChevronDown, ChevronRight, Clock, Lock, MapPin, Star, Ticket } from "lucide-react";
import CultureFestivalsSection from "@/components/PageDetails/CultureFestivalsSection";
import type { Culture, Festival, Location } from "@/types";
import { areaName, currentSeo, paragraphs, photoUrl, type GuidePlace, type Happening, type LocationIndexRow } from "@/lib/locationPage";
import GuideGallery from "./GuideGallery";
import { AppButton, PlacesMapToggle, ShareButton } from "./GuideButtons";
import styles from "./LocationGuide.module.css";

/**
 * /location/<slug>. Rendered on the server so phones, Google and AI crawlers all get the same full
 * text; layout differences are CSS only. Only the photo viewer, map and buttons run in the browser.
 */

const IST = "Asia/Kolkata";
const day = (d: string, o: Intl.DateTimeFormatOptions = { day: "numeric", month: "short" }) =>
  new Intl.DateTimeFormat("en-IN", { timeZone: IST, ...o }).format(new Date(d));
const dates = (from: string, to: string) => (day(from) === day(to) ? day(from) : `${day(from)} - ${day(to)}`);
const score = (r?: string) => {
  const n = parseFloat(String(r || "").split("/")[0]);
  return n > 0 && n <= 5 ? n.toFixed(1) : null;
};

function Section({ id, title, action, children }: { id: string; title: string; action?: React.ReactNode; children: React.ReactNode }) {
  return (
    <section className={styles.section} aria-labelledby={id}>
      <div className={styles.sectionHead}>
        <h2 id={id} className={styles.h2}>{title}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}

function HappeningSection({ name, slug, happening }: { name: string; slug: string; happening: Happening }) {
  const { events, plans } = happening;
  if (!events.length && !plans.length) return null;
  return (
    <Section id="happening" title={`Trips and events in ${name}`}>
      {events.length > 0 && (
        <div className={styles.cards}>
          {events.map((e) => (
            <Link key={e.id} href={e.url} className={styles.eventCard}>
              {e.image && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={photoUrl(e.image, 640, 360)} alt="" loading="lazy" />
              )}
              <div className={styles.eventBody}>
                <span className={styles.eventDate}><CalendarDays size={14} aria-hidden /> {dates(e.startsAt, e.endsAt || e.startsAt)}</span>
                <h3 className={styles.h3}>{e.title}</h3>
                {(e.venueName || e.clubName) && <p className={styles.small}>{e.venueName || `By ${e.clubName}`}</p>}
                <span className={styles.eventFoot}>
                  {e.soldOut ? <b>Sold out</b> : <><b>From ₹{e.price.toLocaleString("en-IN")}</b><span className={styles.eventCta}><Ticket size={14} aria-hidden /> See details</span></>}
                </span>
              </div>
            </Link>
          ))}
        </div>
      )}
      {plans.length > 0 && (
        <div className={styles.plans}>
          <h3 className={styles.h3}>Free plans by SyncTrip members</h3>
          <p className={styles.small}>People are going to {name} on these dates. Join them to travel together: plans open in the app.</p>
          <ul className={styles.planList}>
            {plans.map((p) => (
              <li key={`${p.startDate}${p.endDate}`} className={styles.planCard}>
                <span className={styles.planLock}><Lock size={16} aria-hidden /></span>
                <span className={styles.planText}><b>Trip to {name}</b><span>{dates(p.startDate, p.endDate)}</span></span>
                <AppButton spot="locked_plan" slug={slug} variant="outline">Join this plan in the app</AppButton>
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
  return (
    <Section id="places" title={`${places.length} ${places.length === 1 ? "place" : "places"} to visit in ${name}`} action={pins.length > 0 && <PlacesMapToggle pins={pins} />}>
      <ol className={styles.places}>
        {places.map((p, i) => {
          const rating = score(p.rating);
          const image = p.image?.[0];
          return (
            <li key={p.id} className={`${styles.place} ${image ? "" : styles.placePlain}`}>
              {image && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={photoUrl(image, 640, 420)} alt={`${p.title}, ${name}`} loading="lazy" />
              )}
              <div>
                <h3 className={styles.h3}>{i + 1}. {p.title}</h3>
                {rating && <span className={styles.placeRating}><Star size={13} aria-hidden /> {rating}<span className={styles.hidden}> out of 5</span></span>}
                {p.summary && <p className={styles.placeText}>{p.summary}</p>}
              </div>
            </li>
          );
        })}
      </ol>
    </Section>
  );
}

export default function LocationGuide({ location, slug, state, places, happening, nearby }: {
  location: Location & { ideal_duration?: string };
  slug: string;
  state?: string | null;
  places: GuidePlace[];
  happening: Happening;
  nearby: LocationIndexRow[];
}) {
  const name = location.title;
  const seo = currentSeo(location);
  const area = areaName({ title: name, state, country: location.country });
  const about = paragraphs(location.fullDetails?.full_description || location.description);
  const tips = (location.fullDetails?.additional_info || []).map((t) => paragraphs(t).join(" ")).filter(Boolean);
  const allSections = (seo.sections || []).filter((s) => s?.title && s?.body);
  const sections = allSections.filter((s) => s.key !== "photo-credits");
  const credits = paragraphs(allSections.find((s) => s.key === "photo-credits")?.body);
  const faqs = (seo.faq || []).filter((f) => f?.question && f?.answer);
  const rating = score(location.rating);
  const facts = [
    { icon: CalendarDays, label: "Best time", value: location.best_time },
    { icon: Clock, label: "Ideal stay", value: location.ideal_duration },
    { icon: MapPin, label: "Places to visit", value: places.length ? String(places.length) : "" },
  ].filter((f) => f.value);

  return (
    <article className={styles.page}>
      <header className={styles.header}>
        <nav aria-label="Breadcrumb" className={styles.crumbs}>
          <Link href="/">Home</Link><ChevronRight size={13} aria-hidden />
          <Link href="/explore">Explore</Link><ChevronRight size={13} aria-hidden />
          <span aria-current="page">{name}</span>
        </nav>
        <div className={styles.titleRow}>
          <div>
            <h1 className={styles.h1}>{seo.h1 || name}</h1>
            <p className={styles.area}>
              <MapPin size={15} aria-hidden /> {area}
              {rating && <span className={styles.rating}><Star size={14} aria-hidden /> {rating}<span className={styles.hidden}> out of 5</span></span>}
            </p>
          </div>
          <ShareButton name={name} />
        </div>
      </header>

      <GuideGallery photos={location.photos?.length ? location.photos : location.images || []} name={name} />

      <div className={styles.columns}>
        <aside className={styles.side}>
          <div className={styles.card}>
            {facts.length > 0 && (
              <dl className={styles.facts}>
                {facts.map(({ icon: Icon, label, value }) => (
                  <div key={label}><dt><Icon size={15} aria-hidden /> {label}</dt><dd>{value}</dd></div>
                ))}
              </dl>
            )}
            <p className={styles.cardText}>Going to {name}? Make a plan in the app and find people to travel with.</p>
            <AppButton spot="plan_card" slug={slug}>Plan this trip in the app</AppButton>
          </div>
        </aside>

        <div className={styles.main}>
          {about.length > 0 && (
            <Section id="about" title={`About ${name}`}>
              <div className={styles.prose}>
                {about.slice(0, 3).map((p) => <p key={p.slice(0, 40)}>{p}</p>)}
                {about.length > 3 && (
                  <details className={styles.more}>
                    <summary>Read more <ChevronDown size={16} aria-hidden /></summary>
                    {about.slice(3).map((p) => <p key={p.slice(0, 40)}>{p}</p>)}
                  </details>
                )}
              </div>
            </Section>
          )}

          <HappeningSection name={name} slug={slug} happening={happening} />
          <PlacesSection name={name} places={places} />

          {tips.length > 0 && (
            <Section id="tips" title={`Good to know before you go to ${name}`}>
              <ul className={styles.tips}>{tips.map((t) => <li key={t.slice(0, 60)}>{t}</li>)}</ul>
            </Section>
          )}

          {sections.map((s, i) => (
            <Section key={s.key || i} id={`section-${i}`} title={s.title as string}>
              <div className={styles.prose}>{paragraphs(s.body).map((p) => <p key={p.slice(0, 40)}>{p}</p>)}</div>
            </Section>
          ))}

          {!!location.cultures?.length && <CultureFestivalsSection data={location.cultures as Culture[]} heading={`Local Cultures of ${name}`} type="culture" />}
          {!!location.festivals?.length && <CultureFestivalsSection data={location.festivals as Festival[]} heading={`Festivals of ${name}`} type="festival" />}

          {faqs.length > 0 && (
            <Section id="questions" title={`Questions about ${name}`}>
              <div className={styles.faqs}>
                {faqs.map((f, i) => (
                  <details key={f.question} open={i === 0}>
                    <summary><h3>{f.question}</h3><ChevronDown size={18} aria-hidden /></summary>
                    <p>{f.answer}</p>
                  </details>
                ))}
              </div>
            </Section>
          )}

          {nearby.length > 0 && (
            <Section id="more-places" title={`More places in ${areaName({ state, country: location.country }).split(",")[0]}`}>
              <ul className={styles.nearby}>
                {nearby.map((l) => <li key={l.slug}><Link href={`/location/${l.slug}`}>{l.title}</Link></li>)}
              </ul>
            </Section>
          )}
          {credits.length > 0 && <p className={styles.credits}>Photos: {credits.join("; ")}</p>}
        </div>
      </div>
    </article>
  );
}
