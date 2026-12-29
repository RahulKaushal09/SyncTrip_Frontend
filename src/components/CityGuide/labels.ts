import type { GuideVenue } from "@/lib/cityGuideApi";

const BEST_FOR: Record<string, string> = {
  "solo-friendly": "going solo", groups: "groups", date: "a date", birthdays: "birthdays", beginners: "beginners",
  "rainy day": "a rainy day", "late night": "late nights", budget: "a budget", "day out": "a day out", weekend: "the weekend",
};

/** "going solo, groups and beginners" */
export function bestFor(v: GuideVenue): string {
  const all = v.bestFor.map((b) => BEST_FOR[b] ?? b);
  return all.length > 1 ? `${all.slice(0, -1).join(", ")} and ${all[all.length - 1]}` : all[0] ?? "";
}
