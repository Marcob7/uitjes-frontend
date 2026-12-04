"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useLocale } from "@/components/i18n/LocaleProvider";
import { localePathname } from "@/lib/i18n/config";

export default function CityContentError({ timeout }: { timeout: boolean }) {
  const router = useRouter();
  const { locale } = useLocale();
  const [pending, startTransition] = useTransition();
  return (
    <section role="alert" className="uitjes-surface px-4 py-10 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-5xl rounded-3xl border border-white/16 bg-white/10 p-8 backdrop-blur-xl sm:p-10">
        <h1 className="text-3xl font-semibold text-white">Gegevens tijdelijk niet beschikbaar</h1>
        <p className="mt-4 max-w-2xl text-base text-white/76">
          {timeout ? "Het ophalen duurt langer dan verwacht. De gegevensbron kan aan het opstarten zijn." : "De gegevensbron is momenteel niet bereikbaar."}
        </p>
        <button type="button" disabled={pending} onClick={() => startTransition(() => router.refresh())} className="mt-6 inline-flex rounded-2xl bg-[#23170f] px-5 py-3 text-sm font-medium text-white transition hover:bg-[#3b291d]">
          {pending ? "Opnieuw laden…" : "Opnieuw proberen"}
        </button>
        <Link href={localePathname("/ontdek", locale)} className="ml-4 inline-flex py-3 text-sm font-medium text-white underline">Kies een andere stad</Link>
      </div>
    </section>
  );
}
