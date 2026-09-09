import { readFile } from "node:fs/promises";
import { pathToFileURL } from "node:url";

export function verifyReleaseMetadata({ packageVersion, changelog, tag = "" }) {
  const versionPattern = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(?:-[0-9A-Za-z.-]+)?$/;
  if (!versionPattern.test(packageVersion)) {
    throw new Error(`package.json has an invalid semantic version: ${packageVersion}`);
  }

  const latestHeading = changelog.match(/^## \[([^\]]+)\] - \d{4}-\d{2}-\d{2}$/m);
  if (!latestHeading || latestHeading[1] !== packageVersion) {
    throw new Error(`CHANGELOG.md must begin with a dated ${packageVersion} release heading`);
  }

  if (tag && tag !== `v${packageVersion}`) {
    throw new Error(`tag ${tag} does not match package version v${packageVersion}`);
  }

  return `v${packageVersion}`;
}

async function main() {
  const packageJson = JSON.parse(await readFile(new URL("../package.json", import.meta.url), "utf8"));
  const changelog = await readFile(new URL("../CHANGELOG.md", import.meta.url), "utf8");
  const tag = process.env.GITHUB_REF_TYPE === "tag" ? process.env.GITHUB_REF_NAME : "";
  const version = verifyReleaseMetadata({ packageVersion: packageJson.version, changelog, tag });
  console.log(`Release metadata verified for ${version}`);
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  });
}
