"use client";

/**
 * Leaflet + OpenStreetMap tiles (free, no Google key), driven directly: React owns one empty div and
 * Leaflet draws inside it. (react-leaflet 4 is built for React 18 and crashes under React 19 with
 * "removeChild ... not a child of this node", which left the map stuck on "Loading map…".)
 * Numbered markers in the day's colour; a day's saved road route (encoded polyline) when the trip has
 * one, else a dashed line between stops.
 */
import { useEffect, useRef } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import type { SharedDay } from "./ItineraryView";

const DAY_COLORS = ["#0EA5E9", "#F97316", "#8B5CF6", "#16A34A", "#E11D48", "#EAB308", "#14B8A6", "#6366F1", "#EC4899", "#84CC16"];

/** Google encoded polyline → [lat, lng][] */
function decode(str: string): [number, number][] {
  const pts: [number, number][] = []; let i = 0, lat = 0, lng = 0;
  while (i < str.length) {
    for (const which of [0, 1]) {
      let b, shift = 0, res = 0;
      do { b = str.charCodeAt(i++) - 63; res |= (b & 0x1f) << shift; shift += 5; } while (b >= 0x20);
      const d = res & 1 ? ~(res >> 1) : res >> 1;
      if (which === 0) lat += d; else lng += d;
    }
    pts.push([lat / 1e5, lng / 1e5]);
  }
  return pts;
}

const esc = (t: string) => t.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c] as string));

const pin = (n: number, color: string, image: string | null) => L.divIcon({
  className: "",
  iconSize: [44, 44], iconAnchor: [22, 22],
  html: `<div style="width:44px;height:44px;border-radius:50%;border:3px solid ${color};background:#fff;box-shadow:0 4px 10px rgba(0,0,0,.25);overflow:hidden;position:relative;display:grid;place-items:center">
    ${image ? `<img src="${esc(image)}" style="width:100%;height:100%;object-fit:cover"/>` : `<span style="font:800 15px system-ui;color:${color}">${n}</span>`}
  </div>${image ? `<span style="position:absolute;top:-4px;right:-4px;min-width:18px;height:18px;border-radius:9px;background:${color};color:#fff;font:800 10px system-ui;display:grid;place-items:center;border:2px solid #fff">${n}</span>` : ""}`,
});

type Props = { days: SharedDay[]; routes: Record<string, string>; day: number | "all"; focus: { lat: number; lng: number } | null };

export default function ItineraryMap({ days, routes, day, focus }: Props) {
  const box = useRef<HTMLDivElement>(null);
  const map = useRef<L.Map | null>(null);
  const layer = useRef<L.LayerGroup | null>(null);

  // Create once.
  useEffect(() => {
    if (!box.current || map.current) return;
    const m = L.map(box.current, { scrollWheelZoom: false, zoomControl: true }).setView([30.73, 76.78], 12);
    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", { attribution: "&copy; OpenStreetMap contributors", maxZoom: 19 }).addTo(m);
    layer.current = L.layerGroup().addTo(m);
    map.current = m;
    return () => { m.remove(); map.current = null; layer.current = null; };
  }, []);

  // Draw the chosen day(s).
  useEffect(() => {
    const m = map.current, g = layer.current;
    if (!m || !g) return;
    g.clearLayers();
    const all: [number, number][] = [];
    days.forEach((d, k) => {
      if (day !== "all" && k !== day) return;
      const color = DAY_COLORS[k % 10];
      const pts = d.stops.filter((x) => x.lat != null && x.lng != null).map((x) => [x.lat as number, x.lng as number] as [number, number]);
      all.push(...pts);
      const road = routes[String(k)] ? decode(routes[String(k)]) : null;
      if (road) L.polyline(road, { color, weight: 5, opacity: 0.85 }).addTo(g);
      else if (pts.length > 1) L.polyline(pts, { color, weight: 3, dashArray: "6 8", opacity: 0.9 }).addTo(g);
      d.stops.forEach((x, i) => {
        if (x.lat == null || x.lng == null) return;
        L.marker([x.lat, x.lng], { icon: pin(i + 1, color, x.image) })
          .bindTooltip(`Day ${k + 1} · ${i + 1}. ${esc(x.name)}${x.startTime ? ` · ${x.startTime}` : ""}`, { direction: "top", offset: [0, -22] })
          .addTo(g);
      });
    });
    const fit = () => {
      m.invalidateSize(); // the box may have just been laid out
      if (all.length === 1) m.setView(all[0], 13);
      else if (all.length > 1) m.fitBounds(L.latLngBounds(all), { padding: [40, 40], animate: false });
    };
    fit();
    const t = setTimeout(fit, 250);
    return () => clearTimeout(t);
  }, [days, routes, day]);

  // Tap a stop in the list → fly there.
  useEffect(() => {
    if (focus && map.current) map.current.flyTo([focus.lat, focus.lng], 15, { duration: 0.6 });
  }, [focus]);

  return <div ref={box} style={{ width: "100%", height: "100%" }} />;
}
