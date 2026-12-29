import React from "react";
import QRCode from "qrcode";
import { MoreLink, s, siteClass, ui } from "@/components/Site/parts";
import { appStoreUrl, playStoreUrl } from "@/lib/storeLinks";
import JoinLink from "./JoinLink";
import v from "./PlanInvite.module.css";

export type GameInviteData = {
  game: "Blind Shot" | "Tanks";
  invited: string;
  title: string;
  image: string;
  /** Can the visitor still get into this room? */
  open: boolean;
  /** "Live now, round 3" */
  status: string;
  about: string;
  steps: [string, string][];
};

/** /share/game/<code>: a friend's game room, for people who are not in the app. */
export default async function GameInvite({ x, code, url, path }: { x: GameInviteData; code: string; url: string; path: string }) {
  const qr = await QRCode.toDataURL(url, { margin: 0, width: 300, color: { dark: "#16324F", light: "#ffffff" } }).catch(() => null);
  const track = { campaign: "game_invite", term: `share/game/${x.game.toLowerCase().replace(" ", "_")}` };
  const label = x.open ? "Join the game" : "Start your own game";
  return (
    <div className={siteClass}>
      <header className={v.head}>
        <p className={x.open ? v.kind : `${v.kind} ${v.low}`}>{x.open ? x.invited : x.status}</p>
        <h1 className={s.h1}>{x.title}</h1>
      </header>

      <div className={v.layout}>
        <figure className={v.photo} data-state="open">
          {/* eslint-disable-next-line @next/next/no-img-element -- game art, already sized */}
          <img src={x.image} alt={`${x.game}, a SyncTrip game`} width={1280} height={720} className={v.art} />
        </figure>

        <div className={v.side}>
          <div className={v.panel}>
            {x.open && (
              <div className={v.code}>
                <span>Room code</span>
                <b>{code}</b>
                <span>{x.status}</span>
              </div>
            )}
            <div className={v.phone}>
              <JoinLink path={path} track={{ ...track, content: "join" }} className={`${s.cta} ${v.wide}`}>{label}</JoinLink>
              <p>New to SyncTrip? Install it free, then tap your invite link again.</p>
            </div>
            <div className={v.laptop}>
              <div className={v.scan}>
                {/* eslint-disable-next-line @next/next/no-img-element -- inline data */}
                {qr && <img src={qr} alt="Code that opens this game on your phone" width={100} height={100} />}
                <div><h2 className={s.h2}>Play on your phone</h2><p>Point your camera here to open {x.game} in SyncTrip.</p></div>
              </div>
              <p>
                No app yet? Get it free on <a href={playStoreUrl({ ...track, content: "laptop" })} target="_blank" rel="noopener noreferrer">Android</a> or <a href={appStoreUrl({ ...track, content: "laptop" })} target="_blank" rel="noopener noreferrer">iPhone</a>, then scan again.
              </p>
            </div>
          </div>
          {x.open && <p className={v.safe}><b>Link not opening the room?</b> In the app, go to Games, then {x.game}, then Join with code.</p>}
        </div>

        <section className={`${v.about} ${v.steps}`} aria-labelledby="how-title">
          <h2 id="how-title" className={s.h2}>How {x.game} works</h2>
          <p className={v.words}>{x.about}</p>
          <ol>{x.steps.map(([a, b]) => <li key={a}><span><b>{a}</b><span>{b}</span></span></li>)}</ol>
          <MoreLink href="/games">See more games</MoreLink>
        </section>
      </div>

      <div className={ui.bar}>
        <div><b className={`${ui.barTitle} ${v.barDay}`}>{x.game}</b>{x.open && <small>Code {code}</small>}</div>
        <JoinLink path={path} track={{ ...track, content: "bar" }} className={`${s.cta} ${v.barBtn}`}>{x.open ? "Join the game" : "Play"}</JoinLink>
      </div>
    </div>
  );
}
