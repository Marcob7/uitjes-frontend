/** Review data shared by API and card mappers. Missing scale stays unknown. */
export function normalizeRating(value: unknown, maximum: number | null = null): number | null {
  if (value == null || value === "") return null;
  const match = typeof value === "string" ? value.trim().match(/^\d+(?:[,.]\d+)?/) : null;
  const number = typeof value === "number" ? value : match ? Number(match[0].replace(",", ".")) : NaN;
  if (!Number.isFinite(number) || number < 0 || (maximum !== null && number > maximum)) return null;
  return number;
}

export function normalizeRatingMaximum(value: unknown): number | null {
  const result = normalizeRating(value);
  return result !== null && result > 0 ? result : null;
}

export function safeReviewUrl(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const raw = value.trim();
  if (!/^https?:\/\//i.test(raw) || /[\u0000-\u0020\u007f]/.test(raw)) return null;
  try {
    const parsed = new URL(raw);
    return (parsed.protocol === "https:" || parsed.protocol === "http:") && parsed.hostname && !parsed.username && !parsed.password ? raw : null;
  } catch {
    return null;
  }
}

export function reviewUrl(primary: unknown, fallback: unknown): string | null {
  return safeReviewUrl(primary) ?? safeReviewUrl(fallback);
}
