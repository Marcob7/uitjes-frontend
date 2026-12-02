import type { BackendEvent, ExploreCard } from "./types";

/** Live cards without coordinates must never receive demo map positions. */
export function canShowOnDiscoverMap(event: BackendEvent | ExploreCard): boolean {
  if (!("isLive" in event) || !event.isLive) {
    if (!("eventId" in event) || event.eventId == null) return true;
  }
  return typeof event.latitude === "number" && Number.isFinite(event.latitude) && Math.abs(event.latitude) <= 90 &&
    typeof event.longitude === "number" && Number.isFinite(event.longitude) && Math.abs(event.longitude) <= 180;
}
