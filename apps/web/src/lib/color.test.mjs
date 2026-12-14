import { test } from "node:test";
import assert from "node:assert/strict";
import { isReadableOnDark, normalizeHexColor } from "./color.ts";

test("normalisation : seules les couleurs #rrggbb sont acceptées", () => {
  assert.equal(normalizeHexColor("#FF8800"), "#ff8800");
  assert.equal(normalizeHexColor("  #3b82f6 "), "#3b82f6");
  assert.equal(normalizeHexColor("red"), null);
  assert.equal(normalizeHexColor("#12345"), null);
  assert.equal(normalizeHexColor("#12345g"), null);
  assert.equal(normalizeHexColor(""), null);
});

test("lisibilité sur fond sombre", () => {
  assert.equal(isReadableOnDark("#ffffff"), true);
  assert.equal(isReadableOnDark("#3b82f6"), true);
  assert.equal(isReadableOnDark("#22c55e"), true);
  assert.equal(isReadableOnDark("#000000"), false);
  assert.equal(isReadableOnDark("#0a1128"), false);
});