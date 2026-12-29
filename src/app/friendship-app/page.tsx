import type { Metadata } from "next";
import Link from "next/link";
import { ChevronDown } from "lucide-react";
import { APP_LINKS } from "@/constants/config";
import { CITY_GUIDES } from "@/data/cityGuides";
import { feedItems } from "@/lib/agenda";
import { getCityFeed } from "@/lib/cityGuideApi";
import AppBar from "@/components/CityGuide/AppBar";
import { Band, CityTiles, Faqs, HappeningCards, MoreLink, StoreLinks, s, siteClass } from "@/components/Site/parts";
import styles from "./Friendship.module.css";

/**
 * /friendship-app: the landing page for "friendship app" (40.5k/mo in India) and its
 * long tail ("friendship app india", "make friends app", "meet new people app").
 *
 * Positioning is deliberate: friends, offline, through activities. Not dating
 * and not stranger chat. Claims stay factual; store ratings are dated.
 */

export const revalidate = 1800;

const TRACK = { campaign: "friendship_app", term: "friendship-app" };

const URL = "https://synctrip.in/friendship-app";
const TITLE = "Free Friendship App in India: Make Friends Offline";
const DESCRIPTION =
  "Download SyncTrip, a free friendship app for making friends offline, not dating. Join board games, sports, outings and trips with people near you.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  keywords: [
    "friendship app", "friendship app india", "make friends app", "app to make new friends", "meet new people app",
    "best app to make friends", "make friends online not dating", "bumble bff alternative", "friendship app download",
  ].join(", "),
  alternates: { canonical: URL },
  openGraph: {
    title: TITLE,
    description: DESCRIPTION,
    url: URL,
    siteName: "SyncTrip",
    locale: "en_IN",
    type: "website",
    images: [{ url: "https://synctrip.in/og-home.png", width: 1200, height: 630, alt: "SyncTrip, the friendship app" }],
  },
  twitter: { card: "summary_large_image", site: "@synctrip", title: TITLE, description: DESCRIPTION, images: ["https://synctrip.in/og-home.png"] },
  robots: { index: true, follow: true, "max-snippet": -1, "max-image-preview": "large" },
};

const STEPS = [
  { title: "Pick something to do", text: "See what is on near you: board games, sports, movies, cafés, rides and trips." },
  { title: "Or post your own plan", text: "Say what, where and when. People nearby can ask to join." },
  { title: "Chat, then meet", text: "Everyone in the plan shares one group chat, so you know who is coming before you go." },
];

const DIFFERENCES = [
  { title: "Friends, not dates", text: "No swiping on faces. You meet people because you like doing the same thing." },
  { title: "Offline, near you", text: "Plans happen in your city, at public places like cafés and courts." },
  { title: "Something to do together", text: "A game or a match gives you something to talk about from the first minute." },
  { title: "A group chat first", text: "Say hello and sort out the details before you leave home." },
];

/** Kept to what each app is for: no prices or ratings, which go out of date. */
const APPS = [
  { name: "SyncTrip", how: "Join an activity near you, in a group", goodFor: "Doing things together: games, sports, cafés, trips" },
  { name: "Bumble BFF", how: "Browse profiles and match with people looking for friends", goodFor: "Getting to know someone in chat first" },
  { name: "Timeleft", how: "Sit down to dinner with a small group of strangers", goodFor: "One planned dinner, with the group chosen for you" },
  { name: "Meetup", how: "Join interest groups and go to the events they host", goodFor: "Larger groups around one topic, such as tech or hiking" },
];

const FAQS = [
  { question: "Is SyncTrip a dating app?", answer: "No. SyncTrip is for friendships and plans: board games, sports, cafés, nights out, rides and trips. You join a plan because of the activity, in a group." },
  { question: "Is SyncTrip free?", answer: "Yes. The app is free, and so is joining or creating plans. Some club events have a ticket price, shown on the event." },
  { question: "How do I make friends in a new city?", answer: "Do things with people regularly: weekly board games, a sports group, a running club. On SyncTrip you can join from day one, even if you know nobody. Many people come alone." },
  { question: "Is it safe to meet people from a friendship app?", answer: "Meet in public places, keep the details in the plan chat, tell a friend where you are going and arrange your own ride. You can see who has joined before you go, and report anything that does not feel right." },
  { question: "What is the best friendship app in India?", answer: "It depends on what you want. If you would rather meet people than chat online, SyncTrip is built for that: you join activities with people near you in cities like Gurgaon, Delhi and Chandigarh." },
  { question: "Is SyncTrip a good Bumble BFF alternative?", answer: "Yes, if you prefer meeting through activities over one-on-one chats. Plans are in groups, so you meet several people at once." },
  { question: "How do I download the SyncTrip friendship app?", answer: "It is on Google Play for Android and the App Store for iPhone. Tap the button for your phone on this page. The download is free." },
];

function jsonLd() {
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebPage",
        "@id": `${URL}#page`,
        url: URL,
        name: TITLE,
        description: DESCRIPTION,
        inLanguage: "en-IN",
        isPartOf: { "@type": "WebSite", name: "SyncTrip", url: "https://synctrip.in" },
        about: { "@id": `${URL}#app` },
      },
      {
        "@type": "MobileApplication",
        "@id": `${URL}#app`,
        name: "SyncTrip: Meet People & Plans",
        operatingSystem: "Android, iOS",
        applicationCategory: "SocialNetworkingApplication",
        description: DESCRIPTION,
        offers: { "@type": "Offer", price: 0, priceCurrency: "INR" },
        downloadUrl: [APP_LINKS.PLAY_STORE, APP_LINKS.APP_STORE],
        publisher: { "@type": "Organization", name: "SyncTrip", url: "https://synctrip.in" },
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: "https://synctrip.in" },
          { "@type": "ListItem", position: 2, name: "Friendship app", item: URL },
        ],
      },
      {
        "@type": "FAQPage",
        "@id": `${URL}#faq`,
        mainEntity: FAQS.map((f) => ({ "@type": "Question", name: f.question, acceptedAnswer: { "@type": "Answer", text: f.answer } })),
      },
    ],
  };
}

export default async function FriendshipAppPage() {
  const feeds = await Promise.all(CITY_GUIDES.map(async (c) => feedItems(await getCityFeed(c.citySlug, {}, 4), c.cityName)));
  const items = feeds.flat().sort((a, b) => a.at.localeCompare(b.at)).slice(0, 4);

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd()) }} />
      <div className={siteClass}>
        <header className={s.lead2}>
          <div className={s.leadText}>
            <h1 className={s.h1}>The free friendship app for making friends offline</h1>
            <p className={s.lead}>Join plans with people near you: board games, badminton, café meetups, rides and trips. Not dating, and not endless chatting.</p>
            <div className={styles.stores}><StoreLinks track={TRACK} content="hero" /></div>
            <p className={s.fine}><b>4.8 on Google Play.</b> Free on Android and iPhone.</p>
          </div>
          <div className={styles.photos}>
            {/* eslint-disable @next/next/no-img-element -- static, already compressed */}
            <img src="/home/real-cardgame.webp" alt="People playing a card game around a café table" fetchPriority="high" />
            <img src="/home/real-dinner.webp" alt="A group having dinner together" />
            <img src="/home/real-roundtable.webp" alt="Friends talking around a round table" />
            {/* eslint-enable @next/next/no-img-element */}
          </div>
        </header>

        <section className={s.section} aria-labelledby="how-title">
          <h2 id="how-title" className={s.h2}>How it works</h2>
          <ol className={styles.steps}>
            {STEPS.map((x, i) => <li key={x.title}><i aria-hidden="true">{i + 1}</i><h3 className={s.h3}>{x.title}</h3><p>{x.text}</p></li>)}
          </ol>
        </section>

        <section className={styles.why} aria-labelledby="why-title">
          <h2 id="why-title" className={s.h2}>Easier than small talk</h2>
          <div>{DIFFERENCES.map((x) => <div key={x.title}><h3 className={s.h3}>{x.title}</h3><p>{x.text}</p></div>)}</div>
        </section>

        <HappeningCards
          title="Coming up near you"
          sub="Club events and open plans on SyncTrip right now."
          items={items}
          empty={<><h3 className={s.h2}>New dates go up every week.</h3><p className={s.soft}>Get the app to hear first, or post a plan of your own.</p><Link href="/events" className={s.cta}>See all events</Link></>}
        />

        <section className={s.section} aria-labelledby="cities-title">
          <div className={s.headRow}><h2 id="cities-title" className={s.h2}>Make friends in your city</h2><MoreLink href="/events">See all events</MoreLink></div>
          <CityTiles />
          <div>
            {CITY_GUIDES.map((c) => (
              <details key={c.citySlug} className={s.area}>
                <summary>Things to do in {c.cityName}<span>{c.activities.length} guides <ChevronDown size={20} aria-hidden="true" /></span></summary>
                <div className={s.areaBody}><div>{c.activities.map((a) => <Link key={a.slug} href={`/city/${c.citySlug}/${a.slug}`}>{a.navLabel}</Link>)}</div></div>
              </details>
            ))}
          </div>
        </section>

        <section className={s.section} aria-labelledby="compare-title">
          <h2 id="compare-title" className={s.h2}>How it compares</h2>
          <table className={styles.compare}>
            <thead><tr><th scope="col">App</th><th scope="col">How you meet</th><th scope="col">Good if you want</th></tr></thead>
            <tbody>
              {APPS.map((x) => <tr key={x.name}><th scope="row">{x.name}</th><td data-label="How you meet: ">{x.how}</td><td data-label="Good if you want: ">{x.goodFor}</td></tr>)}
            </tbody>
          </table>
        </section>

        <Faqs title="Questions people ask" items={FAQS} />
        <Band title="Find something to do this week." text="Get the app and see what is on near you." track={TRACK} />
        <AppBar track={TRACK} text="Free friendship app, not dating" />
      </div>
    </>
  );
}
