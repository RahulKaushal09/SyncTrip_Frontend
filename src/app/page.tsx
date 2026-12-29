import type React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { Plus_Jakarta_Sans } from "next/font/google";
import { ArrowRight, Bike, Check, QrCode, Star, Users } from "lucide-react";
import { CITY_GUIDES } from "@/data/cityGuides";
import { getAllGuideVenues, getCityFeed, venuesForGuide, type GuideVenue } from "@/lib/cityGuideApi";
import { appStoreUrl, playStoreUrl } from "@/lib/storeLinks";
import styles from "@/components/HomeV3/HomeV3.module.css";
import CityIdeas, { type CityIdea } from "@/components/HomeV3/CityIdeas";
import { CityChoice } from "@/components/Home/cityChoice";
import PauseButton from "@/components/Home/PauseButton";
import WhatsOn, { type CityOn, type OnCard } from "@/components/Home/WhatsOn";
import h from "@/components/Home/Home.module.css";
import AppBar from "@/components/CityGuide/AppBar";
import { formatTime } from "@/components/Share/shareFormat";
import { Faqs, siteClass } from "@/components/Site/parts";
import { brandFonts } from "@/fonts/brand";
import { agendaDay, feedItems } from "@/lib/agenda";
import { cityImage } from "@/lib/cityImages";
import { ClubApiService } from "@/utils/club.api.utils";
import { photoUrl } from "@/utils/photoUrl";
import LazyLoopVideo from "@/components/HomeV3/LazyLoopVideo";
import ScrollReveal from "@/components/HomeV3/ScrollReveal";
import WordCycle from "@/components/HomeV3/WordCycle";
import GetItOnPlayStore from "@/assets/icons/GetOnPlayStoreSVG.svg";
import GetItOnAppStore from "@/assets/icons/GetOnAppStore.svg";

/**
 * Homepage. The hero is the one that brings the installs, so it stays as it is
 * (HomeV3.module.css). Everything below it follows the 29 Dec 2026 design: what's on by
 * city, the meetup video, plans / events / trips, the app (SyncMap, chats, SyncTrust,
 * rewards), places by city, questions (Home.module.css).
 *
 * Keyword map (Keyword Planner, India, 12 Oct 2026; monthly searches):
 *   title/meta  make friends 1.3k, meetup groups 18.1k, social app 2.9k (india), new friends 2.9k
 *   H1          make friends · friends near me 2.9k
 *   H2s, H3s    social app / new friends (overview) · weekend plans + plans near me 720 (plans)
 *               meetup groups 18.1k + events (clubs) · group trips 1.3k + travel buddy 2.4k (trips)
 *               things to do near me 90.5k (SyncMap) · things to do with friends 590 (guides)
 *               meetups + friends near me (cities) · FAQ: how to make friends 18.1k
 * "friendship app" (40.5k) belongs to /friendship-app; "board games near me" (4.4k) and
 * "events/hangout places near me" (9.9k) belong to the city guides and venue pages.
 */

export const revalidate = 600;

// Bold display face for headings, closer to the app than the site-wide serif.
const display = Plus_Jakarta_Sans({ subsets: ["latin"], weight: ["800"], variable: "--font-home-display", display: "swap" });

const TITLE = "SyncTrip: Make Friends & Join Meetup Groups Near You";
const DESCRIPTION =
  "Free social app to make new friends near you. Join meetup groups, game nights, sports, rides and group trips in Gurgaon, Delhi NCR and Chandigarh.";

export const metadata: Metadata = {
  title: { absolute: TITLE },
  description: DESCRIPTION,
  alternates: { canonical: "https://synctrip.in" },
  openGraph: {
    title: TITLE,
    description: DESCRIPTION,
    url: "https://synctrip.in",
    siteName: "SyncTrip",
    locale: "en_IN",
    type: "website",
    images: [{ url: "https://synctrip.in/og-home.png", alt: "SyncTrip: make friends through real plans near you" }],
  },
  twitter: { card: "summary_large_image", site: "@synctrip", title: TITLE, description: DESCRIPTION, images: ["https://synctrip.in/og-home.png"] },
  robots: { index: true, follow: true, "max-snippet": -1, "max-image-preview": "large" },
};

const TRACK = { campaign: "home_v3", term: "home" };

/** Fills the moving strip between the plans and events that are live now. */
const IDEAS = [
  { title: "Need 3 for badminton at 7", image: "/home/strip-badminton.webp" },
  { title: "Sunday brunch, anyone?", image: "/home/strip-brunch.webp" },
  { title: "First day, first show. Who's in?", image: "/home/strip-movie.webp" },
  { title: "Breakfast ride to Damdama", image: null },
  { title: "5-a-side, short of 2 players", image: "/home/strip-turf.webp" },
  { title: "Weekend trip to Kasauli", image: "/home/strip-kasauli.webp" },
  { title: "Pottery class, first timers", image: "/home/strip-pottery.webp" },
];

const FEATURES = ["Plans", "Club events", "Group trips", "SyncMap", "Chats & communities", "SyncTrust", "Rewards", "City guides"];

/** Shown when a city has fewer than three things on: ideas to post, or what SyncTrip hosts in the Tricity. */
const PLAN_IDEAS: OnCard[] = [
  { title: "Need 3 for badminton at 7", image: "/city-guides/activity-pickleball.jpg" },
  { title: "Sunday brunch, anyone?", image: "/city-guides/activity-cafe-meetup.webp" },
  { title: "First day, first show. Who's in?", image: "/home/idea-movie.webp" },
].map((x) => ({ ...x, key: x.title, href: "#get-app", photo: true, when: "Plan idea", where: "Post this plan in the app" }));

/** Plans rarely have a photo of their own, so show the activity. */
function planPhoto(kind: string, title: string) {
  if (/movie|film|cinema/i.test(title)) return "/home/idea-movie.webp";
  if (/football|cricket|turf|5-a-side/i.test(title)) return "/city-guides/chandigarh-box-cricket.jpg";
  if (/bowling/i.test(title)) return "/city-guides/activity-bowling.jpg";
  return kind === "sport" ? "/city-guides/activity-pickleball.jpg" : "/city-guides/activity-cafe-meetup.webp";
}

const HOSTED: OnCard[] = [
  { title: "Board games", image: "/home/meet-group.webp", where: "We seat you with a group and teach you", href: "/city/chandigarh/gaming-board-games" },
  { title: "Paint & Pass", image: "/home/meet-paint.webp", where: "One canvas, passed around the table", href: "/city/chandigarh/workshops" },
  { title: "Pickleball and badminton", image: "/city-guides/activity-pickleball.jpg", where: "No partner needed", href: "/city/chandigarh/pickleball-badminton" },
].map((x) => ({ ...x, key: x.title, photo: true, when: "We host this" }));

const WAYS = [
  { id: "plans", name: "Plans", title: "Join weekend plans near you", href: "/explore/plans", img: "/home/way-plans.webp", alt: "A group selfie in a park with a frisbee" },
  { id: "clubs", name: "Events", title: "Meetup groups and events by local clubs", href: "/events", img: "/home/way-events.webp", alt: "Four people playing a board game in a cafe" },
  { id: "trips", name: "Trips", title: "Group trips with travel buddies", href: "/explore", img: "/home/way-trips.webp", alt: "Sunset over the hills in Kasauli" },
];

const CITY_NOTES: Record<string, string> = {
  chandigarh: "Mohali, Panchkula, Zirakpur",
  gurgaon: "Cyber Hub, Golf Course Road",
  delhi: "Hauz Khas, CP, South Delhi",
  noida: "Sector 18, 62, Greater Noida",
};

const VIBES: { title: string; img: string; slug: string }[] = [
  { title: "Board games & gaming", img: "/city-guides/gaming-loop-poster.webp", slug: "gaming-board-games" },
  { title: "Pickleball & badminton", img: "/city-guides/activity-pickleball.jpg", slug: "pickleball-badminton" },
  { title: "Turf & box cricket", img: "/city-guides/chandigarh-box-cricket.jpg", slug: "turf-football-cricket" },
  { title: "Cafés to meet people", img: "/city-guides/activity-cafe-meetup.webp", slug: "cafes-to-meet-people" },
  { title: "Nightlife", img: "/city-guides/chandigarh-nightlife.jpg", slug: "nightlife" },
  { title: "Trampoline, karting & bowling", img: "/city-guides/activity-fun-hopup.jpg", slug: "fun-activities" },
  { title: "Pottery & workshops", img: "/city-guides/workshops-pottery.jpg", slug: "workshops" },
  { title: "Runs & day trips", img: "/city-guides/activity-rafting.jpg", slug: "outdoors-running" },
];

const FAQS = [
  { q: "Can I come alone?", a: "Yes. Many people come to SyncTrip club events on their own, and there is a group chat so you can say hello." },
  { q: "Is SyncTrip free?", a: "The app is free, and so is joining or posting a plan. Events we host have a ticket price, shown before you book." },
  { q: "Is SyncTrip a dating app?", a: "No. SyncTrip is for friendships and plans. You join because of the activity, usually in a group." },
  { q: "Is it safe to meet people from SyncTrip?", a: "Plans happen in groups at public places. The map shows a rough area, never your exact spot, and you can report anything that feels off to our team." },
  { q: "How do I make friends as an adult?", a: "Show up to the same kind of thing regularly. A weekly board games table, a sports group or a running club turns strangers into familiar faces, and familiar faces into friends. SyncTrip makes that easy: join a plan or a club event near you, chat with the group, and keep meeting the people you click with." },
  { q: "How do I make new friends in a new city?", a: "Do things with the same people regularly. On SyncTrip you can join plans and events from day one, even if you don't know anyone yet." },
  { q: "Which cities is SyncTrip in?", a: "Events we host are in Chandigarh, Mohali and Panchkula. Plans are open in Delhi, Gurgaon and Noida too. Trips can start anywhere in India." },
];

function jsonLd() {
  return {
    "@context": "https://schema.org",
    "@graph": [
      { "@type": "Organization", "@id": "https://synctrip.in/#org", name: "SyncTrip", url: "https://synctrip.in", logo: "https://synctrip.in/logo_main_withoutBG.png", sameAs: ["https://www.instagram.com/synctrips"] },
      { "@type": "WebSite", name: "SyncTrip", url: "https://synctrip.in", publisher: { "@id": "https://synctrip.in/#org" } },
      {
        "@type": "MobileApplication",
        name: "SyncTrip: Meet People & Plans",
        operatingSystem: "Android, iOS",
        applicationCategory: "SocialNetworkingApplication",
        featureList: FEATURES.join(", "),
        offers: { "@type": "Offer", price: 0, priceCurrency: "INR" },
        publisher: { "@id": "https://synctrip.in/#org" },
      },
      { "@type": "FAQPage", mainEntity: FAQS.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })) },
    ],
  };
}

/** Official store badges (same artwork as the footer), Google Play first since most users are on Android. */
function StoreButtons({ content, light }: { content: string; light?: boolean }) {
  return (
    <div className={`${styles.storeRow} ${light ? styles.storeLight : ""}`}>
      <a className={styles.storeBtn} href={playStoreUrl({ ...TRACK, content })} target="_blank" rel="noopener noreferrer">
        {/* eslint-disable-next-line @next/next/no-img-element -- static SVG badge */}
        <img src={GetItOnPlayStore.src} alt="Get it on Google Play" width={160} height={48} />
      </a>
      <a className={styles.storeBtn} href={appStoreUrl({ ...TRACK, content })} target="_blank" rel="noopener noreferrer">
        {/* eslint-disable-next-line @next/next/no-img-element -- static SVG badge */}
        <img src={GetItOnAppStore.src} alt="Download on the App Store" width={144} height={48} />
      </a>
    </div>
  );
}

/** A phone with a real app screen. */
function Phone({ src, alt, children, eager, video }: { src: string; alt: string; children?: React.ReactNode; eager?: boolean; video?: string }) {
  return (
    <div className={styles.phoneStage}>
      <div className={styles.phone}>
        {/* eslint-disable-next-line @next/next/no-img-element -- static, pre-compressed screenshot */}
        <img src={src} alt={alt} width={640} height={1306} loading={eager ? "eager" : "lazy"} fetchPriority={eager ? "high" : undefined} />
        {/* Optional screen recording over the still (which stays as poster, alt text and reduced-motion view). */}
        {video && <LazyLoopVideo src={video} poster={src} />}
      </div>
      {children}
    </div>
  );
}

/** "Global Foyer Mall, Golf Course Road, Sector 43" + "Golf Course Road" → "Golf Course Road, Sector 43" */
function shortPlace(locality: string, area: string) {
  const parts = (locality || "").split(",").map((x) => x.trim()).filter(Boolean);
  const last = parts.slice(-2);
  return (last.length < 2 && area && !last.includes(area) ? [...last, area] : last).join(", ");
}

/** One part of the app: words and a phone screen. */
function Panel({ id, tone, wide, kind, title, text, points, img, alt, note }: {
  id: string; tone: string; wide?: boolean; kind: string; title: string; text: string; points: string[]; img: string; alt: string; note?: string;
}) {
  return (
    <article id={id} className={`${h.panel} ${tone} ${wide ? h.wide : ""}`}>
      <div className={h.panelText}>
        <span className={h.kind}>{kind}</span>
        <h3>{title}</h3>
        <p>{text}</p>
        <ul>{points.map((p) => <li key={p}><Check size={20} strokeWidth={2.6} aria-hidden /><span>{p}</span></li>)}</ul>
        {note && <p className={h.small}>{note}</p>}
      </div>
      <div className={h.screen}>
        {/* eslint-disable-next-line @next/next/no-img-element -- static, pre-compressed screenshot */}
        <img src={img} alt={alt} loading="lazy" />
      </div>
    </article>
  );
}

export default async function NewHomePage() {
  const citySlugs = CITY_GUIDES.map((c) => c.citySlug);
  const [feeds, venues] = await Promise.all([
    Promise.all(citySlugs.map((c) => getCityFeed(c, {}, 6))),
    getAllGuideVenues(citySlugs),
  ]);
  // Moving strip: what is live now, with two plan ideas after each so it is never empty.
  const live = feeds.flatMap((f, i) => feedItems(f, CITY_GUIDES[i].cityName)).filter((x) => !x.full).slice(0, 8).map((x) => ({
    live: true, title: x.title, href: x.href,
    meta: `${agendaDay(x.at)}, ${x.kind === "event" ? x.where.split(", ").slice(-2).join(", ") : x.where}`,
    wide: !!x.image, image: x.image ? x.image.replace("w=480", "w=280") : x.kind === "sport" ? IDEAS[0].image : IDEAS[1].image,
  }));
  const ideaCards = IDEAS.map((x) => ({ ...x, live: false, wide: false, href: "#get-app", meta: "Post this plan" }));
  const strip = Array.from({ length: Math.max(live.length, 4) }, (_, i) => [...live.slice(i, i + 1), ...ideaCards.slice(i * 2, i * 2 + 2)]).flat();

  // Popular places: hosted and featured first, then the ones with a photo.
  const rank = (v: GuideVenue) => (v.featured ? 4 : 0) + (v.syncTripHosted ? 2 : 0) + (v.photos.length ? 1 : 0);
  const ideas = CITY_GUIDES.map((c): CityIdea => {
    const own = venues.filter((x) => x.citySlug === c.citySlug).map((x) => x.venue);
    return {
      slug: c.citySlug,
      name: c.cityName,
      total: own.length,
      tiles: VIBES.map((v) => {
        const guide = c.activities.find((a) => a.slug === v.slug);
        const n = guide ? venuesForGuide(own, guide).length : 0;
        return { href: `/city/${c.citySlug}/${v.slug}`, title: v.title, note: n ? `${n} places` : "Guide", image: v.img };
      }),
      popular: own
        .filter((v) => !/day trips/i.test(v.area))
        .sort((x, y) => rank(y) - rank(x))
        .slice(0, 4)
        .map((v) => ({ slug: v.slug, name: v.name, where: shortPlace(v.locality, v.area), photo: v.photos[0] ? photoUrl(v.photos[0].src, 480, 320) : null })),
    };
  });

  // Three cards per city: what is on first, then ideas (or what we host, in the Tricity) to fill the row.
  const quiet = !feeds[citySlugs.indexOf("chandigarh")]?.events.length;
  const club = quiet ? (await ClubApiService.getPublicClubs().catch(() => [])).find((c) => /synctrip/i.test(c.name) && /chandigarh/i.test(c.name)) : null;
  const whatsOn = CITY_GUIDES.map((c, i): CityOn => {
    const tricity = c.citySlug === "chandigarh";
    const cards = feedItems(feeds[i], c.cityName).filter((x) => x.kind === "event" || !x.full).slice(0, 3).map((x): OnCard => ({
      key: x.id, href: x.href, image: x.image?.replace("w=480", "w=720") ?? (x.kind === "event" ? null : planPhoto(x.kind, x.title)), photo: x.kind !== "event", title: x.title, where: x.where, full: x.full,
      when: `${agendaDay(x.at)}${x.kind === "event" ? `, ${formatTime(x.at)}` : ""}`,
    }));
    const on = cards.length > 0;
    const fill = (tricity ? HOSTED : PLAN_IDEAS).filter((x) => !cards.some((k) => k.image === x.image));
    return {
      slug: c.citySlug,
      name: c.cityName,
      title: on ? `What's on in ${c.cityName}` : tricity ? `Next up in ${c.cityName}` : `Start something in ${c.cityName}`,
      line: tricity
        ? on ? "Hosted by us. Come alone if you like." : "The next dates are being set. Follow the SyncTrip club in the app to hear when tickets open."
        : on ? "Join one, or post your own. It is free." : "Pick an idea, set the time and place, and see who near you is in. It is free to post.",
      cards: [...cards, ...fill].slice(0, 3),
      more: tricity
        ? on ? { href: "/events", label: "See all events" } : { href: club ? `/share/club/${club.id}` : "#get-app", label: "Follow the club in the app" }
        : { href: "/explore/plans", label: "See all plans" },
    };
  });

  return (
    <div className={`${styles.page} ${display.variable}`} data-motion-root>
      <ScrollReveal />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd()) }} />

      {/* ---------- Hero ---------- */}
      <header className={styles.hero}>
        <div className={`${styles.wrap} ${styles.heroGrid}`}>
          <div className={styles.heroCopy}>
            <span className={styles.pill}>
              <span className={styles.liveDot} /> Find people for{" "}
              <WordCycle words={["board-game nights", "badminton", "movie plans", "bike rides", "café hangouts", "open mics", "weekend trips"]} />
            </span>
            <h1 className={styles.h1}>
              Make friends{" "}
              <span className={styles.underlined}>
                near you.
                <svg viewBox="0 0 200 20" preserveAspectRatio="none" aria-hidden>
                  <path pathLength={1} d="M3 13 C 50 5, 120 4, 197 10" />
                </svg>
              </span>{" "}
              Do{" "}
              <span className={styles.circled}>
                <span className={styles.grad}>real plans</span>
                <svg viewBox="0 0 300 100" preserveAspectRatio="none" aria-hidden>
                  <path pathLength={1} d="M150 8 C 60 6, 8 22, 10 52 C 12 84, 110 94, 196 90 C 268 86, 296 64, 290 40 C 284 14, 214 2, 120 10" />
                </svg>
              </span>{" "}
              together.
            </h1>
            <p className={styles.heroSub}>
              SyncTrip is the free app for meeting new people through plans in your city: sports, movies, bike rides, hangouts,
              club events and weekend trips. Join one or post your own, chat with the group, and meet for real.
            </p>
            <StoreButtons content="hero" />
            <div className={styles.trustRow}>
              <span className={styles.trust}><span className={styles.stars}>★★★★★</span> 4.8 on Google Play</span>
              <span className={styles.trust}><Star size={14} aria-hidden /> Free · Not a dating app</span>
            </div>
          </div>

          <Phone src="/home/hero-home-poster.webp" video="/home/hero-home.mp4" alt="SyncTrip app home screen: event carousel, plan categories, and new chat notifications arriving" eager>
            {/* eslint-disable @next/next/no-img-element -- static, pre-compressed photos */}
            <figure className={`${styles.polaroid} ${styles.pA}`}><img src="/home/real-roundtable.webp" alt="" /><figcaption>meetup night</figcaption></figure>
            <figure className={`${styles.polaroid} ${styles.pB} ${styles.polaroidWide}`}><img src="/home/real-dinner.webp" alt="" /><figcaption>dinner meetup</figcaption></figure>
            {/* eslint-enable @next/next/no-img-element */}
            <div className={`${styles.float} ${styles.fA}`}>
              <span className={styles.floatIcon} style={{ background: "#10b981" }}><QrCode size={16} aria-hidden /></span>
              <span><b>+₹5 · You met Rahul</b><small>Scanned at Sunday Smash Social</small></span>
            </div>
            <div className={`${styles.float} ${styles.fB}`}>
              <span className={styles.floatIcon} style={{ background: "#2785e7" }}><Users size={16} aria-hidden /></span>
              <span><b>Badminton · 3/6 joined</b><small>Thu, 8 Oct · Evening</small></span>
            </div>
          </Phone>
        </div>

        {/* ---------- What people are planning ---------- */}
        <div className={styles.marqueeWrap} aria-label="Plans on SyncTrip">
          <div className={styles.marquee}>
            {[...strip, ...strip].map((p, i) => {
              const hidden = i >= strip.length;
              return (
                <Link key={i} href={p.href} className={`${h.stripCard} ${brandFonts} ${p.live ? h.stripLive : ""}`} aria-hidden={hidden || undefined} tabIndex={hidden ? -1 : undefined}>
                  {/* eslint-disable-next-line @next/next/no-img-element -- CDN or local, already sized */}
                  {p.image ? <img src={p.image} alt="" className={p.wide ? h.stripWide : undefined} loading="lazy" /> : <i aria-hidden="true"><Bike size={42} strokeWidth={1.8} /></i>}
                  <span>
                    <small>{p.live ? "On SyncTrip" : "Plan idea"}</small>
                    <b>{p.title}</b>
                    <span>{p.meta}</span>
                  </span>
                </Link>
              );
            })}
          </div>
        </div>
      </header>

      <CityChoice first={citySlugs[0]}>
        <main className={`${siteClass} ${h.home}`}>
          <WhatsOn cities={whatsOn} />

          {/* ---------- Meetup video ---------- */}
          <section className={h.video} data-reveal aria-labelledby="reel-h">
            <LazyLoopVideo src="/home/meetup-reel.mp4" poster="/home/meetup-reel-poster.webp" />
            <div className={h.videoText}>
              <div>
                <h2 id="reel-h" className={h.big}>This is what a SyncTrip game night looks like</h2>
                <p>Strangers at 7, a group chat by 10. Board games, chess and card nights, hosted by SyncTrip clubs.</p>
              </div>
              <PauseButton className={h.pause} />
            </div>
          </section>

          {/* ---------- Plans, events, trips ---------- */}
          <section className={h.ways} aria-labelledby="all">
            <div className={h.waysHead}>
              <h2 id="all" className={h.big}>The social app for making new friends offline</h2>
              <p>Making friends is hard when nobody makes the plan. SyncTrip gives you the plan, the people and the place.</p>
            </div>
            <div>
              {WAYS.map((w) => (
                <Link key={w.id} id={w.id} href={w.href} className={h.way}>
                  {/* eslint-disable-next-line @next/next/no-img-element -- local file, already sized */}
                  <img src={w.img} alt={w.alt} width={396} height={252} loading="lazy" />
                  <div>
                    <b>{w.name}</b>
                    <h3>{w.title}</h3>
                  </div>
                  <ArrowRight size={22} aria-hidden />
                </Link>
              ))}
            </div>
          </section>

          {/* ---------- The app ---------- */}
          <section className={h.app} aria-labelledby="app-h">
            <h2 id="app-h" className={h.big}>Everything after hello is in the app</h2>
            <div className={h.panels}>
              <Panel
                id="syncmap" wide tone={h.light} kind="SyncMap" title="Things to do near you, on one map"
                text="Plans, club events and people nearby, so you can find something for tonight."
                points={["Filter by plans, events and rides", "Tap a pin for the details", "Your exact spot stays private"]}
                img="/home/app-syncmap.webp" alt="SyncMap with a board games event open"
              />
              <Panel
                id="chats" tone={h.navy} kind="Chats and communities" title="Group chats for every plan, open chats for your city"
                text="Say hello before you go, and keep talking after."
                points={["Polls, voice notes, photos and location"]}
                img="/home/app-chat.webp" alt="A badminton group chat with a poll about chai after the game"
              />
              <Panel
                id="synctrust" tone={h.cream} kind="SyncTrust" title="Know who you are meeting"
                text="Scan each other when you meet. It proves you met in person."
                points={["Reviews only from people who met you", "Reports go privately to our team"]}
                img="/home/app-synced.webp" alt="The screen after two people scan each other"
              />
              <Panel
                id="rewards" wide tone="" kind="Rewards" title="Go out, meet people, earn credit"
                text="Credit lands in your wallet and pays for part of your next event."
                points={["₹5 for every new person you meet and scan", "Up to ₹25 for reviewing a club event", "₹20 when 3 people show up to your plan"]}
                note="Up to ₹150 a month. Not cash, and it lasts 20 days."
                img="/home/app-wallet.webp" alt="The SyncTrip wallet"
              />
            </div>
          </section>

          <CityIdeas cities={ideas} />

          {/* ---------- Cities ---------- */}
          <section className={h.app} aria-labelledby="cities-h">
            <h2 id="cities-h" className={h.big} style={{ maxWidth: "none" }}>Find meetups and friends near you</h2>
            <div className={h.cities}>
              {CITY_GUIDES.map((c) => (
                <Link key={c.citySlug} href={`/city/${c.citySlug}`} className={h.city}>
                  {/* eslint-disable-next-line @next/next/no-img-element -- CDN, already sized */}
                  <img src={cityImage(c.citySlug, 640)?.src ?? c.image.src} alt="" loading="lazy" />
                  <span><b>{c.cityName}</b>{CITY_NOTES[c.citySlug]}</span>
                </Link>
              ))}
            </div>
            <p>Looking for a friendship app that gets you off your phone? <Link href="/friendship-app" className={h.inline}>See how SyncTrip works</Link></p>
          </section>

          <Faqs title="Good to know" items={FAQS.map((f) => ({ question: f.q, answer: f.a }))} />
        </main>
      </CityChoice>

      {/* ---------- Download ---------- */}
      <section id="get-app" className={`${h.end} ${brandFonts}`} aria-labelledby="final">
        {/* eslint-disable-next-line @next/next/no-img-element -- local file, already sized */}
        <img src="/events/hero.webp" alt="" loading="lazy" />
        <div className={h.endText}>
          <h2 id="final">Your next plan is one tap away.</h2>
          <StoreButtons content="final_cta" light />
        </div>
      </section>
      <AppBar track={TRACK} text="Free. 4.8 on Google Play" after="whats-on" />
    </div>
  );
}
