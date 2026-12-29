import React from "react";
import Link from "next/link";
import { Moon, Sun } from "lucide-react";
import { GAMES, type Game } from "@/data/games";
import type { AgendaItem } from "@/lib/agenda";
import { Band, CityTiles, Crumbs, Faqs, HappeningCards, MoreLink, s, siteClass } from "@/components/Site/parts";
import GamePicker, { GameArt } from "./GamePicker";
import RolePicker from "./RolePicker";
import gs from "./Games.module.css";

const tile = ({ slug, name, boxArt, tagline, players, time }: Game) => ({ slug, name, boxArt, tagline, players, time });
const Steps = ({ items, from = 1, className = "" }: { items: string[]; from?: number; className?: string }) => (
  <ol className={`${gs.steps} ${className}`} start={from}>{items.map((t, i) => <li key={t}><i aria-hidden="true">{from + i}</i><span>{t}</span></li>)}</ol>
);

function Upcoming({ title, items }: { title: string; items: AgendaItem[] }) {
  return (
    <HappeningCards
      title={title}
      sub="Hosted by SyncTrip clubs. Many people come alone."
      items={items}
      empty={<><h3 className={s.h2}>New dates go up every week.</h3><p className={s.soft}>See everything that is on, or get the app to hear first.</p><Link href="/events" className={s.cta}>See all events</Link></>}
    />
  );
}

/** One game: roles for your group size, how a round works, how to win, tips and where to play. */
export function GameView({ game, items }: { game: Game; items: AgendaItem[] }) {
  const related = game.related.flatMap((slug) => GAMES.find((g) => g.slug === slug) ?? []);
  return (
    <div className={siteClass}>
      <Crumbs items={[{ label: "Home", href: "/" }, { label: "Games", href: "/games" }, { label: game.name }]} />
      <header className={gs.hero}>
        <div className={gs.heroText}>
          <h1 className={`${s.h1} ${gs.white}`}>{game.h1}</h1>
          <p>{game.tagline}</p>
          <div><span>{game.players}</span><span>{game.time.replace("~", "About ")}</span></div>
        </div>
        <GameArt game={tile(game)} />
      </header>
      <div className={gs.intro}>{game.intro.map((t) => <p key={t}>{t}</p>)}</div>

      {game.counts ? <RolePicker sides={game.sides} counts={game.counts} /> : (
        <section className={s.section} aria-labelledby="roles-title">
          <h2 id="roles-title" className={s.h2}>Who is who in {game.name}</h2>
          <div className={s.three}>{game.sides.map((x) => <div key={x.name}><h3 className={s.h3}>{x.name}</h3><p>{x.text}</p></div>)}</div>
        </section>
      )}

      <section className={s.section} aria-labelledby="how-title">
        <h2 id="how-title" className={s.h2}>How to play {game.name}</h2>
        {game.phases ? (
          <>
            <p className={gs.setup}><b>First, deal the roles.</b> {game.phases.setup}</p>
            <div className={gs.phases}>
              <div className={gs.night}><Moon size={34} aria-hidden="true" /><h3>Night</h3><Steps items={game.phases.night} /></div>
              <div><Sun size={34} aria-hidden="true" /><h3>Day</h3><Steps items={game.phases.day} from={game.phases.night.length + 1} /></div>
            </div>
          </>
        ) : <Steps items={game.howToPlay} className={gs.plainSteps} />}
      </section>

      <section className={s.section} aria-labelledby="win-title">
        <h2 id="win-title" className={s.h2}>How to win</h2>
        <div className={gs.wins}>
          {game.winning.map((x) => {
            const [, who, how] = x.match(/^(.*?\bwins?\b) (.+)$/) ?? [null, x, ""];
            return <div key={x}><b>{who}</b>{how && <span>{how}</span>}</div>;
          })}
        </div>
      </section>

      <section className={s.section} aria-labelledby="tips-title">
        <h2 id="tips-title" className={s.h2}>Tips for your first game</h2>
        <div className={gs.tips}>{game.tips.map((t) => <p key={t}>{t}</p>)}</div>
      </section>

      <Upcoming title="Come and play" items={items} />
      <Faqs title={`${game.name}: questions people ask`} items={game.faqs} />

      <section className={s.section} aria-labelledby="more-title">
        <div className={s.headRow}><h2 id="more-title" className={s.h2}>Try these next</h2><MoreLink href="/games">All games</MoreLink></div>
        <div className={gs.next}>
          {related.map((g) => <Link key={g.slug} href={`/games/${g.slug}`}><GameArt game={tile(g)} /><span><b>{g.name}</b><small>{g.players}</small></span></Link>)}
        </div>
      </section>

      <section className={s.section} aria-labelledby="cities-title">
        <h2 id="cities-title" className={s.h2}>Board game cafés by city</h2>
        <CityTiles activity="gaming-board-games" />
      </section>
      <Band title="Find people to play with" text="See board games near you, or post your own table. Free on Android and iPhone." track={{ campaign: "games", term: game.slug }} />
    </div>
  );
}

/** /games: every game, plus the next dates. */
export function GamesHubView({ items }: { items: AgendaItem[] }) {
  return (
    <div className={siteClass}>
      <header className={s.lead2}>
        <div className={s.leadText}>
          <h1 className={s.h1}>Social deduction and party games to play with friends</h1>
          <p className={s.lead}>Mafia, Werewolf, Secret Hitler and more: simple rules, how many people you need, and where to play with a group near you.</p>
        </div>
        {/* eslint-disable-next-line @next/next/no-img-element -- static, already compressed */}
        <img className={gs.photo} src="/home/real-boardgame-cafe.webp" alt="People playing board games in a café at a SyncTrip event" fetchPriority="high" />
      </header>

      <section className={s.section} aria-labelledby="games-title">
        <h2 id="games-title" className={s.h2}>Rules for the best party games</h2>
        <GamePicker games={GAMES.map(tile)} />
      </section>

      <Upcoming title="Board games coming up" items={items} />
      <section className={s.section} aria-labelledby="cities-title">
        <h2 id="cities-title" className={s.h2}>Board game cafés by city</h2>
        <CityTiles activity="gaming-board-games" />
      </section>
      <Faqs title="Good to know" items={GAMES_HUB_FAQS} />
      <Band title="Find people to play with" text="See board games near you, or post your own table. Free on Android and iPhone." track={{ campaign: "games", term: "hub" }} />
    </div>
  );
}

export const GAMES_HUB_FAQS = [
  { question: "What are social deduction games?", answer: "Games where players have hidden roles and some of them are lying. The rest of the table has to work out who to trust through discussion and votes. Mafia, Werewolf, Secret Hitler, Avalon and Blood on the Clocktower are the best-known." },
  { question: "What are the best party games for adults?", answer: "For big groups: Mafia, Werewolf and Blood on the Clocktower. For 5-10 players: Secret Hitler and Avalon. For quick rounds: Spyfall and Coup." },
  { question: "Which game is best for beginners?", answer: "Mafia or Werewolf. They need no materials beyond a deck of cards, and the rules take two minutes to explain. Spyfall and Coup are also quick to learn." },
  { question: "Can I come alone?", answer: "Yes. At our events we seat you with a group and teach you the game." },
  { question: "Where can I find people to play board games with?", answer: "Join a SyncTrip board games event at a café, or post your own plan in the app and let people nearby join. Many people come alone." },
];
