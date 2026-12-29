import React from 'react';
import { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { findArea, getPlaces, placeHref } from '@/lib/explorePlaces';
import { Band, Crumbs, s, siteClass } from '@/components/Site/parts';
import { PlaceTile } from '@/components/Explore/PlaceTile';
import x from '@/components/Explore/Places.module.css';

/** Every place of one kind or in one state. Built when first opened, then refreshed hourly. */
export const revalidate = 3600;
export const generateStaticParams = () => [];

type Props = { params: Promise<{ area: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { area } = await params;
  const found = findArea(await getPlaces(), area);
  return {
    title: found ? `${found.title}: places to go` : 'Places to go',
    // Plain lists that only help people browse /explore. The place pages are what Google should show.
    robots: 'noindex, follow',
    alternates: { canonical: `https://synctrip.in/explore/${area}` },
  };
}

export default async function AreaPage({ params }: Props) {
  const { area } = await params;
  const found = findArea(await getPlaces(), area);
  if (!found) notFound();

  return (
    <main className={siteClass}>
      <Crumbs items={[{ label: 'Places', href: '/explore' }, { label: found.title }]} />
      <div className={s.head}>
        <h1 className={s.h1}>{found.title}</h1>
        <p className={s.lead}>{found.total} {found.total === 1 ? 'place' : 'places'}. {found.lead}</p>
      </div>
      {found.plain ? (
        <div>
          {found.groups.map((g) => (
            <section key={g.name} className={x.country}>
              <h2>{g.name}</h2>
              <div>{g.places.map((p) => <Link key={p.slug} href={placeHref(p)}>{p.name}</Link>)}</div>
            </section>
          ))}
        </div>
      ) : found.groups.map((g) => (
        <section key={g.name} className={s.section}>
          {g.name && <h2 className={s.h2}>{g.name}</h2>}
          <div className={x.tiles}>{g.places.map((p) => <PlaceTile key={p.slug} place={p} />)}</div>
        </section>
      ))}
      <Band
        title="Found your place? Post a plan for it."
        text="Add your dates and where you start from. People who want to go there join you, and you chat before you leave."
        track={{ campaign: 'explore', term: `explore/${area}` }}
      />
    </main>
  );
}
