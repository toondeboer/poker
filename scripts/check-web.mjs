#!/usr/bin/env node
/**
 * Check the website where it is hosted: the addresses that the stores, AdMob,
 * AdSense and Google depend on, caching and headers. Changes nothing.
 *
 *   npm run check:web
 *   npm run check:web -- https://d123.cloudfront.net
 *   npm run check:web -- --via d123.cloudfront.net
 *
 * **`--via` is the test before the DNS switch.** It asks for the real name, with
 * the real certificate, but at the server you give it.
 */

import assert from "node:assert/strict";
import dns from "node:dns";
import { readFileSync } from "node:fs";
import http from "node:http";
import https from "node:https";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const files = join(
  dirname(fileURLToPath(import.meta.url)),
  "../apps/web/public",
);
const SITE = "https://poker-timer.toondeboer.com";

const args = process.argv.slice(2);
const viaAt = args.indexOf("--via");
const via = viaAt === -1 ? undefined : args.splice(viaAt, 2)[1];
if (viaAt !== -1 && !via) {
  console.error("--via needs a server, for example d123.cloudfront.net");
  process.exit(2);
}
const base = (args[0] ?? SITE).replace(/\/$/, "");

const get = (path, { headers = {}, origin = base } = {}) =>
  new Promise((resolve, reject) => {
    const url = new URL(origin + path);
    const request = (url.protocol === "https:" ? https : http).get(
      url,
      {
        headers,
        timeout: 15_000,
        ...(via && {
          lookup: (_name, options, done) => dns.lookup(via, options, done),
        }),
      },
      (response) => {
        const chunks = [];
        response.on("data", (chunk) => chunks.push(chunk));
        response.on("error", reject);
        response.on("end", () =>
          resolve({
            status: response.statusCode,
            header: (name) => String(response.headers[name] ?? ""),
            text: Buffer.concat(chunks).toString("utf8"),
          }),
        );
      },
    );
    request.on("timeout", () => request.destroy(new Error("no answer")));
    request.on("error", reject);
  });

let failed = 0;
const check = async (name, test) => {
  try {
    await test();
    console.log(`ok    ${name}`);
  } catch (error) {
    failed++;
    console.error(`FAIL  ${name}: ${error.message}`);
  }
};

const home = await get("/").catch((error) => {
  console.error(
    `No answer from ${via ?? base}: ${error.message || error.code}`,
  );
  process.exit(1);
});

await check("/ is the home page", () => {
  assert.equal(home.status, 200);
  assert.match(home.header("content-type"), /text\/html/);
  assert.match(home.text, /Poker Blinds Buzzer/);
});

// The heading, because not every page has a title of its own.
for (const [page, heading] of [
  ["/timer", "Free Poker Tournament Timer"],
  ["/guide", "How to Run a Home Poker Tournament"],
  ["/support", "Support &amp; Reporting"],
  ["/terms", "Terms of Use"],
  ["/privacy-policy", "Privacy Policy"],
]) {
  await check(`${page} is its own page`, async () => {
    const answer = await get(page);
    assert.equal(answer.status, 200);
    assert.match(answer.header("content-type"), /text\/html/);
    const found = /<h1[^>]*>([^<]*)/.exec(answer.text)?.[1] ?? "";
    assert.ok(found.includes(heading), `its heading is "${found}"`);
  });
}
await check("/join is the invite page, kept out of search", async () => {
  const answer = await get("/join");
  assert.equal(answer.status, 200);
  assert.match(answer.text, /<meta name="robots" content="noindex, nofollow"/);
  // The invite code is in the address: nothing from elsewhere may run here.
  for (const host of ["googletagmanager", "googlesyndication", "ko-fi"]) {
    assert.ok(!answer.text.includes(host), `it loads ${host}`);
  }
});
await check("Apple's file lets the app open invite links", async () => {
  const answer = await get("/.well-known/apple-app-site-association");
  assert.equal(answer.status, 200);
  assert.match(answer.header("content-type"), /application\/json/);
  const [details] = JSON.parse(answer.text).applinks.details;
  assert.ok(details.appIDs.includes("T288PUUUC8.com.toondeboer.pokerkit"));
  assert.ok(details.components.some((part) => part["/"] === "/join"));
});
await check("Android's file lets the app open invite links", async () => {
  const answer = await get("/.well-known/assetlinks.json");
  assert.equal(answer.status, 200);
  assert.match(answer.header("content-type"), /application\/json/);
  const [link] = JSON.parse(answer.text);
  assert.ok(
    link.relation.includes("delegate_permission/common.handle_all_urls"),
  );
  assert.equal(link.target.package_name, "com.toondeboer.pokerkit");
  // Play's app signing key, not the upload key EAS holds: phones run the copy
  // Google re-signed. Play Console → App integrity → App signing.
  assert.equal(link.target.sha256_cert_fingerprints.length, 1);
});
await check("/support has Play's account deletion part", async () =>
  assert.match((await get("/support")).text, /id="delete-account"/),
);
await check("/support/ goes to /support", async () => {
  const answer = await get("/support/?from=check");
  assert.equal(answer.status, 308);
  const { pathname, search } = new URL(answer.header("location"), base);
  assert.equal(pathname + search, "/support?from=check");
});

const appAds = readFileSync(join(files, "app-ads.txt"), "utf8");
const seller = /^google\.com, pub-\d+, DIRECT, \w+$/m.exec(appAds)?.[0];
for (const file of ["/ads.txt", "/app-ads.txt"]) {
  await check(`${file} names our publisher id`, async () => {
    const answer = await get(file);
    assert.equal(answer.status, 200);
    assert.match(answer.header("content-type"), /text\/plain/);
    assert.ok(seller && answer.text.includes(seller), "no seller line");
  });
}
await check("Google's verification file is unchanged", async () => {
  const name = "google00c13e72a57bbd0f.html";
  const answer = await get(`/${name}`);
  assert.equal(answer.status, 200);
  assert.equal(answer.text, readFileSync(join(files, name), "utf8"));
});
await check("robots.txt names the sitemap", async () =>
  assert.ok(
    (await get("/robots.txt")).text.includes(`Sitemap: ${SITE}/sitemap.xml`),
  ),
);
await check("every address in the sitemap works", async () => {
  const answer = await get("/sitemap.xml");
  assert.match(answer.header("content-type"), /xml/);
  const addresses = [...answer.text.matchAll(/<loc>([^<]+)<\/loc>/g)].map(
    (match) => new URL(match[1]).pathname,
  );
  assert.equal(addresses.length, 6);
  for (const address of addresses) {
    assert.equal((await get(address)).status, 200, address);
  }
});

const script = /\/_next\/static\/[^"\\]+\.js/.exec(home.text)?.[0];
await check("scripts are compressed and kept by browsers", async () => {
  assert.ok(script, "no script in the page");
  const answer = await get(script, { headers: { "accept-encoding": "br" } });
  assert.equal(answer.status, 200);
  assert.match(answer.header("content-type"), /javascript/);
  assert.equal(answer.header("content-encoding"), "br");
  assert.match(answer.header("cache-control"), /immutable/);
});
await check("a new version shows at the next visit", () =>
  assert.match(home.header("cache-control"), /no-cache|max-age=0/),
);
await check("a page that does not exist is not found", async () =>
  assert.equal((await get("/no-such-page")).status, 404),
);
await check("a file that does not exist is not found", async () =>
  assert.equal((await get("/_next/static/no-such-file.js")).status, 404),
);
await check("the list of files is not public", async () =>
  assert.doesNotMatch((await get("/?list-type=2")).text, /ListBucketResult/),
);
await check("browsers are told to use https only", () =>
  assert.match(home.header("strict-transport-security"), /max-age=\d{7,}/),
);
await check("http goes to https", async () => {
  const answer = await get("/support", {
    origin: base.replace("https:", "http:"),
  });
  assert.ok([301, 308].includes(answer.status), `status ${answer.status}`);
  assert.match(answer.header("location"), /^https:/);
});

console.log(failed ? `${failed} failed.` : "Everything works.");
process.exit(failed ? 1 : 0);
