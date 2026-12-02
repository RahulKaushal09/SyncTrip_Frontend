"use client";

/**
 * Leaflet + OpenStreetMap tiles (free, no Google key). Numbered markers in the day's colour; a
 * day's saved road route when the trip has one (encoded polyline), else a dashed line between stops.
 */
import { Fragment, useEffect, useMemo } from "react";
import { MapContainer, Marker, Polyline, TileLayer, Tooltip, useMap } from "react-leaflet";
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

const pin = (n: number, color: string, image: string | null) => L.divIcon({
  className: "",
  iconSize: [44, 44], iconAnchor: [22, 22],
  html: `<div style="width:44px;height:44px;border-radius:50%;border:3px solid ${color};background:#fff;box-shadow:0 4px 10px rgba(0,0,0,.25);overflow:hidden;position:relative;display:grid;place-items:center">
    ${image ? `<img src="${image}" style="width:100%;height:100%;object-fit:cover"/>` : `<span style="font:800 15px system-ui;color:${color}">${n}</span>`}
    ${image ? `<span style="position:absolute;top:-2px;right:-2px;min-width:18px;height:18px;border-radius:9px;background:${color};color:#fff;font:800 10px system-ui;display:grid;place-items:center;border:2px solid #fff">${n}</span>` : ""}
  </div>`,
});

function Fit({ points, focus }: { points: [number, number][]; focus: { lat: number; lng: number } | null }) {
  const map = useMap();
  useEffect(() => {
    if (focus) { map.flyTo([focus.lat, focus.lng], 15, { duration: 0.6 }); return; }
    if (points.length === 1) map.setView(points[0], 13);
    else if (points.length > 1) map.fitBounds(L.latLngBounds(points), { padding: [40, 40] });
  }, [map, points, focus]);
  return null;
}

export default function ItineraryMap({ days, routes, day, focus }: { days: SharedDay[]; routes: Record<string, string>; day: number | "all"; focus: { lat: number; lng: number } | null }) {
  const shown = useMemo(() => days.map((d, k) => ({ d, k })).filter(({ k }) => day === "all" || k === day), [days, day]);
  const points = useMemo(() => shown.flatMap(({ d }) => d.stops.filter((x) => x.lat != null && x.lng != null).map((x) => [x.lat as number, x.lng as number] as [number, number])), [shown]);
  return (
    <MapContainer center={points[0] || [30.73, 76.78]} zoom={12} scrollWheelZoom={false} style={{ width: "100%", height: "100%" }}>
      <TileLayer attribution="&copy; OpenStreetMap contributors" url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
      <Fit points={points} focus={focus} />
      {shown.map(({ d, k }) => {
        const color = DAY_COLORS[k % 10];
        const pts = d.stops.filter((x) => x.lat != null && x.lng != null).map((x) => [x.lat as number, x.lng as number] as [number, number]);
        const road = routes[String(k)] ? decode(routes[String(k)]) : null;
        return (
          <Fragment key={k}>
            {road ? <Polyline positions={road} pathOptions={{ color, weight: 5, opacity: 0.85 }} />
              : pts.length > 1 && <Polyline positions={pts} pathOptions={{ color, weight: 3, dashArray: "6 8", opacity: 0.9 }} />}
            {d.stops.map((x, i) => (x.lat != null && x.lng != null ? (
              <Marker key={i} position={[x.lat, x.lng]} icon={pin(i + 1, color, x.image)}>
                <Tooltip direction="top" offset={[0, -22]}>{`Day ${k + 1} · ${i + 1}. ${x.name}${x.startTime ? ` · ${x.startTime}` : ""}`}</Tooltip>
              </Marker>
            ) : null))}
          </Fragment>
        );
      })}
    </MapContainer>
  );
}
