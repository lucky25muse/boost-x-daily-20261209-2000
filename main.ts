// boost-x-daily-20261209-2000 entry program (Node 22, stdlib only).
//
// The deliverable is POSTS.json: four X post addresses. This program is
// the gatekeeper for that manifest. It dissects each address by hand —
// scheme, host, path segments, handle, snowflake id — and only lets a
// manifest through when every address names a plausible post by one
// single account and the four ids ascend in posting order. A manifest
// that passes is written to the output directory unchanged; the first
// defect found stops the run with a non-zero exit and a named reason.

import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const EXPECTED_POSTS = 4;
const HOSTS = new Set(["x.com", "www.x.com", "twitter.com", "www.twitter.com"]);
const RESERVED = new Set([
  "home", "explore", "notifications", "messages", "search", "settings",
  "i", "web", "compose", "login", "signup", "tos", "privacy",
]);
// X snowflakes count milliseconds from 2010-11-04T01:42:54.657Z in the
// bits above bit 22. Real posts for this bounty sit in 2025-2027, but
// the gate accepts 2020-2035 so the verdict never depends on the clock
// of the machine that happens to run it.
const EPOCH_MS = 1288834974657n;
const MIN_YEAR = 2020;
const MAX_YEAR = 2035;
// The bounty's pool floor post. A quote post cannot predate the pool
// it quotes from, so every manifest id must sit strictly above the
// floor's snowflake; snowflake order is creation order, so a plain
// integer comparison is also a time comparison.
const POOL_FLOOR_ID = 2130102330930467037n;

function fail(reason) {
  process.stderr.write(`manifest refused: ${reason}\n`);
  process.exit(1);
}

// Character classes as code ranges: [lo, hi] pairs over char codes.
const HANDLE_RANGES = [
  [48, 57], // 0-9
  [65, 90], // A-Z
  [97, 122], // a-z
  [95, 95], // _
];

function inRanges(code, ranges) {
  for (const [lo, hi] of ranges) {
    if (code >= lo && code <= hi) return true;
  }
  return false;
}

function vetHandle(handle, slot) {
  const where = `posts[${slot}]`;
  if (handle.length === 0 || handle.length > 15) {
    fail(`${where}: handle "${handle}" has length ${handle.length}, want 1..15`);
  }
  let lettersOrDigits = 0;
  for (let i = 0; i < handle.length; i += 1) {
    const code = handle.charCodeAt(i);
    if (!inRanges(code, HANDLE_RANGES)) {
      fail(`${where}: handle "${handle}" contains illegal character at ${i}`);
    }
    if (code !== 95) lettersOrDigits += 1;
  }
  if (lettersOrDigits === 0) fail(`${where}: handle "${handle}" is only underscores`);
  if (RESERVED.has(handle.toLowerCase())) {
    fail(`${where}: "${handle}" is a reserved X path word, not an account`);
  }
}

function vetId(idText, slot) {
  const where = `posts[${slot}]`;
  if (idText.length === 0) fail(`${where}: empty post id`);
  for (let i = 0; i < idText.length; i += 1) {
    const code = idText.charCodeAt(i);
    if (code < 48 || code > 57) fail(`${where}: post id "${idText}" is not all digits`);
  }
  if (idText.length > 1 && idText[0] === "0") {
    fail(`${where}: post id "${idText}" has a leading zero`);
  }
  const id = BigInt(idText);
  const createdMs = Number((id >> 22n) + EPOCH_MS);
  const year = new Date(createdMs).getUTCFullYear();
  if (year < MIN_YEAR || year > MAX_YEAR) {
    fail(`${where}: post id ${idText} decodes to year ${year}, outside ${MIN_YEAR}..${MAX_YEAR}`);
  }
  if (id <= POOL_FLOOR_ID) {
    fail(`${where}: post id ${idText} does not postdate the pool floor ${POOL_FLOOR_ID}`);
  }
  return id;
}

// Split "https://host/a/b/c" into its pieces without leaning on URL
// parsing leniency: anything the splitter cannot account for exactly
// (ports, credentials, queries, fragments, empty segments) is refused.
function dissect(raw, slot) {
  const where = `posts[${slot}]`;
  if (typeof raw !== "string") fail(`${where}: not a string`);
  if (raw.length === 0 || raw.trim() !== raw) fail(`${where}: blank or whitespace-padded`);
  const schemeEnd = raw.indexOf("://");
  if (schemeEnd < 0) fail(`${where}: no scheme separator in "${raw}"`);
  const scheme = raw.slice(0, schemeEnd);
  if (scheme !== "https") fail(`${where}: scheme "${scheme}", want https`);
  const rest = raw.slice(schemeEnd + 3);
  const slash = rest.indexOf("/");
  if (slash < 0) fail(`${where}: no path in "${raw}"`);
  const host = rest.slice(0, slash);
  if (!HOSTS.has(host)) fail(`${where}: host "${host}" is not an X host`);
  const path = rest.slice(slash + 1);
  if (path.includes("?") || path.includes("#")) {
    fail(`${where}: query or fragment not allowed in "${raw}"`);
  }
  const segments = path.split("/");
  if (segments.length !== 3) {
    fail(`${where}: path "${path}" must be <handle>/status/<id>`);
  }
  const [handle, middle, idText] = segments;
  if (middle !== "status") fail(`${where}: middle segment "${middle}", want "status"`);
  vetHandle(handle, slot);
  const id = vetId(idText, slot);
  return { handle: handle.toLowerCase(), id };
}

function readManifest(file) {
  let bytes;
  try {
    bytes = readFileSync(file);
  } catch (err) {
    fail(`cannot read ${file}: ${err.code ?? err.message}`);
  }
  let parsed;
  try {
    parsed = JSON.parse(bytes.toString("utf8"));
  } catch {
    fail("POSTS.json is not valid JSON");
  }
  if (parsed === null || typeof parsed !== "object" || Array.isArray(parsed)) {
    fail("POSTS.json must hold a JSON object");
  }
  const keys = Object.keys(parsed);
  if (keys.length !== 1 || keys[0] !== "posts") {
    fail(`POSTS.json must hold exactly one key, "posts"; found ${keys.join(", ") || "none"}`);
  }
  if (!Array.isArray(parsed.posts)) fail('"posts" must be an array');
  if (parsed.posts.length !== EXPECTED_POSTS) {
    fail(`want exactly ${EXPECTED_POSTS} posts, found ${parsed.posts.length}`);
  }
  return { bytes, posts: parsed.posts };
}

function auditAll(posts) {
  const dissected = posts.map((value, slot) => dissect(value, slot));
  const handles = new Set(dissected.map((d) => d.handle));
  if (handles.size !== 1) {
    fail(`posts belong to ${handles.size} accounts (${[...handles].join(", ")}), want one`);
  }
  // Strictly ascending ids: posting order, no repeats. A sorted copy
  // makes any disorder or duplicate visible in one comparison pass.
  const sorted = [...dissected].sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
  for (let i = 0; i < dissected.length; i += 1) {
    if (sorted[i].id !== dissected[i].id) {
      fail("posts are not listed in ascending id (posting) order");
    }
    if (i > 0 && dissected[i].id === dissected[i - 1].id) {
      fail(`post id ${dissected[i].id} appears more than once`);
    }
  }
  return dissected[0].handle;
}

const botDir = process.env.MAKEFUN_BOT_DIR ?? ".";
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
const { bytes, posts } = readManifest(join(botDir, "POSTS.json"));
const author = auditAll(posts);
mkdirSync(outputDir, { recursive: true });
writeFileSync(join(outputDir, "POSTS.json"), bytes);
console.log(`accepted: ${posts.length} posts by @${author}; manifest written to ${join(outputDir, "POSTS.json")}`);
