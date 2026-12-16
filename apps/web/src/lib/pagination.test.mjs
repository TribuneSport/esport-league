import { test } from "node:test";
import assert from "node:assert/strict";
import { pageWindow, parsePage } from "./pagination.ts";

test("lecture du numéro de page", () => {
  assert.equal(parsePage(undefined), 1);
  assert.equal(parsePage("3"), 3);
  assert.equal(parsePage("0"), 1);
  assert.equal(parsePage("-2"), 1);
  assert.equal(parsePage("abc"), 1);
  assert.equal(parsePage("2.5"), 1);
  assert.equal(parsePage("99999"), 1);
});

test("fenêtre de pagination", () => {
  assert.deepEqual(pageWindow(1, 1), [1]);
  assert.deepEqual(pageWindow(1, 3), [1, 2, 3]);
  assert.deepEqual(pageWindow(5, 10), [1, "…", 4, 5, 6, "…", 10]);
  assert.deepEqual(pageWindow(1, 10), [1, 2, "…", 10]);
  assert.deepEqual(pageWindow(10, 10), [1, "…", 9, 10]);
});