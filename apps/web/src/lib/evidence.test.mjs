import { test } from "node:test";
import assert from "node:assert/strict";
import { isEvidenceType, parseEvidenceUrl } from "./evidence.ts";

test("liens vidéo valides : Twitch et YouTube", () => {
  assert.equal(parseEvidenceUrl("https://www.twitch.tv/videos/123456", "VIDEO").ok, true);
  assert.equal(parseEvidenceUrl("https://clips.twitch.tv/AbcDef", "VIDEO").ok, true);
  assert.equal(parseEvidenceUrl("https://www.youtube.com/watch?v=abc123", "VIDEO").ok, true);
  assert.equal(parseEvidenceUrl("https://youtu.be/abc123", "VIDEO").ok, true);
});

test("vidéo : les autres domaines et les faux domaines sont refusés", () => {
  assert.equal(parseEvidenceUrl("https://example.com/video", "VIDEO").ok, false);
  assert.equal(parseEvidenceUrl("https://notyoutube.com/watch", "VIDEO").ok, false);
  assert.equal(parseEvidenceUrl("https://youtube.com.evil.io/watch", "VIDEO").ok, false);
});

test("capture et autre pièce : tout domaine en https est accepté", () => {
  assert.equal(parseEvidenceUrl("https://i.imgur.com/a.png", "SCREENSHOT").ok, true);
  assert.equal(parseEvidenceUrl("https://cdn.example.org/doc.pdf", "OTHER").ok, true);
});

test("liens dangereux ou invalides refusés", () => {
  assert.equal(parseEvidenceUrl("http://youtube.com/watch?v=1", "VIDEO").ok, false);
  assert.equal(parseEvidenceUrl("javascript:alert(1)", "OTHER").ok, false);
  assert.equal(parseEvidenceUrl("ftp://example.com/x", "OTHER").ok, false);
  assert.equal(parseEvidenceUrl("https://user:pw@example.com/x", "OTHER").ok, false);
  assert.equal(parseEvidenceUrl("pas un lien", "OTHER").ok, false);
  assert.equal(parseEvidenceUrl("", "OTHER").ok, false);
  assert.equal(parseEvidenceUrl("https://example.com/" + "a".repeat(400), "OTHER").ok, false);
});

test("types de preuve", () => {
  assert.equal(isEvidenceType("VIDEO"), true);
  assert.equal(isEvidenceType("SCREENSHOT"), true);
  assert.equal(isEvidenceType("OTHER"), true);
  assert.equal(isEvidenceType("EXE"), false);
});