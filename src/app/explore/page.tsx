import React from 'react';
import { Metadata } from 'next';
import Link from 'next/link';
import { homeJsonLd } from '@/constants';
import { areaSlug, getOpenTrips, getPlaces, HILLS, KINDS, nearbyFrom, pick, stateCounts } from '@/lib/explorePlaces';
import { photoUrl } from '@/utils/photoUrl';
import { Band, MoreLink, s, siteClass } from '@/components/Site/parts';
import PlaceSearch from '@/components/Explore/PlaceSearch';
import NearYou from '@/components/Explore/NearYou';
import Hills from '@/components/Explore/Hills';
import { PlaceTile } from '@/components/Explore/PlaceTile';
import x from '@/components/Explore/Places.module.css';

export const viewport = {
  width: 'device-width',
  initialScale: 1,
};

export const metadata: Metadata = {
  title: 'Explore Travel Destinations in India - Find Trip Companions',
  description: 'Browse 500+ Indian destinations, find verified travel companions heading your way, and plan group trips. From Goa to Leh - discover where India travels. Free on Android & iOS.',
  keywords: 'explore destinations India, travel companion India, group trips India, find travel buddy, SyncTrip explore',
  authors: [{ name: 'SyncTrip', url: 'https://synctrip.in' }],
  robots: 'index, follow, max-snippet:-1, max-image-preview:large, max-video-preview:-1',
  alternates: { canonical: 'https://synctrip.in/explore' },
  openGraph: {
    title: 'Explore Travel Destinations in India | SyncTrip',
    description: 'Browse 500+ Indian destinations and find verified travel companions. Plan group trips across India.',
    type: 'website',
    url: 'https://synctrip.in/explore',
    siteName: 'SyncTrip',
    locale: 'en_IN',
    images: [{ url: 'https://synctrip.in/og-home.png', width: 1200, height: 630, alt: 'Explore destinations on SyncTrip' }],
  },
  twitter: {
    card: 'summary_large_image',
    site: '@synctrip',
    creator: '@synctrip',
    title: 'Explore Travel Destinations in India | SyncTrip',
    description: 'Browse 500+ Indian destinations and find verified travel companions.',
    images: ['https://synctrip.in/og-home.png'],
  },
};

export const revalidate = 3600;

export default async function ExplorePage() {
  const places = await getPlaces();
  const trips = await getOpenTrips(places, 4);
  const near = nearbyFrom(places);
  const states = stateCounts(places);
  const hills = HILLS.map((h) => ({ state: h.state, href: `/explore/${areaSlug(h.state)}`, total: states.find((y) => y.name === h.state)?.count || 0, places: pick(places, h.top) })).filter((h) => h.places.length);
  const kinds = KINDS.map((k) => ({ ...k, places: pick(places, k.top) })).filter((k) => k.places.length === 5);
  const abroad = places.filter((p) => p.country !== 'India').length;
  const manali = pick(places, ['Manali'])[0]?.photo;

  return (
    <main className={siteClass}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(homeJsonLd) }} />

      <section className={x.top}>
        <div className={x.say}>
          <h1 className={s.h1}>Explore travel destinations in India</h1>
          <p className={s.lead}>Where to next? Pick a place and see who&apos;s planning a trip there. Join one you like, or start your own.</p>
          <PlaceSearch />
          <nav aria-label="Kinds of place" className={x.jump}>
            {hills.length > 0 && <a href="#hills">Hills</a>}
            {kinds.map((k) => <a key={k.slug} href={`#${k.slug}`}>{k.title}</a>)}
            {states.length > 0 && <a href="#states">Every state</a>}
          </nav>
        </div>
        <div className={x.example}>
          {/* eslint-disable-next-line @next/next/no-img-element -- CDN, already sized */}
          {manali && <img src={photoUrl(manali, 1100, 880)} alt="Manali" fetchPriority="high" />}
          {trips.length > 0 && (
            <div className={x.plan}>
              <h2>Trips you can join</h2>
              <ul>
                {trips.map((t) => <li key={t.href}><Link href={t.href}><b>{t.name}</b><span>{t.dates}</span></Link></li>)}
              </ul>
            </div>
          )}
        </div>
      </section>

      {near.places.length > 0 && <NearYou places={near.places} cities={near.cities} />}

      {hills.length > 0 && <Hills states={hills} />}

      {kinds.map((k, i) => (
        <section key={k.slug} id={k.slug} className={s.section} aria-labelledby={`${k.slug}-title`}>
          <div><h2 id={`${k.slug}-title`} className={s.h2}>{k.title}</h2><p className={s.soft}>{k.line}</p></div>
          <div className={x.kind} data-flip={i % 2 === 1}>{k.places.map((p) => <PlaceTile key={p.slug} place={p} />)}</div>
          <MoreLink href={`/explore/${k.slug}`}>{k.all}</MoreLink>
        </section>
      ))}

      {states.length > 0 && (
        <section id="states" className={s.section} aria-labelledby="states-title">
          <h2 id="states-title" className={s.h2}>Every state</h2>
          <div className={x.states}>
            {states.map((y) => <Link key={y.name} href={y.href}><b>{y.name}</b><span>{y.count}<i> {y.count === 1 ? 'place' : 'places'}</i></span></Link>)}
          </div>
          {abroad > 0 && <MoreLink href="/explore/outside-india">{abroad} places outside India</MoreLink>}
        </section>
      )}

      <Band
        title="Found your place? Go with people."
        text="Join a trip that is already planned, or start your own with your dates. You all chat before you leave."
        track={{ campaign: 'explore', term: 'explore' }}
      />
    </main>
  );
}
