import { getPlaces } from "@/lib/explorePlaces";

/** Every place's name for the search box on /explore. Loaded only when someone starts to search. */
export const revalidate = 3600;

export async function GET() {
  const places = await getPlaces();
  return Response.json(places
    .sort((a, b) => Number(b.country === "India") - Number(a.country === "India") || b.sights - a.sights)
    .map((p) => [p.name, p.slug, p.state || (p.country === "Other places" ? "" : p.country)]));
}
