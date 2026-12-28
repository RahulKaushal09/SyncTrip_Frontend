"use client";

import { useMemo } from "react";
import { MapContainer, Marker, Popup, TileLayer } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import styles from "./LocationGuide.module.css";

export type MapPin = { id: string; title: string; lat: number; long: number; number: number };

/** Numbered pins that match the order of the list below the map. */
export default function GuideMap({ pins }: { pins: MapPin[] }) {
  const bounds = useMemo(() => L.latLngBounds(pins.map((p) => [p.lat, p.long])), [pins]);
  return (
    <MapContainer bounds={bounds} boundsOptions={{ padding: [40, 40], maxZoom: 13 }} scrollWheelZoom={false} className={styles.mapCanvas}>
      <TileLayer attribution="&copy; OpenStreetMap contributors" url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
      {pins.map((p) => (
        <Marker key={p.id} position={[p.lat, p.long]} title={p.title}
          icon={L.divIcon({ className: styles.pin, html: `<span>${p.number}</span>`, iconSize: [32, 32], iconAnchor: [16, 16], popupAnchor: [0, -14] })}>
          <Popup>{p.title}</Popup>
        </Marker>
      ))}
    </MapContainer>
  );
}
