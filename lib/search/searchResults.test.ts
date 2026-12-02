import assert from "node:assert/strict";
import test from "node:test";
import { getGeneralSearchResults } from "./searchResults";
import { searchResultsAreCurrent } from "./currentQuery";
import { matchesSearchResultFilters } from "./searchSelectors";

const record = { id: 1, title: "'t Stokpaardje", slug: "t-stokpaardje", city: "alkmaar", kind: "food_drink", category: "Eten & drinken", venue: "'t Stokpaardje", summary: "Restaurant in Alkmaar.", description: "Restaurant aan de Vrouwenstraat 1 in Alkmaar.", is_free: false, tags: [] };
const filters = { city: "", when: "", category: "eten-drinken", free: false, rating: "" };

test("name, city, category and description use scoped live candidates", async (t) => {
  const previous = globalThis.fetch;
  const requests: string[] = [];
  t.after(() => { globalThis.fetch = previous; });
  globalThis.fetch = async (input) => { requests.push(String(input)); return Response.json({ results: [record], has_more: false, next_offset: null }); };
  for (const query of ["Stokpaardje", "Alkmaar", "Restaurant", "Eten & drinken", "Vrouwenstraat"]) {
    const result = await getGeneralSearchResults(query);
    assert.equal(result.status, "success", query);
    if (result.status !== "success") throw new Error("unexpected status");
    assert.equal(result.results.length, 1);
    assert.equal(result.results[0].title, record.title);
    assert.equal(result.results[0].href, "/ontdek/t-stokpaardje?source=api&city=alkmaar");
    assert.equal(result.results[0].source, "city-content");
    assert.equal(matchesSearchResultFilters(result.results[0], filters), true);
  }
  assert.ok(requests.some((url) => new URL(url).searchParams.get("city") === "alkmaar"));
  assert.ok(requests.some((url) => new URL(url).searchParams.get("query") === "Restaurant"));
});

test("duplicate API records are deduplicated across pages", async (t) => {
  const previous = globalThis.fetch;
  t.after(() => { globalThis.fetch = previous; });
  globalThis.fetch = async (input) => {
    const second = new URL(String(input)).searchParams.get("offset") === "24";
    return Response.json({ results: [record], has_more: !second, next_offset: second ? null : 24 });
  };
  const result = await getGeneralSearchResults("Restaurant");
  assert.equal(result.status, "success");
  if (result.status === "success") assert.equal(result.results.length, 1);
});

test("empty and draft-only API responses stay empty; errors never show demo results", async (t) => {
  const previous = globalThis.fetch;
  const warn = console.warn;
  t.after(() => { globalThis.fetch = previous; console.warn = warn; });
  console.warn = () => {};
  globalThis.fetch = async () => Response.json({ results: [], has_more: false, next_offset: null });
  assert.equal((await getGeneralSearchResults("Irodion")).status, "empty");
  globalThis.fetch = async () => new Response(null, { status: 503 });
  assert.equal((await getGeneralSearchResults("museum")).status, "error");
  globalThis.fetch = async () => new Response(null, { status: 504 });
  assert.equal((await getGeneralSearchResults("museum")).status, "error");
  globalThis.fetch = async () => { throw new Error("network unavailable"); };
  assert.equal((await getGeneralSearchResults("museum")).status, "error");
  const demo = await getGeneralSearchResults("museum", "demo");
  assert.equal(demo.status, "success");
  if (demo.status === "success") assert.ok(demo.results.every((result) => result.source !== "city-content"));
});


test("an older query or demo-mode result cannot replace the active search", () => {
  assert.equal(searchResultsAreCurrent("Alkmaar", "Stokpaardje", false, false), false);
  assert.equal(searchResultsAreCurrent("Alkmaar", "Alkmaar", false, true), false);
  assert.equal(searchResultsAreCurrent("Alkmaar", "Alkmaar", false, false), true);
});
