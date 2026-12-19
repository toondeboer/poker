#!/usr/bin/env node
/**
 * Build the website and upload it to the bucket behind CloudFront
 * (`apps/infra/lib/webStack.ts`).
 *
 * GitHub runs this on `main` after the checks pass. By hand, signed in with
 * `aws login`: `npm run deploy:web`. `npm run deploy:web -- --dry-run` builds
 * and checks, and uploads nothing.
 *
 * **It stops when a value is missing, because the build does not.** Without the
 * AdSense id Next writes an empty `/ads.txt` that answers 200, and Google reads
 * that as "nobody may sell ads here".
 */

import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, readdirSync, rmSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const out = join(root, "apps/web/out");
const dryRun = process.argv.includes("--dry-run");

const read = (command, ...args) =>
  execFileSync(command, args, { cwd: root, encoding: "utf8" }).trim();
const run = (command, ...args) =>
  execFileSync(command, args, { cwd: root, stdio: "inherit" });
const stop = (message) => {
  console.error(message);
  process.exit(2);
};

// Only what is merged goes online. GitHub only runs this on main.
if (!process.env.CI && !dryRun) {
  run("git", "fetch", "--quiet", "origin", "main");
  if (read("git", "status", "--porcelain")) {
    stop("There are uncommitted changes. Commit them first.");
  }
  if (
    read("git", "rev-parse", "HEAD") !== read("git", "rev-parse", "origin/main")
  ) {
    stop("This is not the latest main. Run: git switch main && git pull");
  }
}

const values = [
  "NEXT_PUBLIC_ADSENSE_CLIENT",
  "NEXT_PUBLIC_ADSENSE_SLOT_LANDING",
  "NEXT_PUBLIC_ADSENSE_SLOT_TIMER",
  "NEXT_PUBLIC_TIP_JAR_URL",
];
const missing = values.filter((name) => !process.env[name]);
if (missing.length) {
  stop(`Not set: ${missing.join(", ")}. They are GitHub repository variables.`);
}

rmSync(out, { recursive: true, force: true });
run("npm", "run", "export", "-w", "@poker/web");

// What the stores, AdMob, AdSense and Google read. Better no new version than
// one without these.
for (const file of [
  "index.html",
  "timer.html",
  "guide.html",
  "support.html",
  "terms.html",
  "privacy-policy.html",
  "404.html",
  "sitemap.xml",
  "robots.txt",
  "google00c13e72a57bbd0f.html",
]) {
  if (!existsSync(join(out, file))) stop(`The build has no ${file}.`);
}
const seller = process.env.NEXT_PUBLIC_ADSENSE_CLIENT.replace(/^ca-/, "");
for (const file of ["ads.txt", "app-ads.txt"]) {
  if (
    !readFileSync(join(out, file), "utf8").includes(`google.com, ${seller},`)
  ) {
    stop(`${file} does not name ${seller}.`);
  }
}
const scripts = readdirSync(join(out, "_next/static"), { recursive: true })
  .filter((file) => file.endsWith(".js"))
  .map((file) => readFileSync(join(out, "_next/static", file), "utf8"))
  .join("\n");
for (const name of values) {
  if (!scripts.includes(process.env[name])) {
    stop(`The build does not contain the value of ${name}.`);
  }
}

if (dryRun) {
  console.log("The build is complete. Nothing was uploaded.");
  process.exit(0);
}

const account = read(
  "aws",
  ...["sts", "get-caller-identity", "--query", "Account", "--output", "text"],
);
const bucket = `s3://poker-web-${account}`;
const quiet = "--only-show-errors";
const forever = ["--cache-control", "public, max-age=31536000, immutable"];
const checkEveryTime = ["--cache-control", "no-cache"];

// Files with a code in their name first, then the rest, and the pages last:
// from then on visitors get this version, and everything it needs is there.
// Nothing is deleted, so a page that is still open keeps working.
const hashed = "_next/static";
run(
  "aws",
  ...["s3", "sync", join(out, hashed), `${bucket}/${hashed}`],
  ...["--size-only", quiet, ...forever],
);
run(
  "aws",
  ...["s3", "cp", out, bucket, "--recursive", quiet, ...checkEveryTime],
  ...["--exclude", `${hashed}/*`, "--exclude", "*.html"],
);
run(
  "aws",
  ...["s3", "cp", out, bucket, "--recursive", quiet, ...checkEveryTime],
  ...["--exclude", "*", "--include", "*.html"],
);
// Apple reads this file to let the app open invite links, and wants JSON. Its
// name has no extension, so the upload above guessed a binary type for it.
const appleLinks = ".well-known/apple-app-site-association";
run(
  "aws",
  ...["s3", "cp", join(out, appleLinks), `${bucket}/${appleLinks}`, quiet],
  ...["--content-type", "application/json", ...checkEveryTime],
);
console.log("The website is online.");
