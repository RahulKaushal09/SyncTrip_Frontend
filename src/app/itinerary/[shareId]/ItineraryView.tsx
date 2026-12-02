"use client";

/** Day tabs + map + timeline for a shared itinerary. The map loads in the browser only (Leaflet). */
import dynamic from "next/dynamic";
import { useMemo, useState } from "react";
import s from "./itinerary.module.css";

export type SharedStop = {
  name: string; image: string | null; lat: number | null; lng: number | null; aiPlace?: boolean;
  startTime?: string; endTime?: string; activity?: string; openingHours?: string; bestTime?: string; tip?: string;
};
export type SharedDay = { dayNumber: number; date?: string; title?: string; stops: SharedStop[] };
export type SharedItinerary = {
  title: string; summary?: string; tips?: string[]; locationName: string; isTrip?: boolean;
  startDate?: string | null; endDate?: string | null; cover?: string | null;
  routes?: Record<string, string>; days: SharedDay[];
};

export const DAY_COLORS = ["#0EA5E9", "#F97316", "#8B5CF6", "#16A34A", "#E11D48", "#EAB308", "#14B8A6", "#6366F1", "#EC4899", "#84CC16"];

const ItineraryMap = dynamic(() => import("./ItineraryMap"), { ssr: false, loading: () => <div className={s.mapLoading}>Loading map…</div> });

const dayLabel = (d: SharedDay, k: number) => {
  const when = d.date ? new Date(d.date).toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" }) : "";
  return { top: `Day ${k + 1}`, sub: when };
};

export default function ItineraryView({ it }: { it: SharedItinerary }) {
  const [day, setDay] = useState<number | "all">(0);
  const [focus, setFocus] = useState<{ lat: number; lng: number; key: string } | null>(null);
  const [open, setOpen] = useState<Record<string, boolean>>({});
  const shown = useMemo(() => (day === "all" ? it.days.map((d, k) => ({ d, k })) : [{ d: it.days[day], k: day }]), [day, it.days]);

  return (
    <section className={s.body}>
      <div className={s.tabs} role="tablist">
        <button type="button" role="tab" aria-selected={day === "all"} className={day === "all" ? s.tabOn : s.tab} onClick={() => { setDay("all"); setFocus(null); }}>
          <b>All days</b><small>{it.days.length} days</small>
        </button>
        {it.days.map((d, k) => {
          const l = dayLabel(d, k);
          return (
            <button key={k} type="button" role="tab" aria-selected={day === k} className={day === k ? s.tabOn : s.tab} style={day === k ? { background: DAY_COLORS[k % 10], borderColor: DAY_COLORS[k % 10] } : undefined} onClick={() => { setDay(k); setFocus(null); }}>
              <b>{l.top}</b>{l.sub && <small>{l.sub}</small>}
            </button>
          );
        })}
      </div>

      <div className={s.grid}>
        <div className={s.mapWrap}>
          <ItineraryMap days={it.days} routes={it.routes || {}} day={day} focus={focus} />
        </div>

        <div className={s.timeline}>
          {shown.map(({ d, k }) => (
            <div key={k} className={s.dayBlock}>
              <div className={s.dayHead}>
                <span className={s.dayDot} style={{ background: DAY_COLORS[k % 10] }}>{k + 1}</span>
                <div>
                  <b>Day {k + 1}{d.title ? ` · ${d.title}` : ""}</b>
                  {dayLabel(d, k).sub && <small>{dayLabel(d, k).sub}</small>}
                </div>
              </div>
              {!d.stops.length && <p className={s.rest}>A free day. Explore at your own pace.</p>}
              <ol className={s.stops}>
                {d.stops.map((st, i) => {
                  const key = `${k}-${i}`;
                  const long = (st.activity?.length || 0) > 110 || !!st.tip || !!st.bestTime;
                  return (
                    <li key={key} className={s.stop} onClick={() => st.lat != null && st.lng != null && setFocus({ lat: st.lat, lng: st.lng, key })}>
                      <span className={s.num} style={{ borderColor: DAY_COLORS[k % 10], color: DAY_COLORS[k % 10] }}>{i + 1}</span>
                      <div className={s.stopBody}>
                        {st.startTime && <span className={s.time} style={{ color: DAY_COLORS[k % 10] }}>🕒 {st.startTime}{st.endTime ? ` - ${st.endTime}` : ""}</span>}
                        <h3>{st.name}</h3>
                        {st.activity && <p className={open[key] ? s.textOpen : s.text}>{st.activity}</p>}
                        {st.openingHours && <p className={s.small}>Opening hours: {st.openingHours}</p>}
                        {open[key] && st.bestTime && <p className={s.small}>⭐ {st.bestTime}</p>}
                        {open[key] && st.tip && <p className={s.small}>💡 {st.tip}</p>}
                        {long && (
                          <button type="button" className={s.more} onClick={(e) => { e.stopPropagation(); setOpen((o) => ({ ...o, [key]: !o[key] })); }}>
                            {open[key] ? "Show less" : "Show more"}
                          </button>
                        )}
                      </div>
                      {st.image
                        ? <img className={s.thumb} src={st.image} alt="" loading="lazy" />
                        : <img className={s.thumb} src="/itinerary/place.png" alt="" loading="lazy" />}
                    </li>
                  );
                })}
              </ol>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
