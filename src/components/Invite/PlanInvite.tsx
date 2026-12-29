import React from "react";
import Link from "next/link";
import QRCode from "qrcode";
import { ArrowRight, Backpack, Bike, CalendarDays, Clapperboard, Coffee, MapPin, Trophy, Users } from "lucide-react";
import RichText from "@/components/common/RichText";
import { MoreLink, s, siteClass, ui } from "@/components/Site/parts";
import { getAgenda } from "@/lib/agenda";
import { inArea, type InviteData, type PlanType } from "@/lib/planInvite";
import type { TripPlace } from "@/lib/tripInvite";
import { appStoreUrl, playStoreUrl } from "@/lib/storeLinks";
import JoinLink from "./JoinLink";
import v from "./PlanInvite.module.css";

const ICONS = { trips: Backpack, outing: Coffee, movies: Clapperboard, sports: Trophy, riders: Bike };
const STEPS = [
  ["Open the plan in the app", "See who posted it and look at their profile."],
  ["Ask to join", "Some plans let you in straight away. For others, the person who posted it says yes first."],
  ["Chat, then meet", "Every plan has its own chat. Fix the time and the exact spot there."],
];
const tripSteps = (asks?: boolean) => [
  ["Open the trip in the app", "See who posted it and look at their profile."],
  asks ? ["Ask to join", "Send a short note. The person who posted the trip says yes first."] : ["Join the trip", "This trip is open, so you can join straight away."],
  ["Chat, then travel", "Every trip has its own chat. Settle the travel, stay and costs there."],
];
const day = (at: string, o: Intl.DateTimeFormatOptions) => new Date(at).toLocaleDateString("en-IN", { ...o, timeZone: "Asia/Kolkata" });

/** /invite/<type>/<id>: what someone sees when a friend sends them a plan or trip and they are not in the app. */
export default async function PlanInvite({ x, type, id, url, path, there }: { x: InviteData; type: PlanType | "trips"; id: string; url: string; path: string; /** Trips: the place they go to. */ there?: TripPlace | null }) {
  const trip = type === "trips";
  const it = trip ? "trip" : "plan";
  const [agenda, qr] = await Promise.all([
    trip ? [] : getAgenda().catch(() => []),
    QRCode.toDataURL(url, { margin: 0, width: 300, color: { dark: "#16324F", light: "#ffffff" } }).catch(() => null),
  ]);
  const open = x.state === "open";
  const tricity = x.area === "tricity";
  const rest = agenda.filter((a) => a.id !== id && !a.full);
  const near = x.area ? rest.filter((a) => inArea(a.city, x.area!)) : [];
  const others = (near.length ? near : rest.filter((a) => a.kind !== "event")).slice(0, 4);
  const othersTitle = !near.length ? "Other plans you can join" : tricity ? "Coming up in Chandigarh" : "Other plans in Delhi NCR";
  const track = { campaign: "plan_invite", term: `invite/${type}` };
  const Icon = ICONS[type];
  const spots = x.left ? `${x.left} ${x.left === 1 ? "spot" : "spots"} left` : "";
  const label = x.state === "over" ? `This ${it} has already happened` : x.state === "started" ? "This trip has already started" : x.state === "full" ? `This ${it} is full` : x.invited;

  const facts = (
    <ul className={v.facts}>
      {x.day && <li><CalendarDays size={24} aria-hidden="true" /><span><b>{x.day}</b>{x.time && <span>{x.time}</span>}</span></li>}
      {x.where && <li><MapPin size={24} aria-hidden="true" /><span><b>{x.where}</b>{x.mapUrl && <a href={x.mapUrl} target="_blank" rel="noopener noreferrer nofollow">See it on the map</a>}</span></li>}
      {(x.who || (open && spots)) && (
        <li><Users size={24} aria-hidden="true" /><span>{x.who && <b>{x.who}</b>}{open && spots && <span className={v.low}>{spots}</span>}</span></li>
      )}
    </ul>
  );

  return (
    <div className={siteClass}>
      <header className={v.head}>
        <p className={open ? v.kind : `${v.kind} ${v.low}`}>{label}</p>
        <h1 className={s.h1}>{x.title}</h1>
      </header>

      <div className={v.layout}>
        <figure className={v.photo} data-state={x.state}>
          {x.photo
            // eslint-disable-next-line @next/next/no-img-element -- CDN or local, already sized
            ? <img src={x.photo.src} alt={x.photo.alt} data-whole={x.photo.whole || undefined} />
            : <i aria-hidden="true"><Icon size={84} strokeWidth={1.5} /></i>}
          {x.photo?.credit && <figcaption>Photo: <a href={x.photo.credit.url} target="_blank" rel="noopener noreferrer nofollow">{x.photo.credit.text}</a></figcaption>}
        </figure>

        <div className={v.side}>
          {open ? (
            <div className={v.panel}>
              {facts}
              <div className={v.phone}>
                <JoinLink path={path} track={{ ...track, content: "join" }} className={`${s.cta} ${v.wide}`}>Join in the app</JoinLink>
                <p>New to SyncTrip? Install it free, then tap your invite link again.</p>
              </div>
              <div className={v.laptop}>
                <div className={v.scan}>
                  {/* eslint-disable-next-line @next/next/no-img-element -- inline data */}
                  {qr && <img src={qr} alt={`Code that opens this ${it} on your phone`} width={100} height={100} />}
                  <div><h2 className={s.h2}>Join on your phone</h2><p>Point your camera here to open this {it} in SyncTrip.</p></div>
                </div>
                <p>
                  No app yet? Get it free on <a href={playStoreUrl({ ...track, content: "laptop" })} target="_blank" rel="noopener noreferrer">Android</a> or <a href={appStoreUrl({ ...track, content: "laptop" })} target="_blank" rel="noopener noreferrer">iPhone</a>, then scan again.
                </p>
              </div>
            </div>
          ) : (
            <>
              <div className={v.closed}>
                <h2 className={s.h2}>{x.state === "full" ? "No spots left here." : "Missed this one?"}</h2>
                {tricity ? (
                  <>
                    <p>We host events around Chandigarh through the week. Come alone and we seat you with a group.</p>
                    <Link href="/events" className={`${s.cta} ${v.wide}`}>See upcoming events</Link>
                  </>
                ) : (
                  <>
                    <p>{trip ? "Post your own trip. Pick your dates and a place, and others can ask to come along." : "Post the same plan for another day. Pick a date and a place, and people nearby can join you."}</p>
                    <JoinLink track={{ ...track, content: "post_plan" }} className={`${s.cta} ${v.wide}`}>Post your own {it}</JoinLink>
                    <Link href={trip ? there?.href ?? "/explore" : "/explore/plans"} className={`${ui.ghost} ${v.wide}`}>{trip ? (there ? `See the ${there.name} guide` : "See places to go") : "See other plans"}</Link>
                  </>
                )}
              </div>
              {facts}
            </>
          )}
          {open && (
            <section className={v.steps} aria-labelledby="join-title">
              <h2 id="join-title" className={s.h2}>How to join</h2>
              <ol>{(trip ? tripSteps(x.asks) : STEPS).map(([a, b]) => <li key={a}><span><b>{a}</b><span>{b}</span></span></li>)}</ol>
              <p className={v.safe}>{trip ? <><b>Travelling with someone new?</b> Meet or call before you book, and share your plan with family or a friend.</> : <><b>Meeting someone new?</b> Meet in a public place and tell a friend where you will be.</>}</p>
            </section>
          )}
        </div>

        {(x.about || !!x.likes?.length) && (
          <section className={v.about} aria-labelledby="about-title">
            <h2 id="about-title" className={s.h2}>About this {it}</h2>
            {x.about && <RichText text={x.about} as="div" className={v.words} />}
            {!!x.likes?.length && <ul className={v.likes}>{x.likes.map((l) => <li key={l}>{l}</li>)}</ul>}
            <p className={s.soft}>Written by the person who posted the {it}.</p>
          </section>
        )}
      </div>

      {trip ? (
        <section className={s.section} aria-labelledby="others-title">
          <h2 id="others-title" className={s.h2}>{there ? (there.dates.length ? `Others going to ${there.name}` : `Know ${there.name} before you go`) : "Looking for somewhere else?"}</h2>
          {there && there.dates.length > 0 && (
            <div className={`${s.lines} ${s.twoCols}`}>
              {there.dates.map((d) => (
                <Link key={d} href={`${there.href}#happening`} className={`${s.line} ${v.other}`}>
                  <span><b>{d}</b><span>{there.name}</span></span>
                  <ArrowRight size={20} aria-hidden="true" />
                </Link>
              ))}
            </div>
          )}
          {there && !there.dates.length && <p className={s.soft}>What to see, when to go and how to get there.</p>}
          <MoreLink href={there?.href ?? "/explore"}>{there ? `See the ${there.name} guide` : "See all places"}</MoreLink>
        </section>
      ) : <section className={s.section} aria-labelledby="others-title">
        <h2 id="others-title" className={s.h2}>{others.length ? othersTitle : "Looking for something else?"}</h2>
        {others.length > 0 && (
          <div className={`${s.lines} ${s.twoCols}`}>
            {others.map((a) => (
              <Link key={a.id} href={a.href} className={`${s.line} ${v.other}`}>
                <span className={v.date}><b>{day(a.at, { day: "numeric" })}</b><span>{day(a.at, { month: "short" })}</span></span>
                <span><b>{a.title}</b><span>{a.where}</span></span>
                <ArrowRight size={20} aria-hidden="true" />
              </Link>
            ))}
          </div>
        )}
        <MoreLink href={tricity ? "/events" : "/explore/plans"}>{tricity ? "See all events" : "See all plans"}</MoreLink>
      </section>}

      {open && (
        <div className={ui.bar}>
          <div><b className={`${ui.barTitle} ${v.barDay}`}>{[x.shortDay, trip ? "" : x.time.replace(/^(In the|At) /, "")].filter(Boolean).join(", ") || x.title}</b>{spots && <small className={ui.barLow}>{spots}</small>}</div>
          <JoinLink path={path} track={{ ...track, content: "bar" }} className={`${s.cta} ${v.barBtn}`}>Join in the app</JoinLink>
        </div>
      )}
    </div>
  );
}
