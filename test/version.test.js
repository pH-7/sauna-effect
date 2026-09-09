import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { verifyReleaseMetadata } from "../scripts/verify-version.mjs";

test("repository release metadata agrees on the current version", async () => {
  const packageJson = JSON.parse(await readFile(new URL("../package.json", import.meta.url), "utf8"));
  const changelog = await readFile(new URL("../CHANGELOG.md", import.meta.url), "utf8");
  assert.equal(
    verifyReleaseMetadata({ packageVersion: packageJson.version, changelog }),
    `v${packageJson.version}`,
  );
});

test("release metadata rejects a mismatched tag", () => {
  assert.throws(
    () => verifyReleaseMetadata({
      packageVersion: "0.1.1",
      changelog: "## [0.1.1] - 2026-09-09",
      tag: "v0.1.2",
    }),
    /does not match/,
  );
});

test("release metadata rejects a stale changelog", () => {
  assert.throws(
    () => verifyReleaseMetadata({
      packageVersion: "0.1.1",
      changelog: "## [0.1.0] - 2026-08-30",
    }),
    /release heading/,
  );
});
