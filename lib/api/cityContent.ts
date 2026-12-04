import { getApiBase } from "@/lib/config";
import { normalizeRating, normalizeRatingMaximum, reviewUrl } from "@/lib/reviewData";

// Shared city-content API helpers for lists, searches and details.
export type CityContentType = "outings" | "food_drink" | string;

export type CityContentParams = {
  city?: string | null;
  type?: CityContentType | null;
  query?: string | null;
  terms?: string[] | null;
  limit?: number | null;
  offset?: number | null;
};

export type CityContentItem = {
  id: number | null;
  slug: string | null;
  title: string | null;
  city: string | null;
  cityName: string | null;
  kind: string | null;
  category: string | null;
  summary: string | null;
  description: string | null;
  imageUrl: string | null;
  imageAlt: string | null;
  priorityScore: number | null;
  ratingValue: number | null;
  reviewCount: number | null;
  ratingSource: string | null;
  ratingMax: number | null;
  reviewsHref: string | null;
  featured: boolean;
  editorsPick: boolean;
  hiddenGem: boolean;
  statusOverride: string | null;
  venue: string | null;
  venueAddress: string | null;
  address: string | null;
  latitude: number | null;
  longitude: number | null;
  priceMin: number | null;
  priceMax: number | null;
  priceNote: string | null;
  isFree: boolean | null;
  startAt: string | null;
  endAt: string | null;
  dateText: string | null;
  rawDateText: string | null;
  openingHoursText: string | null;
  status: string | null;
  sourceUrl: string | null;
  ticketUrl: string | null;
  reservationUrl: string | null;
  tags: string[];
  practicalInfo: string | null;
};

type BackendCityContentItem = {
  id?: unknown;
  slug?: unknown;
  title?: unknown;
  city?: unknown;
  city_name?: unknown;
  kind?: unknown;
  category?: unknown;
  category_label?: unknown;
  summary?: unknown;
  description?: unknown;
  image_url?: unknown;
  image_alt?: unknown;
  priority_score?: unknown;
  rating_value?: unknown;
  review_count?: unknown;
  rating_source?: unknown;
  rating_max?: unknown;
  rating_url?: unknown;
  reviews_href?: unknown;
  featured?: unknown;
  is_featured?: unknown;
  editors_pick?: unknown;
  hidden_gem?: unknown;
  is_hidden_gem?: unknown;
  status_override?: unknown;
  venue?: unknown;
  venue_address?: unknown;
  address?: unknown;
  latitude?: unknown;
  longitude?: unknown;
  price_min?: unknown;
  price_max?: unknown;
  price_note?: unknown;
  is_free?: unknown;
  start_at?: unknown;
  end_at?: unknown;
  date_text?: unknown;
  raw_date_text?: unknown;
  opening_hours_text?: unknown;
  status?: unknown;
  source_url?: unknown;
  ticket_url?: unknown;
  reservation_url?: unknown;
  tags?: unknown;
  practical_info?: unknown;
};

type CityContentApiResponse = {
  results: BackendCityContentItem[];
  count?: number;
  limit?: number;
  offset?: number;
  next_offset?: number | null;
  has_more?: boolean;
};

// Older city-content deployments can return the result list directly.  Both
// that shape and the paginated object shape represent a successful request,
// including when the list is empty.
type CityContentApiPayload = CityContentApiResponse | BackendCityContentItem[];

type CityContentFetchOptions = {
  fallback?: CityContentItem[];
  throwOnError?: boolean;
  timeoutMs?: number;
  signal?: AbortSignal;
};

const DEFAULT_LIMIT = 100;
const SEARCH_LIMIT = 24;
// A search is only useful while the person who initiated it is still waiting.
// Keep the complete city-content lookup comfortably below the UI timeout.
const CITY_CONTENT_REQUEST_TIMEOUT_MS = 10_000;

export class CityContentTimeoutError extends Error {
  constructor() {
    super("De city-content aanvraag duurde te lang.");
    this.name = "CityContentTimeoutError";
  }
}

function normalizeString(value: unknown): string | null {
  if (typeof value !== "string") {
    return value == null ? null : String(value);
  }

  const cleaned = value.trim();
  if (!cleaned) return null;

  if (["nan", "none", "null", "n/a", "na"].includes(cleaned.toLowerCase())) {
    return null;
  }

  return cleaned;
}

function normalizeNumber(value: unknown): number | null {
  if (value == null || (typeof value !== "number" && typeof value !== "string") || (typeof value === "string" && !value.trim())) return null;

  const numericValue = typeof value === "number" ? value : Number(value);
  return Number.isFinite(numericValue) ? numericValue : null;
}

function normalizeReviewCount(value: unknown): number | null {
  if (value == null || value === "") return null;

  if (typeof value === "number") {
    if (!Number.isFinite(value) || value < 0) return null;
    return Math.floor(value);
  }

  if (typeof value !== "string") return null;

  const cleaned = value.trim();
  if (!/^\d+(?:[.\s]\d{3})*$/.test(cleaned)) return null;

  const numericValue = Number(cleaned.replace(/[.\s]/g, ""));
  return Number.isFinite(numericValue) ? numericValue : null;
}

function normalizeBoolean(value: unknown): boolean {
  if (typeof value === "boolean") return value;
  if (typeof value === "number") return value === 1;
  if (typeof value === "string") {
    return ["1", "true", "yes", "ja"].includes(value.trim().toLowerCase());
  }
  return false;
}

function normalizeOptionalBoolean(value: unknown): boolean | null {
  if (typeof value === "boolean") return value;
  if (value === 1 || value === 0) return value === 1;
  if (typeof value === "string") {
    const normalized = value.trim().toLowerCase();
    if (["1", "true", "yes", "ja"].includes(normalized)) return true;
    if (["0", "false", "no", "nee"].includes(normalized)) return false;
  }
  return null;
}

function normalizeTags(value: unknown): string[] {
  if (!Array.isArray(value)) return [];

  return value
    .map((tag) => {
      if (tag && typeof tag === "object" && "slug" in tag) {
        return normalizeString((tag as { slug?: unknown }).slug);
      }

      return normalizeString(tag);
    })
    .filter((tag): tag is string => Boolean(tag));
}

export function normalizeCityContentItem(
  item: BackendCityContentItem
): CityContentItem {
  const ratingMax = normalizeRatingMaximum(item.rating_max);

  return {
    id: normalizeNumber(item.id),
    slug: normalizeString(item.slug),
    title: normalizeString(item.title),
    city: normalizeString(item.city),
    cityName: normalizeString(item.city_name),
    kind: normalizeString(item.kind),
    category: normalizeString(item.category_label) ?? normalizeString(item.category),
    summary: normalizeString(item.summary),
    description: normalizeString(item.description),
    imageUrl: normalizeString(item.image_url),
    imageAlt: normalizeString(item.image_alt),
    priorityScore: normalizeNumber(item.priority_score),
    ratingValue: normalizeRating(item.rating_value, ratingMax),
    reviewCount: normalizeReviewCount(item.review_count),
    ratingSource: normalizeString(item.rating_source),
    ratingMax,
    reviewsHref: reviewUrl(item.rating_url, item.reviews_href),
    featured: normalizeBoolean(item.featured) || normalizeBoolean(item.is_featured),
    editorsPick: normalizeBoolean(item.editors_pick),
    hiddenGem: normalizeBoolean(item.hidden_gem) || normalizeBoolean(item.is_hidden_gem),
    statusOverride: normalizeString(item.status_override),
    venue: normalizeString(item.venue),
    venueAddress: normalizeString(item.venue_address),
    address: normalizeString(item.address),
    latitude: normalizeNumber(item.latitude),
    longitude: normalizeNumber(item.longitude),
    priceMin: normalizeNumber(item.price_min),
    priceMax: normalizeNumber(item.price_max),
    priceNote: normalizeString(item.price_note),
    isFree: normalizeOptionalBoolean(item.is_free),
    startAt: normalizeString(item.start_at),
    endAt: normalizeString(item.end_at),
    dateText: normalizeString(item.date_text),
    rawDateText: normalizeString(item.raw_date_text),
    openingHoursText: normalizeString(item.opening_hours_text),
    status: normalizeString(item.status),
    sourceUrl: normalizeString(item.source_url),
    ticketUrl: normalizeString(item.ticket_url),
    reservationUrl: normalizeString(item.reservation_url),
    tags: normalizeTags(item.tags),
    practicalInfo: normalizeString(item.practical_info),
  };
}

export function buildCityContentQuery(params: CityContentParams = {}) {
  const searchParams = new URLSearchParams();

  if (params.city) searchParams.set("city", params.city);
  if (params.type) searchParams.set("type", params.type);
  if (params.query) searchParams.set("query", params.query);
  if (params.terms?.length) searchParams.set("terms", params.terms.join(","));
  if (typeof params.limit === "number") searchParams.set("limit", String(params.limit));
  if (typeof params.offset === "number") searchParams.set("offset", String(params.offset));

  return searchParams.toString();
}

function buildCityContentPath(params: CityContentParams = {}) {
  const queryString = buildCityContentQuery(params);

  return queryString ? `/api/city-content/?${queryString}` : "/api/city-content/";
}

function buildCityContentUrl(params: CityContentParams = {}) {
  return `${getApiBase()}${buildCityContentPath(params)}`;
}

function getCityContentRequestUrls(params: CityContentParams = {}) {
  const path = buildCityContentPath(params);
  const primaryUrl = buildCityContentUrl(params);

  if (typeof window !== "undefined") {
    return [path.replace("/api/city-content/?", "/api/city-content?")];
  }

  return [primaryUrl];
}


function logCityContentError(error: unknown) {
  if (process.env.NODE_ENV !== "production") {
    console.warn("City content API fallback gebruikt:", error);
  }
}

function normalizeCityContentResponse(payload: unknown): CityContentApiResponse | null {
  if (Array.isArray(payload)) {
    return { results: payload as BackendCityContentItem[] };
  }

  if (!payload || typeof payload !== "object") return null;

  const response = payload as Partial<CityContentApiResponse>;
  if (!Array.isArray(response.results)) return null;

  return response as CityContentApiResponse;
}

async function fetchCityContentPage(
  params: CityContentParams = {},
  options: CityContentFetchOptions = {},
): Promise<CityContentApiResponse> {
  const url = getCityContentRequestUrls(params)[0];
  const controller = new AbortController();
  let timedOut = false;
  const cancel = () => controller.abort();
  if (options.signal?.aborted) throw new DOMException("Aanvraag geannuleerd", "AbortError");
  options.signal?.addEventListener("abort", cancel, { once: true });
  const timeoutId = setTimeout(() => { timedOut = true; controller.abort(); }, options.timeoutMs ?? (typeof window === "undefined" ? CITY_CONTENT_REQUEST_TIMEOUT_MS : 45_000));

  try {
    const response = await fetch(url, { cache: "no-store", signal: controller.signal });
    if (response.status === 504) throw new CityContentTimeoutError();
    if (!response.ok) throw new Error(`GET ${url} failed: ${response.status}`);
    const payload = (await response.json()) as CityContentApiPayload;
    const normalized = normalizeCityContentResponse(payload);
    if (!normalized) throw new Error(`GET ${url} returned an invalid city-content response`);
    return normalized;
  } catch (error) {
    if (timedOut) throw new CityContentTimeoutError();
    if (options.signal?.aborted) throw new DOMException("Aanvraag geannuleerd", "AbortError");
    throw error;
  } finally {
    clearTimeout(timeoutId);
    options.signal?.removeEventListener("abort", cancel);
  }
}

/** One bounded page, retaining the server's pagination information. */
export async function getCityContentPage(params: CityContentParams, options: CityContentFetchOptions = {}) {
  const page = await fetchCityContentPage(params, options);
  return {
    results: page.results.map(normalizeCityContentItem),
    count: page.count ?? null,
    hasMore: page.has_more === true && page.next_offset != null,
    nextOffset: page.has_more === true ? page.next_offset ?? null : null,
  };
}

// Public helper for list/cards. Pass `fallback` when a caller wants to keep
// existing dummy data visible while the backend is offline or still warming up.
export async function getCityContent(
  params: CityContentParams = {},
  options: CityContentFetchOptions = {}
): Promise<CityContentItem[]> {
  try {
    const payload = await fetchCityContentPage(params, options);
    return payload.results.map(normalizeCityContentItem);
  } catch (error) {
    logCityContentError(error);
    if (options.throwOnError) throw error;
    return options.fallback ?? [];
  }
}

async function getAllCityContent(
  params: CityContentParams,
  options: CityContentFetchOptions = {}
): Promise<CityContentItem[]> {
  const limit = params.limit ?? DEFAULT_LIMIT;
  let offset = params.offset ?? 0;
  const items: CityContentItem[] = [];

  try {
    for (;;) {
      const payload = await fetchCityContentPage({ ...params, limit, offset }, options);
      items.push(...payload.results.map(normalizeCityContentItem));

      if (!payload.has_more || payload.next_offset == null) {
        return items;
      }

      offset = payload.next_offset;
    }
  } catch (error) {
    logCityContentError(error);
    if (options.throwOnError) throw error;
    return options.fallback ?? [];
  }
}

export async function getCityContentByCity(
  city: string,
  options: CityContentFetchOptions = {}
) {
  return getAllCityContent({ city }, options);
}

async function getEventDetail(path: string, timeoutMs = 45_000): Promise<CityContentItem | null> {
  const controller = new AbortController();
  let timedOut = false;
  const timer = setTimeout(() => { timedOut = true; controller.abort(); }, timeoutMs);
  try {
    const response = await fetch(`${getApiBase()}${path}`, { cache: "no-store", signal: controller.signal });
    if (response.status === 404) return null;
    if (response.status === 504) throw new CityContentTimeoutError();
    if (!response.ok) throw new Error(`GET ${path} failed: ${response.status}`);
    const payload: unknown = await response.json();
    if (!payload || typeof payload !== "object" || Array.isArray(payload)) throw new Error("Invalid event detail response");
    return normalizeCityContentItem(payload as BackendCityContentItem);
  } catch (error) {
    if (timedOut) throw new CityContentTimeoutError();
    throw error;
  } finally {
    clearTimeout(timer);
  }
}

export function getCityContentBySlug(slug: string, timeoutMs?: number) {
  return getEventDetail(`/api/events/by-slug/${encodeURIComponent(slug)}/`, timeoutMs);
}

export function getCityContentById(id: string, timeoutMs?: number) {
  if (!/^[1-9]\d*$/.test(id)) return Promise.resolve(null);
  return getEventDetail(`/api/events/${id}/`, timeoutMs);
}

export async function getCityOutings(
  city: string,
  options: CityContentFetchOptions = {}
) {
  return getAllCityContent({ city, type: "outings" }, options);
}

export async function getCityFoodDrink(
  city: string,
  options: CityContentFetchOptions = {}
) {
  return getAllCityContent({ city, type: "food_drink" }, options);
}

export async function searchCityContent(
  query: string,
  terms: string[] = [],
  options: CityContentFetchOptions = {}
) {
  const trimmedQuery = query.trim();
  if (!trimmedQuery) return [];

  return getAllCityContent({ query: trimmedQuery, terms, limit: SEARCH_LIMIT }, options);
}
