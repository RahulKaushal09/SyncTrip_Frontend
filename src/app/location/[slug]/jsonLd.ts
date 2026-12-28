import type { Location } from "@/types";
import { currentSeo, type GuidePlace, type Happening } from "@/lib/locationPage";

const SITE = "https://synctrip.in";

/** Only what the page itself shows. No ratings: ours are editorial, and Google's rules bar those here. */
export function locationJsonLd({ location, slug, area, places, happening }: {
  location: Location; slug: string; area: string; places: GuidePlace[]; happening: Happening;
}) {
  const url = `${SITE}/location/${slug}`;
  const name = location.title;
  const [long, lat] = location.geo?.coordinates?.length === 2
    ? location.geo.coordinates
    : [location.fullDetails?.coordinates?.long, location.fullDetails?.coordinates?.lat];
  const image = (location.photos || []).slice(0, 3);
  const faq = (currentSeo(location).faq || []).filter((f) => f?.question && f?.answer);

  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "TouristDestination",
        "@id": `${url}#place`,
        name,
        url,
        ...(location.description ? { description: location.description } : {}),
        ...(image.length ? { image } : {}),
        ...(lat && long ? { geo: { "@type": "GeoCoordinates", latitude: lat, longitude: long } } : {}),
        ...(area ? { containedInPlace: { "@type": "Place", name: area } } : {}),
        ...(places.length ? {
          includesAttraction: places.map((p) => ({
            "@type": "TouristAttraction",
            name: p.title,
            ...(p.summary ? { description: p.summary } : {}),
            ...(p.coordinates?.lat && p.coordinates?.long ? { geo: { "@type": "GeoCoordinates", latitude: p.coordinates.lat, longitude: p.coordinates.long } } : {}),
          })),
        } : {}),
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [["Home", SITE], ["Explore", `${SITE}/explore`], [name, url]].map(([label, item], i) => ({ "@type": "ListItem", position: i + 1, name: label, item })),
      },
      ...(faq.length ? [{
        "@type": "FAQPage",
        "@id": `${url}#faq`,
        mainEntity: faq.map((f) => ({ "@type": "Question", name: f.question, acceptedAnswer: { "@type": "Answer", text: f.answer } })),
      }] : []),
      // Paid club events only: free member plans are not public.
      ...happening.events.map((e) => ({
        "@type": "Event",
        name: e.title,
        startDate: e.startsAt,
        ...(e.endsAt ? { endDate: e.endsAt } : {}),
        eventStatus: "https://schema.org/EventScheduled",
        eventAttendanceMode: "https://schema.org/OfflineEventAttendanceMode",
        url: `${SITE}${e.url}`,
        ...(e.image ? { image: [e.image] } : {}),
        location: { "@type": "Place", name: e.venueName || name, address: e.locality || area || name },
        organizer: { "@type": "Organization", name: e.clubName || "SyncTrip", url: SITE },
        offers: { "@type": "Offer", price: e.price, priceCurrency: "INR", availability: e.soldOut ? "https://schema.org/SoldOut" : "https://schema.org/InStock", url: `${SITE}${e.url}` },
      })),
    ],
  };
}
