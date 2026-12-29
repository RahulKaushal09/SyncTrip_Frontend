"use client";

import React, { useState } from "react";
import Link from "next/link";
import type { BlogCardData } from "@/lib/blogs";
import { s, ui } from "@/components/Site/parts";

const FIRST = 12;

/** Every story is in the HTML; the topic and "Show more" only hide rows. */
export default function StoryList({ posts, topics }: { posts: BlogCardData[]; topics: string[] }) {
  const [topic, setTopic] = useState("");
  const [open, setOpen] = useState(false);
  const matching = posts.filter((p) => !topic || p.topic === topic);
  const visible = new Set((open ? matching : matching.slice(0, FIRST)).map((p) => p.slug));

  return (
    <section className={s.section} aria-labelledby="stories-title">
      <div className={s.headRow}>
        <h2 id="stories-title" className={s.h2}>All stories</h2>
        <div className={ui.chips} role="group" aria-label="Topic">
          {["", ...topics].map((t) => (
            <button key={t} type="button" className={ui.chip} aria-pressed={t === topic} onClick={() => { setTopic(t); setOpen(false); }}>{t || "All topics"}</button>
          ))}
        </div>
      </div>
      <div className={s.posts}>
        {posts.map((p) => (
          <Link key={p.slug} href={`/blogs/${p.slug}`} className={s.post} hidden={!visible.has(p.slug)} prefetch={false}>
            <span className={s.when}>{p.topic}</span>
            <b>{p.title}</b>
            <span className={s.clamp}>{p.excerpt}</span>
            <small>{p.minutes}</small>
          </Link>
        ))}
      </div>
      {!open && matching.length > FIRST && <div><button type="button" className={ui.ghost} onClick={() => setOpen(true)}>Show {matching.length - FIRST} more stories</button></div>}
    </section>
  );
}
