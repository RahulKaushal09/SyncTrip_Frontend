import React from "react";
import Link from "next/link";
import { s, siteClass, ui } from "@/components/Site/parts";
import JoinLink from "./JoinLink";
import v from "./PlanInvite.module.css";

/** Invites that only the app can show, such as a private trip group. */
export default function OpenInApp({ path, type }: { path: string; type: string }) {
  const track = { campaign: "plan_invite", term: `invite/${type}` };
  return (
    <div className={siteClass}>
      <header className={v.head}>
        <p className={v.kind}>You have an invite</p>
        <h1 className={s.h1}>Open this one in the SyncTrip app</h1>
        <p className={s.lead}>This invite can only be seen inside the app. New to SyncTrip? Install it free, then tap your invite link again.</p>
      </header>
      <div className={s.actions}>
        <JoinLink path={path} track={{ ...track, content: "open_app" }} className={s.cta}>Open the app</JoinLink>
        <Link href="/explore/plans" className={ui.ghost}>See open plans</Link>
      </div>
    </div>
  );
}
