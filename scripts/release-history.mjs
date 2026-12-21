/**
 * Builds the per-environment release history and pointer written to R2.
 *
 * The DEX app is pinned per shell (`/_app/<env>/<sha>/`). The dashboard shows
 * every commit between a DEX's pinned release and the current one, so each
 * release appends its commits to `_env/<env>-releases.json`:
 *
 *   { version: 1, env: "prod", updatedAt: "...", releases: [newest, ...] }
 *
 * The pointer (`_env/<env>.json`) keeps only the current release metadata.
 * History is written before the pointer so a release is never advertised
 * without its commits.
 */
import { execFileSync } from "node:child_process";
import fs from "node:fs";

const MAX_RELEASES = 200;

function git(args) {
  return execFileSync("git", args, { encoding: "utf-8" }).trim();
}

function tryGit(args) {
  try {
    // A release dir may come from a tree that is no longer in this repo's
    // history; that is a skipped record, not a failed release.
    return execFileSync("git", args, {
      encoding: "utf-8",
      stdio: ["ignore", "pipe", "ignore"],
    }).trim();
  } catch {
    return null;
  }
}

function parseJson(value) {
  try {
    const parsed = JSON.parse(value || "");
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

function revision(shortOrFull) {
  if (!shortOrFull) return null;
  return tryGit(["rev-parse", `${shortOrFull}^{commit}`]);
}

function commitInfo(sha) {
  if (!sha) return null;
  const output = tryGit(["show", "-s", "--format=%H%x1f%s%x1f%an%x1f%aI", sha]);
  if (!output) return null;
  const [fullSha, message, author, date] = output.split("\x1f");
  if (!fullSha || !message) return null;
  return {
    sha: fullSha,
    message,
    author: author || "Unknown",
    date: date || "",
  };
}

function commitsBetween(from, to) {
  if (!to) return [];
  if (!from || from === to) {
    const only = commitInfo(to);
    return only ? [only] : [];
  }
  const output = tryGit([
    "log",
    "--reverse",
    "--pretty=format:%H%x1f%s%x1f%an%x1f%aI%x1e",
    `${from}..${to}`,
  ]);
  if (output === null) {
    const only = commitInfo(to);
    return only ? [only] : [];
  }
  return output
    .split("\x1e")
    .map((entry) => entry.trim())
    .filter(Boolean)
    .map((entry) => {
      const [sha, message, author, date] = entry.split("\x1f");
      return sha && message
        ? { sha, message, author: author || "Unknown", date: date || "" }
        : null;
    })
    .filter(Boolean);
}

function normalizeRecord(value) {
  if (!value || typeof value !== "object") return null;
  if (typeof value.sha !== "string" || !value.sha) return null;
  return {
    sha: value.sha,
    shortSha: typeof value.shortSha === "string" ? value.shortSha : "",
    appBase: typeof value.appBase === "string" ? value.appBase : "",
    assetBase: typeof value.assetBase === "string" ? value.assetBase : "",
    releasedAt: typeof value.releasedAt === "string" ? value.releasedAt : null,
    commits: Array.isArray(value.commits) ? value.commits : [],
  };
}

function dedupeReleases(releases) {
  const seen = new Set();
  const result = [];
  for (const release of releases) {
    if (!release || seen.has(release.sha)) continue;
    seen.add(release.sha);
    result.push(release);
  }
  return result;
}

/**
 * Bootstrap the history for environments that released before this file
 * existed: every `_app/<env>/<sha>/` directory is a published release.
 */
function bootstrapReleases({ env, releaseDirs }) {
  const seen = new Set();
  const resolved = [];
  for (const dir of releaseDirs) {
    const short = dir.replace(/\/+$/, "");
    if (!/^[a-z0-9]{7,40}$/i.test(short)) continue;
    const sha = revision(short);
    if (!sha || seen.has(sha)) continue;
    seen.add(sha);
    const info = commitInfo(sha);
    if (!info) continue;
    resolved.push({ ...info, short });
  }

  resolved.sort((a, b) => Date.parse(a.date) - Date.parse(b.date));

  return resolved
    .map((entry, index) => {
      const previous = index > 0 ? resolved[index - 1].sha : null;
      return {
        sha: entry.sha,
        shortSha: entry.short,
        appBase: `/_app/${env}/${entry.short}/`,
        assetBase: `/_assets/${env}/${entry.short}/`,
        releasedAt: entry.date || null,
        commits: commitsBetween(previous, entry.sha),
      };
    })
    .reverse();
}

export function buildReleaseFiles({
  env,
  appPrefix,
  assetPrefix,
  sha,
  shortSha,
  releasedAt,
  previousPointer,
  previousHistory,
  releaseDirs,
}) {
  const appBase = `/${appPrefix.replace(/^\/+|\/+$/g, "")}/`;
  const assetBase = `/${assetPrefix.replace(/^\/+|\/+$/g, "")}/`;
  const pointer = parseJson(previousPointer);
  const history = parseJson(previousHistory);

  let releases = Array.isArray(history.releases)
    ? history.releases.map(normalizeRecord).filter(Boolean)
    : [];

  if (releases.length === 0) {
    releases = bootstrapReleases({ env, releaseDirs });
  }

  // Skip the current release when it is already in the history (a re-run or a
  // bootstrap that picked up the freshly uploaded directory): the previous
  // record is the base for the commit range.
  const previousSha =
    releases.find((release) => release.sha !== sha)?.sha ||
    (pointer.release && typeof pointer.release.sha === "string"
      ? pointer.release.sha
      : null);

  const record = {
    sha,
    shortSha,
    appBase,
    assetBase,
    releasedAt: releasedAt || new Date().toISOString(),
    commits: commitsBetween(previousSha, sha),
  };

  // Re-running the same release replaces its record instead of duplicating it.
  // Records stay newest-first; the new release is always prepended.
  releases = dedupeReleases([
    record,
    ...releases.filter((r) => r.sha !== sha),
  ]).slice(0, MAX_RELEASES);

  const nextPointer = {
    appBase,
    assetBase,
    release: {
      sha,
      shortSha,
      releasedAt: record.releasedAt,
      // Fallback for DEXes whose pinned release cannot be matched to the
      // history (legacy `v1`, the old `current` alias, or a missing history
      // file): the dashboard can still show what the newest release contains.
      commits: record.commits.slice(0, 50),
    },
  };
  if (pointer.appBase && pointer.appBase !== appBase) {
    nextPointer.prevAppBase = pointer.appBase;
  }
  if (pointer.assetBase && pointer.assetBase !== assetBase) {
    nextPointer.prevAssetBase = pointer.assetBase;
  }

  return {
    pointer: `${JSON.stringify(nextPointer, null, 2)}\n`,
    history: `${JSON.stringify(
      {
        version: 1,
        env,
        updatedAt: record.releasedAt,
        releases,
      },
      null,
      2,
    )}\n`,
  };
}

function main() {
  const env = process.env.ENV?.trim();
  const appPrefix = process.env.APP_PREFIX?.trim();
  const assetPrefix = process.env.ASSET_PREFIX?.trim();
  const sha = process.env.CI_COMMIT_SHA?.trim();
  const shortSha = process.env.CI_COMMIT_SHORT_SHA?.trim();
  if (!env || !appPrefix || !assetPrefix || !sha || !shortSha) {
    throw new Error(
      "ENV, APP_PREFIX, ASSET_PREFIX, CI_COMMIT_SHA and CI_COMMIT_SHORT_SHA are required",
    );
  }

  const releaseDirs = (process.env.RELEASE_DIRS || "")
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);

  const files = buildReleaseFiles({
    env,
    appPrefix,
    assetPrefix,
    sha,
    shortSha,
    releasedAt: process.env.CI_COMMIT_TIMESTAMP || null,
    previousPointer: process.env.PREVIOUS || "",
    previousHistory: process.env.HISTORY || "",
    releaseDirs,
  });

  fs.writeFileSync("/tmp/pointer.json", files.pointer);
  fs.writeFileSync("/tmp/releases.json", files.history);
  console.log(`Release history for ${env}: ${shortSha}`);
}

if (process.argv[1] && import.meta.url === `file://${process.argv[1]}`) {
  main();
}
