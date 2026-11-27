import assert from "node:assert/strict";
import test from "node:test";

import { getFeedbackSubmitError, getSafeFeedbackPageUrl } from "./feedback";

test("feedback submit errors remain actionable without exposing API details", () => {
  assert.match(getFeedbackSubmitError(0), /Geen verbinding/);
  assert.match(getFeedbackSubmitError(400), /Controleer je invoer/);
  assert.match(getFeedbackSubmitError(401), /Vernieuw de pagina/);
  assert.match(getFeedbackSubmitError(429), /Wacht even/);
  assert.match(getFeedbackSubmitError(500), /tijdelijk niet beschikbaar/);
  assert.equal(
    getFeedbackSubmitError(418),
    "Je feedback kon niet worden verstuurd. Probeer het opnieuw."
  );
});

test("feedback URL retains only the same-site path and locale", () => {
  const origin = "https://eventsplanner.nl";
  assert.equal(getSafeFeedbackPageUrl(`${origin}/zoeken?query=museum`, origin), `${origin}/zoeken`);
  assert.equal(getSafeFeedbackPageUrl(`${origin}/zoeken?email=test@example.com`, origin), `${origin}/zoeken`);
  assert.equal(getSafeFeedbackPageUrl(`${origin}/login?token=abc123`, origin), `${origin}/login`);
  assert.equal(getSafeFeedbackPageUrl(`${origin}/ontdek?city=utrecht#kaart`, origin), `${origin}/ontdek`);
  assert.equal(getSafeFeedbackPageUrl(`${origin}/nl/zoeken?query=museum`, origin), `${origin}/nl/zoeken`);
  assert.equal(getSafeFeedbackPageUrl(`${origin}/en/zoeken`, origin), `${origin}/en/zoeken`);
  assert.equal(getSafeFeedbackPageUrl(`${origin}/feedback`, origin), `${origin}/feedback`);
});

test("feedback URL rejects external, malformed and encoded nested sources", () => {
  const origin = "https://eventsplanner.nl";
  for (const source of [
    "https://other.example/zoeken?token=abc",
    "not a URL",
    `${origin}/https%3A%2F%2Fother.example%2Fsecret`,
    `${origin}/zoeken%3Femail%3Dtest%40example.com`,
  ]) {
    assert.equal(getSafeFeedbackPageUrl(source, origin), `${origin}/feedback`);
  }
});
