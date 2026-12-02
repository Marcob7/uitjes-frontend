import assert from "node:assert/strict";
import test from "node:test";
import { getInspirationFlowResults } from "./cityContentMapper";

test("an empty API city does not silently show dummy inspiration", () => {
  assert.deepEqual(getInspirationFlowResults([], false), []);
  assert.ok(getInspirationFlowResults([], true).length > 0);
});
