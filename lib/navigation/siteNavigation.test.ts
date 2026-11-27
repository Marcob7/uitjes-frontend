import assert from "node:assert/strict";
import test from "node:test";
import { localePathname, withoutLocalePrefix } from "../i18n/config";
import { getCurrentNavigationItemId, mainNavigationItems } from "./siteNavigation";

test("Events uses event details while the other primary destinations remain unchanged", () => {
  assert.deepEqual(mainNavigationItems.map(({ id, href }) => [id, href]), [
    ["home", "/"], ["explore", "/ontdek"], ["search", "/zoeken"],
    ["events", "/event-details"], ["inspiration", "/inspiratie"],
    ["calendar", "/jaarkalender"], ["festivals", "/festivals/kalender"], ["faq", "/faq"],
  ]);
});

test("localized event links resolve to the events navigation item", () => {
  const events = mainNavigationItems.find(({ id }) => id === "events")!;
  for (const locale of ["nl", "en"] as const) {
    const path = localePathname(events.href, locale);
    assert.equal(path, `/${locale}/event-details`);
    assert.equal(getCurrentNavigationItemId(withoutLocalePrefix(path)), "events");
  }
  assert.equal(getCurrentNavigationItemId("/zoeken"), "search");
  assert.equal(getCurrentNavigationItemId("/ontdek/utrecht"), "explore");
  assert.equal(getCurrentNavigationItemId("/"), "home");
});

