import { getApiBase } from "@/lib/config";

export const runtime = "edge";

const CITY_CONTENT_PROXY_TIMEOUT_MS = 40_000;

export async function GET(request: Request) {
  const url = new URL(request.url);
  const backendUrl = `${getApiBase()}/api/city-content/${url.search}`;
  const controller = new AbortController();
  let timedOut = false;
  const cancel = () => controller.abort();
  if (request.signal.aborted) return new Response(null, { status: 499 });
  request.signal.addEventListener("abort", cancel, { once: true });
  const timeoutId = setTimeout(() => { timedOut = true; controller.abort(); }, CITY_CONTENT_PROXY_TIMEOUT_MS);

  try {
    const response = await fetch(backendUrl, { cache: "no-store", signal: controller.signal });
    const body = await response.text();

    return new Response(body, {
      status: response.status,
      headers: {
        "content-type": response.headers.get("content-type") ?? "application/json",
      },
    });
  } catch {
    if (request.signal.aborted && !timedOut) return new Response(null, { status: 499 });
    return Response.json(
      { detail: "De city-content bron is tijdelijk niet bereikbaar." },
      { status: timedOut ? 504 : 502 },
    );
  } finally {
    clearTimeout(timeoutId);
    request.signal.removeEventListener("abort", cancel);
  }
}
