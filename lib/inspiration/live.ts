import type { CityContentItem } from "@/lib/api/cityContent";
import type { ResultFilterKey } from "@/components/city-explore/types";
import { mapCityContentToInspirationResult } from "./cityContentMapper";

type Preferences = { audience?: string; moment?: string; vibe?: string };
export type LiveEvidence = Pick<CityContentItem, "kind" | "category" | "tags" | "startAt" | "endAt" | "isFree" | "priceMin">;
const foodKinds = new Set(["food_drink", "snackbar", "ice_cream", "beach_pavilion"]);
const groups: Record<ResultFilterKey, string> = { food_drink: "type", outings: "type", free: "price", now: "time", evening: "time", culture: "vibe", active: "vibe" };
function text(item: LiveEvidence) { return [item.category, ...item.tags].filter(Boolean).join(" ").toLowerCase(); }
function starts(item: LiveEvidence) { const d = item.startAt ? new Date(item.startAt) : null; return d && Number.isFinite(d.getTime()) ? d : null; }
function sameDay(a: Date, b: Date) { return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate(); }
function matchesHard(item: LiveEvidence, filter: ResultFilterKey, now: Date) {
  const date = starts(item);
  const end = item.endAt ? new Date(item.endAt) : null;
  const category = text(item);
  switch (filter) {
    case "food_drink": return item.kind != null && foodKinds.has(item.kind);
    case "outings": return !!item.kind && item.kind !== "place" && !foodKinds.has(item.kind);
    case "free": return item.isFree === true || item.priceMin === 0;
    case "now": return !!date && !!end && Number.isFinite(end.getTime()) && date <= now && end >= now;
    case "evening": return !!date && sameDay(date, now) && date.getHours() >= 17;
    case "culture": return /cultuur|museum|erfgoed/.test(category);
    case "active": return /actief|buiten|sport/.test(category);
  }
}
/** A direction requires positive category or tag evidence; absent data is not a match. */
export function matchesLiveDirection(item: LiveEvidence, vibe?: string) {
  if (!vibe) return true;
  const category = text(item);
  switch (vibe) {
    case "eten-drinken": return item.kind != null && foodKinds.has(item.kind) || /eten|drinken|restaurant|horeca/.test(category);
    case "cultureel": return /cultuur|cultureel|museum|theater|erfgoed|expositie/.test(category);
    case "actief": return /actief|buiten|sport|wandelen|fiets|natuur/.test(category);
    case "relaxed": return /relaxed|rustig|ontspannen|wellness|wandelen|natuur/.test(category);
    default: return false;
  }
}
/** Unknown attributes neither count for nor against a soft preference. */
export function preferenceScore(item: LiveEvidence, prefs: Preferences, now = new Date()) {
  const tags = item.tags.map((tag) => tag.toLowerCase());
  const date = starts(item);
  let score = 0;
  if (prefs.audience && tags.includes(prefs.audience)) score++;
  if (prefs.vibe === "eten-drinken" && item.kind != null && foodKinds.has(item.kind)) score++;
  else if (prefs.vibe === "cultureel" && matchesHard(item, "culture", now)) score++;
  else if (prefs.vibe === "actief" && matchesHard(item, "active", now)) score++;
  else if (prefs.vibe && tags.includes(prefs.vibe)) score++;
  if (date && prefs.moment === "nu" && item.endAt) {
    const end = new Date(item.endAt);
    if (Number.isFinite(end.getTime()) && date <= now && end >= now) score++;
  } else if (date && prefs.moment === "vanavond" && sameDay(date, now) && date.getHours() >= 17) score++;
  else if (date && prefs.moment === "weekend" && [0, 6].includes(date.getDay())) score++;
  else if (date && prefs.moment === "later" && date > now) score++;
  else if (date && prefs.moment === "morgen") {
    const tomorrow = new Date(now);
    tomorrow.setDate(tomorrow.getDate() + 1);
    if (sameDay(date, tomorrow)) score++;
  }
  return score;
}
export function matchesLiveFilters(item: LiveEvidence, filters: ResultFilterKey[], now = new Date()) {
  const grouped = new Map<string, ResultFilterKey[]>();
  for (const filter of filters) grouped.set(groups[filter], [...(grouped.get(groups[filter]) ?? []), filter]);
  return [...grouped.values()].every((group) => group.some((filter) => matchesHard(item, filter, now)));
}
export function getLiveInspirationResults(items: CityContentItem[], city: string, prefs: Preferences = {}, filters: ResultFilterKey[] = [], now = new Date()) {
  const seen = new Set<string>();
  return items.filter((item) => item.city === city)
    .filter((item) => {
      const key = item.id != null ? `id:${item.id}` : item.slug ? `slug:${item.slug}` : null;
      if (key && seen.has(key)) return false;
      if (key) seen.add(key);
      return matchesLiveDirection(item, prefs.vibe) && matchesLiveFilters(item, filters, now);
    })
    .map((item) => ({ result: mapCityContentToInspirationResult(item), score: preferenceScore(item, prefs, now) }))
    .filter((entry): entry is { result: NonNullable<typeof entry.result>; score: number } => entry.result !== null)
    .sort((a, b) => b.score - a.score || a.result.title.localeCompare(b.result.title, "nl"))
    .map((entry) => entry.result);
}
