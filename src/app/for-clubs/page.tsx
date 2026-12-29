import type React from "react";
import type { Metadata } from "next";
import { BadgeCheck, Check, MessageCircle, Share2, Star, Users } from "lucide-react";
import { Band, CityTiles, Faqs, s, siteClass, ui } from "@/components/Site/parts";
import c from "@/components/ForClubs/Clubs.module.css";

/**
 * Pitch page for club and community owners: why list on SyncTrip and take bookings with it.
 * Static, no data fetching. Until the apply form exists (CLUB_PANEL_WEB_APP_PLAN.md §3, /club/apply)
 * the button opens an email; change APPLY_HREF in one place when it does.
 */

const APPLY_HREF =
  "mailto:synctripofficial@gmail.com?subject=List%20my%20club%20on%20SyncTrip&body=Club%20name%3A%0AFounder%20name%3A%0AFounder%20phone%20number%3A%0ACity%3A%0AWhat%20you%20host%3A%0AInstagram%20or%20WhatsApp%20community%20link%3A%0AHow%20many%20events%20a%20month%3A";

const TITLE = "Free Booking Platform for Clubs & Event Hosts | Zero Fees | SyncTrip";
const DESCRIPTION =
  "Take event bookings and check guests in by QR with zero fees for clubs and no payment gateway of your own. SyncTrip is the free booking platform for clubs, communities and event hosts in Gurgaon, Delhi NCR and Chandigarh.";

export const metadata: Metadata = {
  title: { absolute: TITLE },
  description: DESCRIPTION,
  alternates: { canonical: "https://synctrip.in/for-clubs" },
  openGraph: {
    title: TITLE,
    description: DESCRIPTION,
    url: "https://synctrip.in/for-clubs",
    siteName: "SyncTrip",
    locale: "en_IN",
    type: "website",
    images: [{ url: "https://synctrip.in/og-home.png", alt: "SyncTrip for clubs: a free booking platform with zero fees for clubs" }],
  },
  twitter: { card: "summary_large_image", site: "@synctrip", title: TITLE, description: DESCRIPTION, images: ["https://synctrip.in/og-home.png"] },
  robots: { index: true, follow: true, "max-snippet": -1, "max-image-preview": "large" },
};

/** Keep these true: update here when they change (people and monthly numbers come from the admin panel). */
const NUMBERS = [
  ["11,000+", "people on SyncTrip"],
  ["1,000+", "active every month"],
  ["4", "cities live"],
  ["4.8★", "rating on Google Play"],
];

const TOOLS = [
  { icon: Share2, title: "A link you can share", text: "Every event gets its own page for Instagram and WhatsApp. People book from the link, even without the app." },
  { icon: MessageCircle, title: "Your own community chat", text: "Guests can join your club's chat after the event, so the group stays together." },
  { icon: Users, title: "Access for your team", text: "Add co-hosts and door volunteers. Each sees only what they need." },
  { icon: Star, title: "Ratings and reviews", text: "Good events build your club's name, and people can follow you for the next one." },
];

const STEPS = [
  ["Apply", "Tell us about your club and what you host. It takes a few minutes."],
  ["Get verified", "We check your club, so guests can trust the Verified badge."],
  ["Create your event", "Add photos, date, venue, seats and price. Publish when it looks right."],
  ["Host, then get paid", "Scan tickets at the door. Your earnings reach you 1-2 working days after the event."],
];

const COMPARE = [
  ["Cost", "Fees or a cut per ticket", "Zero fees for clubs"],
  ["Setup", "Gateway account and approvals", "No gateway of your own, publish in minutes"],
  ["Taking bookings", "Forty WhatsApp replies for one event", "One booking page with live seats"],
  ["Getting paid", "Chasing UPI screenshots", "Transferred in 1-2 working days"],
  ["Who is coming", "Names in chats, DMs and on paper", "One guest list per event"],
  ["At the door", "A printed name list", "QR scan and a live check-in count"],
  ["Bringing people back", "Hope they remember", "Followers, community chat and reviews"],
];

const KINDS = ["book clubs", "open mics", "stand-up comedy", "art workshops", "trekking groups", "language meetups", "photography walks", "founder meetups"];

const FAQS = [
  { question: "What does it cost?", answer: "Nothing. SyncTrip charges clubs no listing fee, no commission and no monthly plan, and nothing is deducted from your earnings." },
  { question: "How do I get paid?", answer: "Attendees pay through SyncTrip when they book. Within 1-2 working days after your event, the money from your bookings is transferred to you, in full. SyncTrip takes no fee from you." },
  { question: "Do I need a payment gateway?", answer: "No. You don't need a payment gateway account of your own. SyncTrip collects the booking payments and transfers them to you within 1-2 working days of the event." },
  { question: "Will SyncTrip bring me customers?", answer: "We can't promise any numbers. SyncTrip is a community that is growing at its own pace, made up of people looking for plans, often because they're new somewhere or want company. Your events are visible to them, so you may well get new faces, but treat SyncTrip first as a free booking tool." },
  { question: "Who can host on SyncTrip?", answer: "Clubs, communities and independent hosts running in-person events: board games, sports, workshops, open mics, treks and socials. We review clubs before they get the Verified badge, which keeps quality high for attendees." },
  { question: "Do my attendees need the app?", answer: "No. Every event has a shareable page where people can see details and book. Installing the app gives them tickets, reminders and your club's community chat." },
  { question: "Can my team help run it?", answer: "Yes. Add co-hosts or door volunteers with their own access. Volunteers can scan tickets and see who is coming without getting full control of the club." },
  { question: "Which cities are you in?", answer: "Gurgaon, Delhi NCR (Delhi and Noida) and Chandigarh, with Mohali, Panchkula and Zirakpur. More cities are coming, so tell us where you are." },
  { question: "Is SyncTrip only for travel?", answer: "No. The name started with trips, but today SyncTrip is a social app for plans, clubs and events: board games, sports, workshops, nights out and weekend trips. Clubs are a big part of it." },
];

function jsonLd() {
  return {
    "@context": "https://schema.org",
    "@graph": [
      { "@type": "WebPage", "@id": "https://synctrip.in/for-clubs", url: "https://synctrip.in/for-clubs", name: TITLE, description: DESCRIPTION, isPartOf: { "@type": "WebSite", name: "SyncTrip", url: "https://synctrip.in" } },
      { "@type": "FAQPage", mainEntity: FAQS.map((f) => ({ "@type": "Question", name: f.question, acceptedAnswer: { "@type": "Answer", text: f.answer } })) },
    ],
  };
}

/** Deterministic pseudo-QR so the ticket mock is decorative and never scannable. */
const QR_CELLS = (() => {
  const n = 11;
  const finder = (r: number, c: number) => (r < 3 && c < 3) || (r < 3 && c > n - 4) || (r > n - 4 && c < 3);
  return Array.from({ length: n * n }, (_, i) => {
    const r = Math.floor(i / n), c = i % n;
    return finder(r, c) || ((r * 7 + c * 13 + r * c * 3) % 5 < 2);
  });
})();

const PHOTOS = [
  ["/home/real-boardgame-cafe.webp", "People playing board games at a café", "Board games"],
  ["/home/real-chess.webp", "Two people playing chess", "Chess & cards"],
  ["/city-guides/workshops-pottery.jpg", "A pottery workshop", "Workshops"],
  ["/city-guides/gurgaon-running.jpg", "A running group in Gurgaon", "Runs & sports"],
];

function Feature({ id, title, lead, points, visual }: { id: string; title: string; lead: string; points: string[]; visual: React.ReactNode }) {
  return (
    <section id={id} className={c.feature} aria-labelledby={`${id}-h`}>
      <div className={c.stage}>{visual}</div>
      <div>
        <h2 id={`${id}-h`} className={s.h2}>{title}</h2>
        <p className={s.lead}>{lead}</p>
        <ul>{points.map((p) => <li key={p}><Check size={20} aria-hidden="true" /><span>{p}</span></li>)}</ul>
      </div>
    </section>
  );
}

export default function ForClubsPage() {
  return (
    <div className={siteClass}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd()) }} />

      <header className={c.hero}>
        <div className={c.heroText}>
          <h1 className={s.h1}>A booking platform for your club. <span>Zero fees.</span></h1>
          <p className={s.lead}>Take bookings, scan guests in by QR and keep your members in one chat. We collect the payments and send you all of your earnings.</p>
          <div className={s.actions}>
            <a href={APPLY_HREF} className={s.cta}>List your club, it&apos;s free</a>
            <a href="#how" className={ui.ghost}>See how it works</a>
          </div>
        </div>
        {/* eslint-disable-next-line @next/next/no-img-element -- local, already sized */}
        <img src="/about/group.webp" alt="Guests together at a SyncTrip board games event" width={1600} height={1000} fetchPriority="high" />
      </header>

      <section className={s.section} aria-labelledby="community">
        <h2 id="community" className={s.h2}>Be where people already look for plans</h2>
        <dl className={c.numbers}>{NUMBERS.map(([n, label]) => <div key={label}><dt>{label}</dt><dd>{n}</dd></div>)}</dl>
      </section>

      <div className={c.features}>
        <Feature
          id="booking"
          title="Bookings with nothing to set up"
          lead="Set your seats and tickets, publish, and share the link. Guests book in a few taps and get a ticket."
          points={["Free or paid, you choose for each event", "A live seat count, so you know how full you are", "No payment gateway account of your own", "All your earnings, 1-2 working days after the event"]}
          visual={<>
            <div className={c.card}>
              <div><h3>Catan evening</h3><p>Friday, 7 pm, Cyber Hub, Gurgaon</p></div>
              <div className={c.row}><span>2 tickets at ₹500</span><b>₹1,000</b></div>
              <div className={c.row}><span>Fees taken from you</span><b>₹0</b></div>
              <div className={c.row}><b>You receive</b><b>₹1,000</b></div>
            </div>
            <small>Example of one booking</small>
          </>}
        />
        <Feature
          id="door"
          title="Check guests in with a scan"
          lead="Every booking gets a ticket with a QR code. Your team scans it at the entrance and the guest list updates live."
          points={["See who is coming and who has arrived", "Volunteers can scan without full control of your club", "Guests show their ticket on their phone"]}
          visual={<>
            <div className={c.card}>
              <div className={c.qr} aria-hidden="true">{QR_CELLS.map((on, i) => <i key={i} data-on={on} />)}</div>
              <div className={c.row}><span>Priya, 2 seats</span><b>Catan evening</b></div>
              <div className={c.ok}><Check size={20} aria-hidden="true" /> Checked in, 18 of 24 here</div>
            </div>
            <small>Example of a ticket at the door</small>
          </>}
        />
        <Feature
          id="discover"
          title="Get found by people nearby"
          lead="We can't promise you a number of guests, because nobody honestly can. Your events do show up where people look for something to do."
          points={["In the city feed, on SyncMap and in the clubs list", "People follow your club and hear about your next event", "Being listed is free"]}
          // eslint-disable-next-line @next/next/no-img-element -- local, already sized
          visual={<img src="/home/app-clubs.webp" alt="The clubs list in the SyncTrip app, showing clubs in Chandigarh with follow buttons" width={640} height={1306} loading="lazy" />}
        />
        <Feature
          id="dashboard"
          title="See your whole club at a glance"
          lead="Seats sold, who is coming and who has arrived, on your phone between events."
          points={["Your next event, seats sold and check-ins on one screen", "A guest list for every event", "Your followers and rating"]}
          visual={<>
            <div className={c.card}>
              <div><h3>Gurgaon Board Games</h3><p className={c.ok}><BadgeCheck size={20} aria-hidden="true" /> Verified club</p></div>
              <div className={c.row}><span>Next event</span><b>Friday, 7 pm</b></div>
              <div className={c.row}><span>Seats sold</span><b>18 of 24</b></div>
              <div className={c.row}><span>Followers</span><b>412</b></div>
              <div className={c.row}><span>Rating</span><b>4.8★</b></div>
            </div>
            <small>Example of a club&apos;s numbers</small>
          </>}
        />
      </div>

      <section className={s.section} aria-labelledby="tools">
        <h2 id="tools" className={s.h2}>Also included</h2>
        <div className={c.tools}>{TOOLS.map(({ icon: Icon, title, text }) => <div key={title}><Icon size={28} aria-hidden="true" /><b>{title}</b><p>{text}</p></div>)}</div>
      </section>

      <section id="how" className={s.section} aria-labelledby="how-h">
        <h2 id="how-h" className={s.h2}>How it works</h2>
        <ol className={c.steps}>{STEPS.map(([a, b]) => <li key={a}><b>{a}</b><span>{b}</span></li>)}</ol>
      </section>

      <section className={c.price} aria-labelledby="price">
        <b aria-hidden="true">₹0</b>
        <div>
          <h2 id="price" className={s.h2}>No listing fee, no commission, no monthly plan</h2>
          <p>Your club page, events, tickets, guest list, QR check-in and community chat are all free. SyncTrip is a community first, and good hosts are what make it worth joining.</p>
        </div>
      </section>

      <section className={s.section} aria-labelledby="cmp">
        <h2 id="cmp" className={s.h2}>The old way and SyncTrip</h2>
        <table className={c.compare}>
          <thead><tr><th scope="col">What</th><th scope="col">WhatsApp, forms and paid tools</th><th scope="col">SyncTrip</th></tr></thead>
          <tbody>{COMPARE.map(([what, them, us]) => <tr key={what}><th scope="row">{what}</th><td data-what={what}>{them}</td><td>{us}</td></tr>)}</tbody>
        </table>
      </section>

      <section className={s.section} aria-labelledby="kinds">
        <h2 id="kinds" className={s.h2}>If people gather around it, it belongs here</h2>
        <div className={c.photos}>
          {/* eslint-disable-next-line @next/next/no-img-element -- local, already sized */}
          {PHOTOS.map(([src, alt, label]) => <figure key={src}><img src={src} alt={alt} loading="lazy" /><figcaption>{label}</figcaption></figure>)}
        </div>
        <p className={c.kinds}>Also a home for: {KINDS.join(", ")}.</p>
      </section>

      <section className={s.section} aria-labelledby="cities">
        <div><h2 id="cities" className={s.h2}>Live in and around four cities</h2><p className={s.soft}>Don&apos;t see yours? Apply anyway and tell us where you are.</p></div>
        <CityTiles />
      </section>

      <Faqs title="Questions from club owners" items={FAQS} />

      <Band title="List your club today" text="It takes a few minutes and costs nothing. Tell us what you host and we will help you set up your first event." cta={{ href: APPLY_HREF, label: "List your club, it's free" }} />
    </div>
  );
}
