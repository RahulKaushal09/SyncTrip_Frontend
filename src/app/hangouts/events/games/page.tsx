import type { Metadata } from "next";
import { getActiveCities, getClubEvents, type ClubEvent } from "../../_lib/api";
import { categoryUrl, SITE } from "../../_lib/links";
import GamesBrowser from "./GamesBrowser";
import "./games.css";

/**
 * events.synctrip.in/games (1 Dec 2026): the page the Sync Games standee QR opens.
 * Only game nights run by SyncTrip's own clubs (board games, Werewolf, Mafia...), next one
 * first with one big "Book a seat". Booking goes through the normal club-event flow
 * (/share/club-event/<id>: the app if installed, web checkout otherwise).
 * The QR link never changes; new dates show up here as they're published in the panel.
 */
export const revalidate = 300;

const URL = `${categoryUrl("events")}/games`;
const TITLE = "Sync Games · Board game nights with new people | SyncTrip";
const DESCRIPTION =
  "Board games, Werewolf and Blood on the Clocktower with new people, every week in Chandigarh, Mohali and Panchkula. Come alone, a SyncTrip host makes sure you play. Book a seat in a tap.";

export const metadata: Metadata = {
  title: { absolute: TITLE },
  description: DESCRIPTION,
  alternates: { canonical: URL },
  openGraph: { title: TITLE, description: DESCRIPTION, url: URL, siteName: "SyncTrip", locale: "en_IN", type: "website", images: [{ url: "https://synctrip.in/og-home.png" }] },
};

/** Game nights from SyncTrip's own clubs ("SyncTrip Chandigarh Club", "SyncTrip Gurgaon Club"...). */
const isSyncGame = (e: ClubEvent) =>
  /^synctrip\b/i.test(e.club?.name || "")
  && e.category === "games"
  && e.activity?.slug !== "community_space"
  && +new Date(e.startsAt) > Date.now() - 2 * 3600e3;

export default async function SyncGamesPage() {
  const [all, cities] = await Promise.all([getClubEvents(100), getActiveCities()]);
  const games = all.filter(isSyncGame);

  return (
    <div className="stl p-games" id="top">
      <div className="g-top">
        <a className="g-brand" href={SITE}>
          <img src="/hangouts/img/logo.png" alt="" />
          <b>SyncTrip</b>
        </a>
        <a className="g-ig" href="https://instagram.com/synctrips" target="_blank" rel="noopener noreferrer">@synctrips</a>
      </div>

      <div className="g-grid">
      <section className="g-hero">
        <div>
          <span className="g-chip">🎲 Board games</span>
          <h1>
            <span className="g-l1">SYNC</span>
            <span className="g-l2">GAMES</span>
          </h1>
          <p className="g-lead">Board games with new people, every week. Come alone, a host makes sure you play.</p>
          <div className="g-board" aria-hidden="true">
            {["#E5484D", "#F9C846", "#3ABEF5", "#fff", "#E5484D", "#3ABEF5", "#F9C846", "#fff", "#E5484D", "#3ABEF5", "#F9C846", "#fff"].map((c, i) => (
              <i key={i} style={{ background: c }} />
            ))}
          </div>
        </div>
      </section>

      <main className="g-main" id="book">
        <GamesBrowser events={games} cities={cities} />
      </main>

        <section className="g-how">
          <h2>How it works</h2>
          <ol>
            <li><b>1</b><div><h3>Book a seat</h3><p>Pay with UPI or card. Takes a minute.</p></div></li>
            <li><b>2</b><div><h3>Say hi in the chat</h3><p>Everyone going is in one group chat on the SyncTrip app.</p></div></li>
            <li><b>3</b><div><h3>Show up and play</h3><p>A host teaches the game. No experience needed.</p></div></li>
          </ol>
        </section>

        <section className="g-faq">
          <details><summary>Can I come alone?</summary><p>Yes. Most people come on their own. The host puts you on a table and teaches the game.</p></details>
          <details><summary>Never played these games?</summary><p>No problem. Every game is explained at the start, and the first round is a practice round.</p></details>
          <details><summary>Where is my ticket?</summary><p>After you book, your QR ticket and the group chat are in the SyncTrip app. Show the QR at the venue.</p></details>
          <details><summary>Can I cancel?</summary><p>The refund rules are shown on the event before you pay. If we cancel, you always get a full refund.</p></details>
        </section>
      </div>

      <footer className="g-foot">
        <a href={SITE}>synctrip.in</a>
        <span>·</span>
        <a href={categoryUrl("events")}>All events</a>
        <span>·</span>
        <a href="https://instagram.com/synctrips" target="_blank" rel="noopener noreferrer">Instagram</a>
      </footer>
    </div>
  );
}
