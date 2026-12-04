"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { AppButton, AppEmptyState, AppResultCard, AppSection } from "@/components/ui/app";
import { useLocale } from "@/components/i18n/LocaleProvider";
import { localePathname } from "@/lib/i18n/config";
import { getCityContentPage, type CityContentItem } from "@/lib/api/cityContent";

const PAGE_SIZE = 12;
type Page = { query: string; offset: number; results: CityContentItem[]; nextOffset: number | null; error: boolean };

export default function UitjesLive({ query }: { query: string }) {
  const { locale } = useLocale();
  const english = locale === "en";
  const [offset, setOffset] = useState(0);
  const [attempt, setAttempt] = useState(0);
  const [page, setPage] = useState<Page | null>(null);
  // Keep the offset associated with its query, even before effects run.
  const [offsetQuery, setOffsetQuery] = useState(query);
  const activeOffset = offsetQuery === query ? offset : 0;
  useEffect(() => {
    const controller = new AbortController();
    getCityContentPage({ type: "food_drink", query, limit: PAGE_SIZE, offset: activeOffset }, { timeoutMs: 45_000, signal: controller.signal }).then(
      (data) => { if (!controller.signal.aborted) setPage({ query, offset: activeOffset, results: data.results, nextOffset: data.nextOffset, error: false }); },
      () => { if (!controller.signal.aborted) setPage({ query, offset: activeOffset, results: [], nextOffset: null, error: true }); },
    );
    return () => controller.abort();
  }, [query, activeOffset, attempt]);
  const current = page?.query === query && page.offset === activeOffset ? page : null;
  function changePage(next: number) { setOffsetQuery(query); setOffset(next); setPage(null); }
  function retry() { setPage(null); setAttempt((value) => value + 1); }
  const demoHref = `${localePathname("/uitjes", locale)}?${new URLSearchParams({ ...(query ? { query } : {}), demo: "1" })}`;

  return <main className="min-h-screen bg-[#f8f5f3] text-[#171511]">
    <AppSection maxWidth="wide" spacing="sm" innerClassName="pt-8 pb-10">
      <div className="rounded-[2.2rem] border border-[#e5dccf] bg-[#fffaf4] px-5 py-8 shadow-[0_20px_54px_rgba(69,50,27,0.08)] sm:px-8 lg:px-10">
        <p className="text-sm font-semibold uppercase tracking-[0.24em] text-[#8b7a69]">{english ? "Find things to do" : "Uitjes zoeken"}</p>
        <h1 className="mt-3 max-w-[13ch] text-[clamp(2.4rem,6vw,4.7rem)] font-semibold leading-[0.92] tracking-[-0.06em]">{query ? `${english ? "Results for" : "Resultaten voor"} “${query}”` : english ? "Things to do" : "Uitjes"}</h1>
        <p className="mt-5 max-w-2xl text-sm leading-6 text-[#665d54] sm:text-base">{english ? "Live results currently cover food and drink. Other activities are available as examples." : "Actuele resultaten tonen voorlopig eten en drinken. Andere uitjes zijn beschikbaar als voorbeelden."}</p>
        <form action={localePathname("/uitjes", locale)} className="mt-5 flex flex-wrap gap-2"><label className="sr-only" htmlFor="uitjes-query">{english ? "Search" : "Zoeken"}</label><input id="uitjes-query" name="query" defaultValue={query} className="min-h-11 rounded-xl border border-[#ded4c7] px-4" /><button className="min-h-11 rounded-xl bg-[#1d5a46] px-5 text-white" type="submit">{english ? "Search" : "Zoeken"}</button></form>
        <Link className="mt-4 inline-block underline" href={demoHref}>{english ? "View examples" : "Bekijk voorbeelden"}</Link>
      </div>
    </AppSection>
    <AppSection maxWidth="wide" spacing="md" innerClassName="pt-0 pb-16">
      <h2 className="mb-5 text-3xl font-semibold">{english ? "Food and drink" : "Eten en drinken"}</h2>
      {!current ? <p role="status">{english ? "Loading results…" : "Resultaten laden…"}</p> : current.error ? <div role="alert"><p>{english ? "Results are temporarily unavailable." : "Resultaten zijn tijdelijk niet beschikbaar."}</p><button className="mt-3 underline" onClick={retry}>{english ? "Try again" : "Opnieuw proberen"}</button></div> : current.results.length ? <div className="grid gap-5 lg:grid-cols-2">{current.results.map((item, index) => <AppResultCard key={`${item.id ?? item.slug ?? index}`} title={item.title ?? (english ? "Name unavailable" : "Naam onbekend")} description={item.summary ?? item.description ?? undefined} image={item.imageUrl ?? undefined} badge={item.category ?? undefined} tags={[item.cityName ?? item.city, item.priceNote].filter((value): value is string => Boolean(value))} href={item.slug ? `${localePathname(`/ontdek/${encodeURIComponent(item.slug)}`, locale)}?source=api${item.city ? `&city=${encodeURIComponent(item.city)}` : ""}` : undefined} ctaLabel={item.slug ? (english ? "View" : "Bekijk uitje") : undefined} />)}</div> : <AppEmptyState title={english ? "No results found" : "Geen resultaten gevonden"} description={english ? "No published results match this search." : "Er zijn geen gepubliceerde resultaten voor deze zoekopdracht."} />}
      {current && !current.error ? <div className="mt-6 flex gap-4"><button disabled={activeOffset === 0} onClick={() => changePage(Math.max(0, activeOffset - PAGE_SIZE))} className="underline disabled:opacity-40">{english ? "Previous" : "Vorige"}</button><button disabled={current.nextOffset == null} onClick={() => changePage(current.nextOffset ?? 0)} className="underline disabled:opacity-40">{english ? "Next" : "Volgende"}</button></div> : null}
      <div className="mt-8"><AppButton href={localePathname("/ontdek", locale)} variant="dark">{english ? "Choose a city" : "Kies een stad"}</AppButton></div>
    </AppSection>
  </main>;
}
