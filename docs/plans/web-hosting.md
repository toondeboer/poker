# Plan: the website from Vercel to AWS

**Status: steps 1 and 2 were done on 2026-12-16. The site runs on AWS next to Vercel, at
`d26lggdk88qgdt.cloudfront.net`. DNS still points to Vercel; the switch (step 3) is next.** Each step marked 🔒
needs the owner's go-ahead at that moment.

Why: the site promotes an app with purchases and is set up for AdSense, and Vercel's free plan is
[for non-commercial use only](https://vercel.com/legal/terms).

Bench Logistics made the same move on 2026-12-16. Its files are the example: `~/code/lineup-planner`,
`docs/plans/web-hosting.md`, `infra/web.yaml`, `scripts/deploy-web.mjs` and `scripts/check-web.mjs`.

## What visitors notice

Nothing. The address stays `https://poker-timer.toondeboer.com`, so a web timer saved in a browser
stays there, and every link in the stores and the app keeps working. No new app build is needed.

## What was checked on 2026-12-16

- **The site can be a static export.** A trial build outside the repository produced all six pages and
  every file below, 5.3 MB in total. It needs three changes:
  - `robots.ts` and `sitemap.ts` need `export const dynamic = "force-static"`, or the build fails.
  - Image resizing stops, because Vercel does that on request. The logo would go from 20 KB to its full
    1.5 MB, for a picture shown at 96 pixels. So shrink the logo and the seven screenshots first.
  - `/ads.txt` comes from `NEXT_PUBLIC_ADSENSE_CLIENT`. Without it the export writes an **empty file
    that looks fine (200)**, where Vercel gives a 404. So the deploy script stops if a value is missing.
- **The `*.toondeboer.com` certificate can be reused, but a separate one is better.** Two exist already,
  one for Bench Logistics and one for `sailor`. Both are valid and renew themselves. The Bench
  Logistics one belongs to that app's stack, so using it would tie the two apps together. Another one is
  free and uses the DNS record that is already there.
- **One of the three CloudFront Free plans appears to be used**, by Bench Logistics: a plan needs a
  firewall, and the account has one. This site would be the second.
- **That firewall only counts and blocks nothing.** Ours must do the same, so it can't stop Google's
  crawlers or a store reviewer.

## How it will work

| Part                | Choice                                                                                                                                                                                       |
| ------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Files               | private S3 bucket `poker-web-<account>` that only CloudFront can read                                                                                                                        |
| Delivery            | CloudFront on the Free plan: 1 million requests and 100 GB a month, [no bill for going over](https://docs.aws.amazon.com/AmazonCloudFront/latest/DeveloperGuide/flat-rate-pricing-plan.html) |
| Caching and headers | AWS's managed `CachingOptimized` and `SecurityHeadersPolicy`, because the Free plan allows no others. How long a file is kept is set on the file in S3                                       |
| Certificate         | its own `*.toondeboer.com`. One for the exact name fails while DNS points to Vercel, whose CAA records leave out Amazon                                                                      |
| Setup               | a new CDK stack `PokerWeb` in `apps/infra`, apart from the backend stacks, so a website change can't touch accounts or boards                                                                |
| GitHub              | a role that only works from `main` and can only list and add files in this bucket. It uses the OIDC provider that exists; no AWS key is stored                                               |
| DNS                 | one record in Route 53, changed by hand and not in the stack, so a deploy can never switch the site                                                                                          |

**Page addresses.** A small CloudFront Function does this:

| Request                                           | Answer                                                |
| ------------------------------------------------- | ----------------------------------------------------- |
| `/`                                               | `index.html`                                          |
| `/support`, `/terms`, …                           | `support.html`, `terms.html`, …                       |
| `/support/`                                       | redirect to `/support`, as now                        |
| a name with a dot, or anything in `/.well-known/` | that file, unchanged                                  |
| anything that doesn't exist                       | a real 404, not the home page as Bench Logistics does |

## These addresses must keep working

| Address                                                       | Who needs it                 |
| ------------------------------------------------------------- | ---------------------------- |
| `/privacy-policy`, `/support`, `/terms`                       | both stores and the app      |
| `/support#delete-account`                                     | Play's account deletion link |
| `/app-ads.txt`                                                | AdMob                        |
| `/ads.txt`                                                    | AdSense                      |
| `/sitemap.xml`, `/robots.txt`, `/google00c13e72a57bbd0f.html` | Google Search                |
| `/`, `/timer`, `/guide`                                       | visitors, shared links       |

## Steps

1. **Build it** in a pull request to `main`:
   - The `PokerWeb` stack with tests, the export, the smaller images, `deploy-web.mjs`, `check-web.mjs`
     and the GitHub job, which stays off until a repository variable is set.
   - The export is behind a build setting, so the site at Vercel stays as it is.
   - 🔒 Merging also deploys the dev backend, because `apps/infra` changes. Its
     `cdk diff` shows only tags on the budget, which were already waiting on `main`.
2. 🔒 **Put it on AWS next to Vercel.** Show the `cdk diff`, deploy `PokerWeb`, upload the site and switch
   on the Free plan. Then record the firewall in `cdk.json` and deploy again. Run the checks on the
   `cloudfront.net` address, and on the real name with `curl --connect-to`. Visitors still get Vercel.
3. 🔒 **Switch.** Not while a store review is running, because reviewers open these pages. Turn on the
   GitHub job, change the DNS record and run the checks again. Add to the privacy policy that Amazon delivers the
   website, which is not true before this step. It takes about five minutes to reach
   everyone.
4. **Keep Vercel for two weeks**, still updating from `main`. **The way back** is the old record:
   `CNAME 7b587cf9a80919bd.vercel-dns-017.com`. Vercel's certificate runs to 2027-02-10 and may not
   renew once DNS has moved, so switch before the last week of January.
5. 🔒 **Clean up.** Copy the values from Vercel if that isn't done yet, delete the project there and its
   GitHub connection, and make the export the only build.

**Checks:** every address above gives the right content and file type; `ads.txt` and `app-ads.txt` hold
our publisher id; `/support/` redirects; a missing page is a 404; http goes to https; the bucket's file
list is not public; clicking between pages works; a timer saved before the switch is still there. Ads
and the consent banner can only be fully checked after the switch, because AdSense works per domain.

## What the owner does

- **Before step 2:** copy these four values from Vercel's Production settings into GitHub's repository
  variables. They are public, since they end up in the pages. All four are in use on the live site.
  `NEXT_PUBLIC_ADSENSE_CLIENT`, `NEXT_PUBLIC_ADSENSE_SLOT_LANDING`, `NEXT_PUBLIC_ADSENSE_SLOT_TIMER`,
  `NEXT_PUBLIC_TIP_JAR_URL`.
- **In step 2:** switch on the Free plan in the CloudFront console, with the firewall on counting only.
- **In step 5:** delete the project at Vercel.

## For whoever builds it

- **`ci.yml` cancels a run when a newer push arrives**, which could stop an upload halfway. Limit
  `cancel-in-progress` to pull requests before adding the deploy job. The job needs `needs: ci`,
  `id-token: write`, and pushes to `main` only.
- **The GitHub subject is `repo:toondeboer/poker:ref:refs/heads/main`**, without the numeric ids that
  Bench Logistics has. Look the OIDC provider up by its ARN; creating a second one fails.
- **Put the firewall's ARN in `cdk.json`, not in a `-c` flag.** A deploy without it tries to remove the
  firewall, and the Free plan doesn't allow that.
- **Give CloudFront `LIST` as well as `READ` on the bucket**, or a missing file is a 403 instead of a 404.
- **The Free plan accepts the custom "not found" page.** AWS's page doesn't mention it; it was already set
  when the plan was switched on.
- **Caching:** one year for `/_next/static/`, `no-cache` for the rest. Upload `/_next/static/` first and the
  pages last, and delete nothing, so an open page keeps working.
- **Upload the `.txt` files next to the pages too** (`support.txt`, `support/__next._tree.txt`). Next.js
  loads them when somebody clicks from page to page.
- **Tag the stack** `project=poker` and `billingScope=poker-prod`, so the existing budget covers it.
- **Pull requests lose their preview site.** `npm run dev -w @poker/web` shows it locally.
- **`CHANGELOG.md`:** add the entry after 1.2.2 has merged to `main`, or it conflicts with that release.

**Texts to change in step 3**, when they stop being true:

- `CLAUDE.md`: "What's live on mobile", and the exception for web copy under "What targets the release
  branch".
- `README.md`: the folder overview and "Deploy".
- `apps/infra/README.md`: the API's address, "What only a deploy could tell us" and the GitHub
  environments. Also describe `PokerWeb` there.
- Comments in `infra.yml`, `apiDomain.ts`, `deploymentStack.ts` and their tests, `monetization.ts` and
  `apps/web/.env.example`.
- Keep the `backend-production` environment's name: the production role only trusts that name.
