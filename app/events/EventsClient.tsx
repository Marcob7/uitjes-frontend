"use client";

import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { AppResultCard } from "@/components/ui/app";
import { getCityContentPage, type CityContentItem } from "@/lib/api/cityContent";
import { useLocale } from "@/components/i18n/LocaleProvider";
import { localePathname } from "@/lib/i18n/config";

import { PageContainer } from "@/components/ui";

function displayDate(value: string | null, locale: string) {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : new Intl.DateTimeFormat(locale === "en" ? "en-GB" : "nl-NL", { dateStyle: "medium" }).format(date);
}

export default function EventsClient() {
  const searchParams = useSearchParams();
  const q = (searchParams.get("q") || "").trim();
  const { locale } = useLocale();
  const english = locale === "en";
  const [offset, setOffset] = useState(0);
  const [offsetQuery, setOffsetQuery] = useState(q);
  const [attempt, setAttempt] = useState(0);
  const [page, setPage] = useState<{ query: string; offset: number; results: CityContentItem[]; nextOffset: number | null; error: boolean } | null>(null);
  const activeOffset = offsetQuery === q ? offset : 0;
  useEffect(() => {
    const controller = new AbortController();
    getCityContentPage({ type: "event", query: q, limit: 12, offset: activeOffset }, { timeoutMs: 45_000, signal: controller.signal }).then(
      (data) => { if (!controller.signal.aborted) setPage({ query: q, offset: activeOffset, results: data.results, nextOffset: data.nextOffset, error: false }); },
      () => { if (!controller.signal.aborted) setPage({ query: q, offset: activeOffset, results: [], nextOffset: null, error: true }); },
    );
    return () => controller.abort();
  }, [q, activeOffset, attempt]);
  const current = page?.query === q && page.offset === activeOffset ? page : null;
  function changePage(next: number) { setOffsetQuery(q); setOffset(next); setPage(null); }

  return (
    <main className="min-h-screen bg-[#f7f5f0] py-6 text-[#171717]">
      <PageContainer
        size="narrow"
        className="rounded-[2rem] border border-[#e7e0d5] bg-white px-5 py-6 shadow-[0_18px_40px_rgba(57,43,27,0.05)] sm:px-8 sm:py-8"
      >
        <h1 className="text-[clamp(2rem,5vw,3.2rem)] leading-[0.96] tracking-[-0.05em]">
          Events
        </h1>
        <p className="mt-3 text-sm leading-7 text-[#62594e] sm:text-base">
          {english ? "Search term" : "Zoekterm"}: {q || (english ? "none" : "geen actieve zoekterm")}
        </p>
        <p className="mt-3 text-sm text-[#62594e]">{english ? "Published events; festivals have their own overview." : "Gepubliceerde evenementen; festivals hebben een eigen overzicht."}</p>
        <form action={localePathname("/events", locale)} className="mt-5 flex flex-wrap gap-2"><label htmlFor="events-query" className="sr-only">{english ? "Search events" : "Zoek evenementen"}</label><input id="events-query" name="q" defaultValue={q} className="min-h-11 rounded-xl border border-[#ded4c7] px-4" /><button type="submit" className="min-h-11 rounded-xl bg-[#1d5a46] px-5 text-white">{english ? "Search" : "Zoeken"}</button></form>
        {!current ? <p role="status" className="mt-6">{english ? "Loading events…" : "Evenementen laden…"}</p> : current.error ? <div role="alert" className="mt-6"><p>{english ? "Events are temporarily unavailable." : "Evenementen zijn tijdelijk niet beschikbaar."}</p><button className="mt-3 underline" onClick={() => { setPage(null); setAttempt((value) => value + 1); }}>{english ? "Try again" : "Opnieuw proberen"}</button></div> : current.results.length ? <div className="mt-6 grid gap-5">{current.results.map((item, index) => <AppResultCard key={`${item.id ?? item.slug ?? index}`} title={item.title ?? (english ? "Name unavailable" : "Naam onbekend")} description={item.summary ?? item.description ?? undefined} image={item.imageUrl ?? undefined} badge={item.category ?? undefined} tags={[item.cityName ?? item.city, displayDate(item.startAt, locale)].filter((value): value is string => Boolean(value))} href={item.slug ? `${localePathname(`/ontdek/${encodeURIComponent(item.slug)}`, locale)}?source=api${item.city ? `&city=${encodeURIComponent(item.city)}` : ""}` : undefined} ctaLabel={item.slug ? (english ? "View event" : "Bekijk evenement") : undefined} />)}</div> : <p className="mt-6">{english ? "No published events found." : "Geen gepubliceerde evenementen gevonden."}</p>}
        {current && !current.error ? <div className="mt-6 flex gap-4"><button disabled={activeOffset === 0} onClick={() => changePage(Math.max(0, activeOffset - 12))} className="underline disabled:opacity-40">{english ? "Previous" : "Vorige"}</button><button disabled={current.nextOffset == null} onClick={() => changePage(current.nextOffset ?? 0)} className="underline disabled:opacity-40">{english ? "Next" : "Volgende"}</button></div> : null}
      </PageContainer>
    </main>
  );
}
