import React from "react";
import Link from "next/link";
import { ArrowRight, Bike, ChevronDown, Clapperboard, Coffee, Ticket, Trophy } from "lucide-react";
import { agendaDay, type AgendaItem } from "@/lib/agenda";
import { formatTime } from "@/components/Share/shareFormat";
import { brandFonts } from "@/fonts/brand";
import { CITY_GUIDES } from "@/data/cityGuides";
import { appStoreUrl, playStoreUrl, type StoreTrack } from "@/lib/storeLinks";
import page from "@/components/Share/EventPage.module.css";
import s from "./Site.module.css";

/** Page frame with the brand fonts, colours and spacing. */
export const siteClass = `${page.page} ${s.site} ${brandFonts}`;
export { page as ui, s };

export function Crumbs({ items }: { items: { label: string; href?: string }[] }) {
  return (
    <nav aria-label="Breadcrumb" className={s.crumbs}>
      {items.map((c, i) => (
        <React.Fragment key={c.label}>
          {i > 0 && <span aria-hidden="true">/</span>}
          {c.href ? <Link href={c.href}>{c.label}</Link> : <span aria-current="page">{c.label}</span>}
        </React.Fragment>
      ))}
    </nav>
  );
}

export function MoreLink({ href, children }: { href: string; children: React.ReactNode }) {
  return <div><Link href={href} className={s.link}>{children}<ArrowRight size={18} aria-hidden="true" /></Link></div>;
}

/** Both stores, each tagged with the page that sent the visitor. */
export function StoreLinks({ track, content = "cta_band" }: { track: StoreTrack; content?: string }) {
  const t = { ...track, content };
  return (
    <div className={s.actions}>
      <a className={s.cta} href={playStoreUrl(t)} target="_blank" rel="noopener noreferrer">Get it on Android</a>
      <a className={s.second} href={appStoreUrl(t)} target="_blank" rel="noopener noreferrer">Get it on iPhone</a>
    </div>
  );
}

/** Closing navy box. Give it a page to go to, or a track for the store buttons. */
export function Band({ title, text, cta, track, id }: { title: string; text: React.ReactNode; cta?: { href: string; label: string }; track?: StoreTrack; id?: string }) {
  return (
    <section id={id} className={s.band}>
      <div><h2 className={s.h2}>{title}</h2><p>{text}</p></div>
      {cta ? <Link href={cta.href} className={s.cta}>{cta.label}</Link> : track ? <StoreLinks track={track} /> : null}
    </section>
  );
}

export function Faqs({ title, items, side }: { title: string; items: { question: string; answer: string }[]; side?: React.ReactNode }) {
  return (
    <section className={s.faq} aria-label={title}>
      <div className={s.faqSide}><h2 className={s.h2}>{title}</h2>{side}</div>
      <div>
        {items.map((f, i) => (
          <details key={f.question} className={page.fold} open={i === 0}>
            <summary>{f.question}<ChevronDown size={20} aria-hidden="true" /></summary>
            <p className={page.answer}>{f.answer}</p>
          </details>
        ))}
      </div>
    </section>
  );
}

const ICONS = { event: Ticket, movie: Clapperboard, hangout: Coffee, ride: Bike, sport: Trophy };

export function AgendaPhoto({ item }: { item: AgendaItem }) {
  const Icon = ICONS[item.kind];
  return item.image
    // eslint-disable-next-line @next/next/no-img-element -- CDN, sized in lib/agenda
    ? <img src={item.image} alt="" loading="lazy" style={{ objectFit: item.whole ? "contain" : "cover" }} />
    : <i className={s.blank} aria-hidden="true"><Icon size={34} strokeWidth={1.8} /></i>;
}

export const rupees = (n: number) => `₹${n.toLocaleString("en-IN")}`;
export const buyLabel = (x: AgendaItem) => (x.kind !== "event" ? "Join" : x.price ? `Book for ${rupees(x.price)}` : "Reserve a spot");

/** Rounded photo tiles that always fill whole rows of four on a laptop. */
export function Mosaic({ tiles }: { tiles: { href: string; title: string; note: string; image?: string }[] }) {
  const rows = Math.max(1, Math.ceil(tiles.length / 4));
  let extra = rows * 4 - tiles.length;
  const wide = new Set<number>();
  for (let r = 0, at = 0; r < rows; r++) {
    const twos = Math.min(2, Math.ceil(extra / (rows - r)));
    extra -= twos;
    const inRow = 4 - twos;
    if (twos) wide.add(r % 3 === 1 ? at + Math.floor(inRow / 2) : r % 3 === 2 ? at + inRow - 1 : at);
    if (twos === 2) wide.add(at + (wide.has(at) ? 1 : 0));
    at += inRow;
  }
  return (
    <div className={s.mosaic} data-odd={tiles.length % 2 === 1}>
      {tiles.map((t, i) => (
        <Link key={t.href} href={t.href} className={`${s.tile} ${wide.has(i) ? s.wide : ""}`}>
          {/* eslint-disable-next-line @next/next/no-img-element -- local, already sized */}
          {t.image && <img src={t.image} alt="" loading="lazy" />}
          <span><b>{t.title}</b><small>{t.note}</small></span>
        </Link>
      ))}
    </div>
  );
}

/** What's on soon, as sky cards. `empty` shows when there is nothing. */
export function HappeningCards({ id = "happening", title, sub, items, empty }: { id?: string; title: string; sub?: string; items: AgendaItem[]; empty: React.ReactNode }) {
  return (
    <section id={id} className={s.section} aria-labelledby={`${id}-title`}>
      <div>
        <h2 id={`${id}-title`} className={s.h2}>{title}</h2>
        {sub && items.length > 0 && <p className={s.soft}>{sub}</p>}
      </div>
      {items.length ? (
        <div className={s.agenda}>
          {items.map((x) => (
            <article key={x.id} className={s.agendaCard}>
              <AgendaPhoto item={x} />
              <div>
                <span className={s.when}>{agendaDay(x.at)}{x.kind === "event" ? `, ${formatTime(x.at)}` : ""}</span>
                <h3 className={s.h3}><Link href={x.href} className={s.plain}>{x.title}</Link></h3>
                <span className={s.soft}>{x.where}</span>
                {x.full
                  ? <span className={s.full}>{x.kind === "event" ? "Sold out" : "Full"}</span>
                  : <Link href={x.href} className={`${s.cta} ${s.small}`} aria-label={`${buyLabel(x)}: ${x.title}`}>{buyLabel(x)}</Link>}
              </div>
            </article>
          ))}
        </div>
      ) : <div className={s.panel}>{empty}</div>}
    </section>
  );
}

/** One tile per guide city, or per city's guide for one activity. */
export function CityTiles({ activity }: { activity?: string }) {
  return (
    <div className={s.cityTiles}>
      {CITY_GUIDES.map((c) => (
        <Link key={c.citySlug} href={`/city/${c.citySlug}${activity ? `/${activity}` : ""}`}>{c.cityName}<ArrowRight size={18} aria-hidden="true" /></Link>
      ))}
    </div>
  );
}
