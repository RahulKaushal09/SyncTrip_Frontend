import { CITY_GUIDES } from "@/data/cityGuides";
import { GAME_NIGHT_FILTER } from "@/data/games";
import { feedItems, type AgendaItem } from "@/lib/agenda";
import { getCityFeed } from "@/lib/cityGuideApi";

/** Upcoming board games in every guide city, soonest first. */
export async function getGameNights(limit = 6): Promise<AgendaItem[]> {
  const all = await Promise.all(CITY_GUIDES.map((c) => getCityFeed(c.citySlug, GAME_NIGHT_FILTER, 8).then((f) => feedItems(f, c.cityName)).catch(() => [])));
  const seen = new Set<string>();
  return all.flat()
    .filter((x) => !seen.has(x.href) && !!seen.add(x.href))
    .sort((a, b) => a.at.localeCompare(b.at))
    .slice(0, limit);
}
