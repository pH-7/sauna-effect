import test from "node:test";
import assert from "node:assert/strict";
import { compileBook, extractTheme, makeMethod, slugify, validateMethod } from "../core.js";

const input = {
  friction: "I keep consuming ideas instead of developing my own thinking.",
  shift: "Create protected space for original thinking.",
  context: "the first half hour of the workday",
  cadence: "one week",
  constraints: "No additional screen time.",
  signal: "Three pages of notes exist.",
};

test("extractTheme finds a meaningful word", () => {
  assert.equal(extractTheme("I want to improve my creative attention"), "creative");
});

test("slugify produces portable filenames and anchors", () => {
  assert.equal(slugify("The Café Method!"), "the-cafe-method");
});

test("makeMethod creates a complete three-step experiment", () => {
  const method = makeMethod(input, new Date("2026-08-29T10:00:00.000Z"));
  assert.equal(method.name, "Protected Method");
  assert.equal(method.steps.length, 3);
  assert.match(method.steps[0].instruction, /one week/);
  assert.equal(validateMethod(method), true);
});

test("compileBook includes contents, chapters, and revision note", () => {
  const method = makeMethod(input, new Date("2026-08-29T10:00:00.000Z"));
  const book = compileBook({
    title: "Ways of Paying Attention",
    subtitle: "Experiments, not commandments.",
    methods: [method],
    generatedAt: new Date("2026-08-29T10:00:00.000Z"),
  });
  assert.match(book, /^# Ways of Paying Attention/);
  assert.match(book, /## Contents/);
  assert.match(book, /## 1\. Protected Method/);
  assert.match(book, /No method is an identity/);
});

test("validateMethod rejects malformed imports", () => {
  assert.equal(validateMethod({ name: "Missing steps" }), false);
  assert.equal(validateMethod(null), false);
});
