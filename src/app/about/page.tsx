import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import AppBar from "@/components/CityGuide/AppBar";
import { Band, s, siteClass } from "@/components/Site/parts";
import styles from "./About.module.css";

/**
 * Programs like Google for Startups verify a company by its public site, so the
 * founder, the legal entity and a way to reach them have to stay on this page.
 * Keep it in step with the DPIIT deck.
 */

const URL = "https://synctrip.in/about";
const TITLE = "About SyncTrip: Founder, Team & Company";
const DESCRIPTION =
  "SyncTrip, by SyncTrip Digital Private Limited, helps people in India make friends offline through plans and club events. Meet founder Rahul Kaushal and the team.";
const TRACK = { campaign: "about", term: "about" };
const EMAIL = "synctripofficial@gmail.com";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  keywords: ["synctrip", "about synctrip", "synctrip founder", "app to make friends offline", "meet new people app india", "social app chandigarh"],
  alternates: { canonical: URL },
  openGraph: { title: TITLE, description: DESCRIPTION, url: URL, siteName: "SyncTrip", type: "website", images: [{ url: "https://synctrip.in/og-home.png", width: 1200, height: 630, alt: "SyncTrip" }] },
};

const SOCIALS = [
  { name: "Instagram", note: "@synctrips", url: "https://instagram.com/synctrips" },
  { name: "LinkedIn", note: "Company news", url: "https://linkedin.com/company/synctrip" },
  { name: "YouTube", note: "@synctripofficial", url: "https://www.youtube.com/@synctripofficial" },
  { name: "X", note: "@synctrip", url: "https://x.com/synctrip" },
];

const ALSO_ON = [
  { name: "Crunchbase", url: "https://www.crunchbase.com/organization/synctrip" },
  { name: "Wellfound", url: "https://wellfound.com/company/synctrip" },
  { name: "Pinterest", url: "https://in.pinterest.com/synctrip/" },
  { name: "Indie Hackers", url: "https://www.indiehackers.com/product/synctrip" },
  { name: "Startup Ranking", url: "https://www.startupranking.com/startup/synctrip" },
  { name: "Peerlist", url: "https://peerlist.io/synctrip/project/synctrip--finding-you-travel-buddies" },
];

const WHERE = [
  { place: "Chandigarh Tricity", title: "We host the evening", text: "Board games, Paint & Pass, badminton and more, run by our team. Come alone, and we seat you with a group.", go: "See events", href: "/events", img: "/about/hosted.webp", alt: "Two guests smiling over a card game" },
  { place: "Delhi NCR", title: "People post their own", text: "Movies, sports, cafés and rides, made by people in your part of the city. Joining is free.", go: "Browse plans", href: "/explore/plans", img: "/about/delhi.webp", alt: "India Gate in Delhi at sunset" },
  { place: "All of India", title: "Trips from anywhere", text: "Pick a place, see who else is going, and plan it together in the app.", go: "Explore places", href: "/explore", img: "/about/kasauli.webp", alt: "Hills near Kasauli at sunset" },
];

const FEEL = [
  { title: "Friends, not dates", text: "You meet through something you both like doing." },
  { title: "Know who is coming", text: "Every plan has a group chat, and people review each other only after they have met." },
  { title: "Problems reach us", text: "Reports go privately to our team." },
];

const PEOPLE = [
  { src: "/about/people-cafe.webp", alt: "A large group of SyncTrip guests standing together in a café" },
  { src: "/about/people-steps.webp", alt: "Guests on café steps holding board game boxes" },
  { src: "/about/people-frisbee.webp", alt: "A frisbee group taking a selfie in a park" },
  { src: "/about/people-table.webp", alt: "A hosted game around a big round table" },
  { src: "/about/people-puzzle.webp", alt: "Guests putting a jigsaw puzzle together" },
];

const jsonLd = {
  "@context": "https://schema.org",
  "@type": "Organization",
  name: "SyncTrip",
  legalName: "SyncTrip Digital Private Limited",
  url: "https://synctrip.in",
  logo: "https://synctrip.in/logo_main_withoutBG.png",
  sameAs: [
    "https://linkedin.com/company/synctrip",
    "https://www.crunchbase.com/organization/synctrip",
    "https://x.com/synctrip",
    "https://www.youtube.com/@synctripofficial",
    "https://instagram.com/synctrips",
  ],
  foundingDate: "2025",
  description: "A social app for meeting people in India through plans and club events, with a group chat for every plan.",
  founder: {
    "@type": "Person",
    name: "Rahul Kaushal",
    jobTitle: "Founder & Director",
    image: "https://synctrip.in/home/founder-rahul-kaushal.webp",
    alumniOf: "Punjab Engineering College, Chandigarh",
  },
  email: EMAIL,
  address: { "@type": "PostalAddress", addressLocality: "Chandigarh", addressCountry: "IN" },
};

export default function AboutPage() {
  return (
    <div className={siteClass}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />

      <header className={styles.intro}>
        <h1>We help people make friends offline.</h1>
        <p>SyncTrip is a social app from Chandigarh. You join something near you, or post your own, and meet the people who turn up.</p>
      </header>
      {/* eslint-disable @next/next/no-img-element -- local files, already sized */}
      <img className={styles.group} src="/about/group.webp" srcSet="/about/group-800.webp 800w, /about/group.webp 1600w" sizes="(max-width: 760px) 100vw, 1100px" alt="A group of SyncTrip guests making peace signs after an evening of games" fetchPriority="high" />

      <section className={styles.why}>
        <h2 className={styles.big}>Most plans die in the group chat</h2>
        <div>
          <p>Everyone says yes, nobody picks a day, and the weekend goes by. It is worse in a new city, where you may not have a group to ask.</p>
          <p>So we start with the plan. Pick something you would enjoy anyway: a board game, a badminton slot, a film, a trip. You get the plan, the people and a group chat in one place, and something to talk about from the first minute. <Link href="/friendship-app" className={s.link} style={{ display: "inline", minHeight: 0 }}>How SyncTrip works</Link></p>
        </div>
      </section>

      <section className={s.section}>
        <h2 className={styles.big}>What happens where</h2>
        <div className={styles.where}>
          {WHERE.map((w) => (
            <Link key={w.place} href={w.href}>
              <img src={w.img} alt={w.alt} loading="lazy" />
              <span className={s.when}>{w.place}</span>
              <h3>{w.title}</h3>
              <p className={s.soft}>{w.text}</p>
              <span className={styles.go}>{w.go}<ArrowRight size={18} aria-hidden="true" /></span>
            </Link>
          ))}
        </div>
      </section>

      <section className={styles.feel}>
        <h2 className={s.h2}>How we want it to feel</h2>
        <dl>{FEEL.map((f) => <div key={f.title}><dt>{f.title}</dt><dd>{f.text}</dd></div>)}</dl>
      </section>

      <section id="team" className={styles.team} aria-labelledby="team-title">
        <img src="/home/founder-rahul-kaushal.webp" alt="Rahul Kaushal, Founder & Director of SyncTrip" loading="lazy" />
        <div>
          <h2 id="team-title" className={styles.big}>Who is behind it</h2>
          <h3>Rahul Kaushal</h3>
          <b>Founder &amp; Director</b>
          <p className={s.soft}>A full-stack engineer who has worked in software for 5 years. Rahul built the app, the website and the systems behind them in-house, and leads product, engineering and club partnerships.</p>
          <p className={s.soft}>A small team of interns works alongside, and partner clubs host events of their own.</p>
        </div>
        <dl className={styles.facts}>
          <div><dt>Company</dt><dd>SyncTrip Digital Private Limited</dd></div>
          <div><dt>Recognition</dt><dd>DPIIT-recognised startup (Startup India)</dd></div>
          <div><dt>Based in</dt><dd>Chandigarh, India. Operating in Chandigarh Tricity and Delhi NCR</dd></div>
          <div><dt>Write to us</dt><dd><a href={`mailto:${EMAIL}`}>{EMAIL}</a></dd></div>
        </dl>
      </section>

      <section className={s.section}>
        <h2 className={styles.big}>Some of the people so far</h2>
        <div className={styles.people}>{PEOPLE.map((p) => <img key={p.src} src={p.src} alt={p.alt} loading="lazy" />)}</div>
      </section>
      {/* eslint-enable @next/next/no-img-element */}

      <section id="connect" className={s.section}>
        <h2 className={s.h2}>Come and say hello</h2>
        <div className={styles.social}>
          {SOCIALS.map((x) => (
            <a key={x.name} href={x.url} target="_blank" rel="me noopener noreferrer"><span><b>{x.name}</b>{x.note}</span><ArrowRight size={20} aria-hidden="true" /></a>
          ))}
        </div>
        <p className={`${s.soft} ${styles.also}`}>
          Also on {ALSO_ON.map((x, i) => (
            <React.Fragment key={x.name}>{i > 0 && ", "}<a href={x.url} target="_blank" rel="me noopener noreferrer">{x.name}</a></React.Fragment>
          ))}. Run a club? <Link href="/for-clubs">Host with SyncTrip</Link>.
        </p>
      </section>

      <Band title="Come and meet someone new." text="Free on Android and iPhone. 4.8 on Google Play." track={TRACK} />
      <AppBar track={TRACK} />
    </div>
  );
}
