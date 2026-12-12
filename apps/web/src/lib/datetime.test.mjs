import { test } from "node:test";
import assert from "node:assert/strict";
import { parseParisLocal } from "./datetime.ts";

test("heure d'hiver : Paris = UTC+1", () => {
  assert.equal(
    parseParisLocal("2026-12-14T20:30")?.toISOString(),
    "2026-12-14T19:30:00.000Z",
  );
});

test("heure d'été : Paris = UTC+2", () => {
  assert.equal(
    parseParisLocal("2026-07-14T20:30")?.toISOString(),
    "2026-07-14T18:30:00.000Z",
  );
});

test("changement d'heure du 29 mars 2026", () => {
  assert.equal(
    parseParisLocal("2026-03-28T12:00")?.toISOString(),
    "2026-03-28T11:00:00.000Z",
  );
  assert.equal(
    parseParisLocal("2026-03-30T12:00")?.toISOString(),
    "2026-03-30T10:00:00.000Z",
  );
});

test("format invalide", () => {
  assert.equal(parseParisLocal("14/12/2026"), null);
  assert.equal(parseParisLocal(""), null);
});