import type { ExploreCard, PlannerSelections, ResultFilterKey } from "@/components/city-explore/types";
import { filterCardsByPlannerProgress, filterCardsByResultFilters } from "@/components/city-explore/utils";
import { matchesLiveDirection, matchesLiveFilters, preferenceScore, type LiveEvidence } from "@/lib/inspiration/live";

function evidence(card: ExploreCard): LiveEvidence {
  return { kind: card.kind ?? null, category: card.label ?? null, tags: card.tags ?? [], startAt: card.startAt ?? null, endAt: card.endAt ?? null, isFree: card.isFree ?? null, priceMin: card.priceMin ?? null };
}

/** One shared selection path for the guided preview and its results list. */
export function selectDiscoverCards(cards: ExploreCard[], selections: PlannerSelections, completedSteps: number, filters: ResultFilterKey[], isLive: boolean) {
  if (!isLive) return filterCardsByResultFilters(filterCardsByPlannerProgress(cards, selections, completedSteps), filters);
  const prefs = {
    audience: completedSteps >= 1 ? selections.companion : undefined,
    moment: completedSteps >= 2 ? selections.moment : undefined,
    vibe: completedSteps >= 3 ? selections.vibe : undefined,
  };
  return cards.map((card, index) => ({ card, index, info: evidence(card) }))
    .filter(({ info }) => matchesLiveDirection(info, prefs.vibe) && matchesLiveFilters(info, filters))
    .sort((a, b) => preferenceScore(b.info, prefs) - preferenceScore(a.info, prefs) || a.index - b.index)
    .map(({ card }) => card);
}
