// frontend/app/feedback/page.tsx
"use client";

import { useEffect, useState } from "react";
import { PageContainer, PageEyebrow } from "@/components/ui";
import { AppInput, AppTextarea } from "@/components/ui/app";
import { apiFetchAuth } from "@/lib/api";
import { getFeedbackSubmitError, getSafeFeedbackPageUrl } from "@/lib/feedback";

export default function FeedbackPage() {
  const [message, setMessage] = useState("");
  const [email, setEmail] = useState("");
  const [website, setWebsite] = useState("");
  const [formStartedAt] = useState(() => Date.now());
  const [loading, setLoading] = useState(false);
  const [successId, setSuccessId] = useState<number | null>(null);
  const [errorText, setErrorText] = useState<string>("");

  const messageTooShort =
    message.trim().length > 0 && message.trim().length < 10;

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const presetMessage = params.get("message");
    const presetEmail = params.get("email");

    if (presetMessage) {
      setMessage((current) => current || presetMessage);
    }

    if (presetEmail) {
      setEmail((current) => current || presetEmail);
    }
  }, []);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrorText("");
    setSuccessId(null);

    if (message.trim().length < 10) {
      setErrorText("Je bericht moet minimaal 10 tekens zijn.");
      return;
    }

    setLoading(true);

    try {
      const r = await apiFetchAuth("/api/feedback/", {
        method: "POST",
        body: JSON.stringify({
          message: message.trim(),
          email: email.trim() ? email.trim() : "",
          page_url: getSafeFeedbackPageUrl(window.location.href, window.location.origin),
          website,
          form_started_at: formStartedAt,
        }),
      });

      if (!r.ok) {
        setErrorText(getFeedbackSubmitError(r.status));
        return;
      }

      setSuccessId(r.data?.id ?? null);
      setMessage("");
      setEmail("");
      setWebsite("");
    } catch {
      setErrorText(getFeedbackSubmitError(0));
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen bg-[#f7f5f0] py-6 text-[#171717]">
      <PageContainer size="narrow">
        <section className="rounded-[2rem] border border-[#e7e0d5] bg-white px-5 py-6 shadow-[0_18px_40px_rgba(57,43,27,0.05)] sm:px-8 sm:py-8">
          <div className="max-w-2xl">
            <PageEyebrow>Feedback</PageEyebrow>
            <h1 className="mt-5 text-[clamp(2.2rem,6vw,3.6rem)] leading-[0.95] tracking-[-0.06em] text-[#171717]">
              Help EventsPlanner verbeteren
            </h1>
            <p className="mt-4 text-sm leading-7 text-[#61584d] sm:text-base">
              Heb je een idee of werkt er iets niet goed? Laat het ons weten. Met jouw
              feedback maken we het ontdekken van uitjes makkelijker.
            </p>
          </div>

          {successId !== null ? (
            <div
              role="status"
              aria-live="polite"
              className="mt-6 rounded-[1.4rem] border border-[#b7eb8f] bg-[#f6ffed] px-4 py-4 text-sm text-[#335317]"
            >
              <b>Bedankt!</b> Je feedback is ontvangen.
            </div>
          ) : null}

          {errorText ? (
            <div
              id="feedback-error"
              role="alert"
              className="mt-6 whitespace-pre-wrap rounded-[1.4rem] border border-[#ffa39e] bg-[#fff1f0] px-4 py-4 text-sm text-[#7e2f2b]"
            >
              <b>Er ging iets mis</b>
              <div className="mt-2">{errorText}</div>
            </div>
          ) : null}

          <form onSubmit={onSubmit} className="mt-8 grid gap-5">
            <AppTextarea
              id="feedback-message"
              label="Jouw feedback (verplicht)"
              value={message}
              onChange={(event) => setMessage(event.target.value)}
              rows={6}
              required
              aria-invalid={messageTooShort || undefined}
              aria-describedby="feedback-message-helper"
              placeholder="Vertel wat je graag verbeterd zou zien of wat niet goed werkt."
              hint={<>Minimaal 10 tekens.{messageTooShort ? " Je zit er nog onder." : ""}</>}
              showRequiredIndicator={false}
              labelClassName="text-[#171717]"
              hintClassName="text-xs leading-normal text-[#6e6458]"
              className="min-h-[160px] w-full rounded-[1.5rem] border border-[#ddd6cb] bg-[#fcfaf7] px-4 py-3 text-base text-[#171717] shadow-none outline-none transition focus:border-[#bfb3a4] focus:bg-[#fcfaf7] focus:ring-0 sm:text-base"
            />

            <AppInput
              id="feedback-email"
              label="E-mailadres (optioneel)"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="jij@voorbeeld.nl"
              type="email"
              autoComplete="email"
              showRequiredIndicator={false}
              labelClassName="text-[#171717]"
              className="min-h-12 w-full rounded-2xl border border-[#ddd6cb] bg-[#fcfaf7] px-4 text-base text-[#171717] shadow-none outline-none transition focus:border-[#bfb3a4] focus:bg-[#fcfaf7] focus:ring-0 sm:rounded-full sm:text-base"
            />

            <input
              type="text"
              name="website"
              value={website}
              onChange={(e) => setWebsite(e.target.value)}
              tabIndex={-1}
              autoComplete="off"
              aria-hidden="true"
              className="hidden"
            />

            <button
              type="submit"
              disabled={loading}
              className="inline-flex min-h-12 w-full items-center justify-center rounded-2xl border border-[#171717] bg-[#171717] px-5 text-sm font-semibold text-white transition hover:bg-[#2b261f] disabled:opacity-60 sm:w-auto sm:rounded-full"
            >
              {loading ? "Versturen..." : "Verstuur feedback"}
            </button>

            <div className="text-xs text-[#6e6458]">
              Na het versturen gebruiken we je feedback om EventsPlanner te verbeteren.
            </div>
          </form>
        </section>
      </PageContainer>
    </main>
  );
}
