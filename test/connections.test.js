import test from "node:test";
import assert from "node:assert/strict";
import { CONNECTIONS } from "../connections.js";
import { SEED_METHODS } from "../seed-methods.js";
import {
  compileBook, makeConnectionMethod, makeMethod, methodToMarkdown,
  parseLibrary, validateConnection, validateMethod,
} from "../core.js";

const now = new Date("2026-09-04T10:00:00.000Z");
const ice = CONNECTIONS[0];
const input = { ...ice.example, connection: ice };

test("every authored lens produces a complete, bounded Notice / Try / Adapt method", () => {
  assert.equal(CONNECTIONS.length, 3);
  assert.equal(new Set(CONNECTIONS.map((connection) => connection.id)).size, 3);
  for (const connection of CONNECTIONS) {
    const method = makeConnectionMethod({ ...connection.example, connection }, now);
    assert.ok(validateConnection(connection));
    assert.ok(validateMethod(method));
    assert.deepEqual(method.steps.map((step) => step.name), ["Notice", "Try", "Adapt"]);
    assert.ok(method.steps[0].instruction.includes("one ordinary attempt"));
    assert.ok(method.steps[1].instruction.includes(connection.action));
    assert.ok(method.steps[1].instruction.includes(connection.example.context));
    assert.ok(method.steps[1].instruction.includes(connection.example.constraints));
    assert.ok(method.steps[2].instruction.includes(connection.stopRule));
    assert.ok(method.steps[2].question.includes(connection.limit));
    assert.match(method.steps[2].instruction, /not proof of causation/);
  }
});

test("ice maker analogy distinguishes transformation from dispensing existing money", () => {
  assert.match(ice.limit, /existing money/);
  assert.match(ice.limit, /water using energy and time/);
  assert.match(ice.limit, /not finished work/);
});

test("custom connections preserve edits and use the existing method identity fields", () => {
  const custom = {
    source: " Kitchen mise en place ", target: " Workbench ",
    mechanism: " Prepare the tools before the work begins. ",
    limit: " Creative work can change which tools are needed. ",
    action: " Set out the materials for one sketch. ",
    stopRule: " Preparation crowds out drawing. ",
  };
  const original = structuredClone(custom);
  const method = makeConnectionMethod({ ...input, name: "", id: "custom-id", connection: custom }, now);
  assert.equal(method.id, "custom-id");
  assert.equal(method.name, "The Kitchen Mise En Place Method");
  assert.equal(method.createdAt, now.toISOString());
  assert.equal(method.connection.action, custom.action.trim());
  assert.deepEqual(custom, original);
  assert.equal(method.connection.example, undefined);
});

test("a custom name and personal evidence are retained", () => {
  const method = makeConnectionMethod({ ...input, name: "My reserve", signal: "Minutes to begin." }, now);
  assert.equal(method.name, "My reserve");
  assert.equal(method.signal, "Minutes to begin.");
  assert.match(method.steps[0].instruction, /Minutes to begin/);
  assert.match(method.steps[2].instruction, /Minutes to begin/);
});

test("incomplete connections cannot become methods", () => {
  for (const field of ["source", "target", "mechanism", "limit", "action", "stopRule"]) {
    for (const badValue of [undefined, null, "", "   ", 10, {}]) {
      const connection = { ...ice, [field]: badValue };
      assert.equal(validateConnection(connection), false);
      assert.throws(() => makeConnectionMethod({ ...input, connection }, now), TypeError);
    }
  }
  assert.equal(validateConnection(null), false);
  assert.equal(validateConnection([]), false);
});

test("a connection also requires a real situation and observable evidence", () => {
  for (const field of ["friction", "shift", "context", "signal"]) {
    assert.throws(() => makeConnectionMethod({ ...input, [field]: "   " }, now), TypeError);
  }
});

test("JSON v1 round-trip preserves every part of a connection", () => {
  const method = makeConnectionMethod(input, now);
  const data = JSON.parse(JSON.stringify({ version: 1, methods: [...SEED_METHODS, method] }));
  assert.deepEqual(parseLibrary(data), [...SEED_METHODS, method]);
  assert.deepEqual(parseLibrary(data.methods), data.methods);
});

test("legacy generated and seed methods remain compatible without new metadata", () => {
  const legacy = makeMethod(ice.example, now);
  assert.equal(legacy.connection, undefined);
  for (const method of [...SEED_METHODS, legacy]) {
    assert.ok(validateMethod(method));
    assert.doesNotMatch(methodToMarkdown(method), /Unexpected connection/);
  }
  assert.deepEqual(parseLibrary({ version: 1, methods: [legacy] }), [legacy]);
  assert.deepEqual(parseLibrary({ methods: [legacy] }), [legacy]);
});

test("Markdown and compiled books carry the explanation, limitations and stop rule", () => {
  const method = makeConnectionMethod(input, now);
  const chapter = methodToMarkdown(method);
  const book = compileBook({ title: "Connections", subtitle: "Test, then adapt.", methods: [SEED_METHODS[0], method], generatedAt: now });
  for (const text of [chapter, book]) {
    for (const field of ["source", "target", "mechanism", "limit", "action", "stopRule"]) {
      assert.ok(text.includes(method.connection[field]));
    }
    assert.match(text, /not evidence of a correlation/);
  }
  assert.match(book, /## 1\. The Sauna Method/);
  assert.match(book, /## 2\. The Ice Machine Method/);
});

test("malformed imports are rejected atomically instead of silently discarding entries", () => {
  const valid = makeConnectionMethod(input, now);
  const malformed = { ...valid, connection: { ...valid.connection, limit: 5 } };
  for (const data of [null, {}, "library", { methods: {} }, { version: 2, methods: [valid] }, [valid, malformed]]) {
    assert.throws(() => parseLibrary(data), TypeError);
  }
  assert.deepEqual(parseLibrary({ version: 1, methods: [] }), []);
});

test("imports validate every rendered field and nested step", () => {
  const valid = makeMethod(ice.example, now);
  for (const field of ["id", "name", "promise", "context", "friction", "constraints", "cadence", "signal", "status"]) {
    assert.equal(validateMethod({ ...valid, [field]: {} }), false);
  }
  for (const steps of [[], [null], ["step"], [{ name: "Name", instruction: {}, question: "Question" }]]) {
    assert.equal(validateMethod({ ...valid, steps }), false);
  }
  assert.equal(validateMethod({ ...valid, connection: null }), false);
});

test("user-authored markup stays text in core data without acquiring template fields", () => {
  const connection = { ...ice, source: '<img src=x onerror="alert(1)">', action: "Use <one> & only one prompt." };
  const method = makeConnectionMethod({ ...input, connection }, now);
  assert.equal(method.connection.source, connection.source);
  assert.equal(method.connection.action, connection.action);
  assert.equal(Object.keys(method.connection).length, 6);
  assert.ok(validateMethod(method));
});
