// src/app/explore/plans/page.tsx
import { Metadata } from 'next';
import { homeJsonLd } from '@/constants';
import { getAgenda } from '@/lib/agenda';
import { ClubApiService } from '@/utils/club.api.utils';
import { CITIES } from '@/components/Events/cities';
import PlansBoard from '@/components/Explore/PlansBoard';
import { siteClass } from '@/components/Site/parts';

export const metadata: Metadata = {
  title: 'Explore Local Plans & Meetups in India',
  description: 'Discover upcoming motorcycle rides, movie plans, sports matches, and casual hangouts in your city. Join local activities and find your crew with SyncTrip.',
  keywords: 'local activities, group plans, motorcycle rides, movie meetups, sports matches, casual hangouts, travel buddy, SyncTrip',
  authors: [{ name: 'SyncTrip' }],
  robots: 'index, follow, max-snippet:-1, max-image-preview:large, max-video-preview:-1',
  openGraph: {
    title: 'Explore Local Plans & Meetups in India',
    description: 'Find and join upcoming rides, movie plans, sports matches, and casual hangouts near you. Connect with locals who share your vibe.',
    type: 'website',
    url: 'https://synctrip.in/explore/plans',
    siteName: 'SyncTrip',
    locale: 'en_IN',
    images: [
      {
        url: 'https://synctrip.in/logo_main_withoutBG.png',
        width: 1200,
        height: 630,
        alt: 'SyncTrip - Explore Local Activities',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    site: '@synctrip44398',
    creator: '@synctrip44398',
    title: 'Explore Local Plans & Meetups in India',
    description: 'Find and join upcoming rides, movie plans, sports matches, and casual hangouts near you.',
    images: ['https://synctrip.in/logo_main_withoutBG.png'],
  },
  alternates: {
    canonical: 'https://synctrip.in/explore/plans',
  },
  other: {
    'theme-color': '#1976d2',
    'color-scheme': 'light',
  },
};

export default async function ExploreActivities({
  searchParams,
}: {
  searchParams: Promise<{ cat?: string }>;
}) {
  const { cat = '' } = await searchParams;
  const [items, clubs] = await Promise.all([getAgenda(), ClubApiService.getPublicClubs().catch(() => [])]);

  // The four guide cities first, then any other city that has a plan right now.
  const main = Object.values(CITIES).map((c) => c.name);
  const cities = [...main, ...new Set(items.map((x) => x.city).filter((c) => c && !main.includes(c)))];
  const club = clubs.find((c) => /synctrip/i.test(c.name) && /chandigarh/i.test(c.name));

  return (
    <div className={siteClass}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(homeJsonLd) }} />
      <PlansBoard
        items={items}
        initialCat={cat}
        cities={cities}
        club={club ? { href: `/share/club/${club.id}`, name: club.name, logo: club.logoUrl } : null}
      />
    </div>
  );
}
