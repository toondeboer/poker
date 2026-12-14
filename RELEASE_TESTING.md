# Manual test checklist

What a human runs before a release ships. **This is the app's only end-to-end coverage** — the
Maestro suite was removed deliberately (see below), so nothing in this file is covered by a machine.

**Where the line sits.** Everything that is _logic_ lives in `@poker/core` and is unit-tested there
at ~99% coverage, enforced by a threshold in CI: blind maths, the generator's chip ladder, schedule
diffing, timer state, persistence and its corrupt/unavailable-storage fallbacks. If a rule about
_what the numbers should be_ is broken, a unit test should catch it and this checklist shouldn't
need to. What's left for a human is what unit tests structurally cannot see:

- **Does it render where it should** — safe areas, keyboard overlap, tablet width. A test can assert
  an element exists while it sits off-screen; that exact false pass happened with a native form
  sheet, whose content was in the view hierarchy and outside the sheet frame.
- **Real platform behaviour** — notifications, Live Activities, the foreground service, deep links,
  screen-wake, cold launch.
- **Real purchases.** Play Billing can't be exercised from a local build at all.

**Why there is no automated e2e.** A Maestro suite existed and was deleted in 1.2.0. It had rotted
while unwired — a hardcoded LAN address and stale selectors, no npm script and no CI job — and
wiring it up would have cost a ~20-minute Android job per PR, dominated by a cold Gradle build
rather than the flows. The judgement was that a fast CI plus an
honest manual pass beats a slow CI plus flows nobody trusts. **If you reintroduce it, cache Gradle
and gate it behind a label** — the flows themselves were never the expensive part.

**This file is a template, not a record.** Rows are reset to ⬜ when a release is cut; what actually
shipped is in [CHANGELOG.md](./CHANGELOG.md) and past results are in git history. Fill the results in
as you run each pass, and log the passes under [Passes run](#passes-run) so the next reader knows what
hardware the ✅s came from.

Mark the platform column you actually ran. **iOS and Android are not interchangeable** for anything
touching notifications, billing, or the keyboard — those are the paths that differ most.

**Legend** — every state is an icon, so scanning a column tells you where things stand.

**Done, nothing to do**

|     |                                          |
| --- | ---------------------------------------- |
| ✅  | passed, checked by hand on a real device |
| ➖  | doesn't apply on this platform           |

**Decided — shipping as-is**

|     |                                                                        |
| --- | ---------------------------------------------------------------------- |
| 🟡  | known gap, **accepted for this release** and deliberately not held for |

**Needs attention**

|     |                                                                           |
| --- | ------------------------------------------------------------------------- |
| ❌  | **broken** — write it up under [Open defects](#open-defects)              |
| 🔧  | broken, **fixed in code**, waiting on a re-test to become ✅              |
| ⬜  | not run yet                                                               |
| 🚫  | **blocked on something other than time** — read the row to find out which |

A fix landing never upgrades a row on its own: ❌ becomes 🔧, and only a re-test on hardware makes it
✅. Anything left as ❌ 🔧 ⬜ 🚫 still wants a human; 🟡 has already been ruled on.

**🚫 means four different things in this file, and conflating them wastes a session.** It used to be
defined as "needs TestFlight or Play internal testing", which is only the first of these:

| Blocked on                         | Where                                                         | What unblocks it                      |
| ---------------------------------- | ------------------------------------------------------------- | ------------------------------------- |
| A build on a store track           | §1 and §1b's billing rows, §13's locked state, §9's deep link | Submitting a candidate                |
| Somebody with an inbox             | §14's sign-up and deletion rows                               | A real address; `DEV_BACKEND` is fine |
| A second Apple ID                  | §14b's Hide My Email row                                      | Another Apple account, or accept it   |
| Time that cannot pass in a sitting | §18's six-hour session expiry                                 | Nothing — it is unit-tested instead   |

Cutting step 6 in [CLAUDE.md](./CLAUDE.md) says to run "whatever rows are marked 🚫" on the store
build. Only the first row of that table is what it means.

<a id="mirroring"></a>

## A ✅ in both columns does not always mean it was run twice

**Adopted 2026-09-20.** Most of this app is one React Native codebase, and for a large class of rows
the two platforms run the _same JavaScript against the same state_. Running those twice buys nothing
and costs the time that the rows which genuinely differ need. So where a row was verified on one
platform and **no platform-specific implementation stands behind it**, the other column is marked
from it rather than re-run.

**Mirrored:** §2, §3, §4, §11, §13, §15, §15b, §16 and §16c — blind-editor drafts, the generator,
round duration, payout arithmetic and conditional fields, the dealer, shared boards, the guideline
1.2 rows, and entitlement gating and copy. All of them are shared JS with no native component in the
path.

**Never mirrored, because this repo has been bitten by every one of them:**

|                               | Why                                                                                                                                                                     |
| ----------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| §1, §1b, §16b billing         | Two different stores, and Play Billing cannot run on an emulator at all                                                                                                 |
| §5 keyboard                   | Android's edge-to-edge means nothing here comes for free; it is the most-regressed area in the app                                                                      |
| §6 notifications, §19 push    | A foreground service and FCM against `UNUserNotificationCenter` and APNs                                                                                                |
| §7, §8 device sizes           | Different devices, not just different platforms — **D5** was a layout defect found on one and invisible on the other                                                    |
| §9 cold launch and deep links | The dev launcher owns the scheme on one and not the other                                                                                                               |
| §10 keep-awake                | A window flag against an idle timer                                                                                                                                     |
| §14, §14b accounts            | Apple and Google are different providers — **D1** succeeded on iOS and failed on Android on the same commit                                                             |
| §18 shared clock              | Its own note already says each column is **the platform that pressed**                                                                                                  |
| Sheets and navigation         | The form-sheet work in [CLAUDE.md](./CLAUDE.md) was an iOS-only failure across two `react-native-screens` versions; hardware back and swipe-back are different gestures |

**The risk this accepts, stated plainly.** D1 — a provider sign-in ending on "Unmatched Route" — was
**Android-only on a commit where iOS passed**, and would have been missed by a mirror. It is in the
never-mirrored list for exactly that reason, but the list is a judgement and judgements are wrong
sometimes. A mirrored ✅ is evidence that the logic is right, not that the platform renders it
right.

<a id="passes-run"></a>
**Passes run** — what hardware the ✅s came from, one line each. Detail that outlives a pass belongs
in the section it was found in, not here; this list is cleared when the release ships.

| #   | Where                                                                                                                                                                                                                                                                            | What it covered                                                                                                                                                                                                                                                                                                                                                                                                      |
| --- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | **Not a ✅ pass:** Android emulator (Pixel_stable, Android 15) running **candidate 2's own store bundle** (1.2.2, vc 25), turned into an APK with `bundletool` and a throwaway key, installed fresh so free. Emulators are AdMob test devices, so the live units served test ads | §16 full-screen ad rows: none inside the first 3 minutes; an ad after **Next Blinds** and after **Dismiss** (paused at full time afterwards); a round ending behind an open ad (row 1030 as now written). Pro rows can't run here: Play Billing needs a Google account                                                                                                                                               |
| 2   | **Not a ✅ pass:** iOS simulator (iPhone 17 Pro, iOS 26.5), the 2026-09-08 dev client running `b387b75`'s JS, Google's test ads                                                                                                                                                  | §16: no ad for Pro (forced locally) or inside the first 3 minutes; an ad after **Next Blinds** and **Dismiss** (paused at full time); a round ending behind an ad (alert waiting, level unchanged after ~25 min open). §12: prompt after level 1 and not on level 1, "Back" header, "Not now" / closing the sheet / recording from Settings' leaderboard leave the level, a saved prompted record returns to level 1 |
| 3   | A real iPhone running **candidate 3 from TestFlight** (1.2.2, build 38, `fbf6cf1`), free via a Sandbox Apple Account, live ad units. Reported by the owner on 2026-12-13 as one overall result ("it all works"), not row by row                                                  | §16: no ad at the first round change; the offer, **Continue to ad**, then an ad at the second; none at the third; an ad without the offer at the fourth, paused at full time after **Dismiss**; the offer closing itself when the round runs out; starting the trial from the offer. **Not covered:** the Pro and Club half of the no-ad row, and leaving an ad open for a whole round                               |
| 4   | Both phones on **candidate 4 from the stores' testing tracks** (1.2.2, iOS 39 / Android 27, `53af87e`). iPhone: free, live ad units. Android: an AdMob test device. Reported by the owner on 2026-12-14 as one overall result per check                                          | §16, both: no ad at the first round change; the offer, **Continue to ad**, then an ad at the second; the skip row. All with the alert's **Dismiss**, so **Next Blinds** on a real Android phone was not run (it passed on the emulator), nor buying from the offer or leaving it open there. §1, Android: buying Pro with a test card, and restoring it after clearing the app's storage                             |
| 5   | Both phones on **candidate 5 from the testing tracks** (1.2.2, iOS 40 / Android 28, `0d453e9`), the build to submit. Reported by the owner on 2026-12-14 as one overall result ("all good")                                                                                      | §12: the record prompt at a Reset and on going back to level 1, once per game. §2: nothing moves at the last level. §16, iPhone only: the offer and the ad at a Reset, again                                                                                                                                                                                                                                         |

> **TestFlight shows a build only to members of a tester group.** An upload can be fine and
> invisible until the tester is added to one. If a build is "missing" from TestFlight, check the
> group before rebuilding anything.

---

## 0. Before you start

- [⬜] **Rebuild the dev client on both platforms if any native dependency moved.** A dev client
  ships compiled native modules and Metro only replaces the JS, so a bumped native package
  red-screens at runtime with nothing at build time to warn you (1.1.4's
  `react-native-purchases` 10.4.0 → 10.4.4 did exactly this). `npm run pods -w @poker/mobile`,
  then `npm run ios` / `npm run android`.
- [⬜] If the app behaves strangely in ways that don't match the code, check
  `pgrep -fl GradleDaemon` — VS Code's Java extension replants the broken expo shims.
  `node apps/mobile/scripts/clean-expo-shims.js` fixes it; lint/typecheck now self-heal.
- [⬜] **Point the build at `DEV_BACKEND`, locally and uncommitted, before running any of this.**
  `backendConfig` in `apps/mobile/src/services/backendConfig.ts` now ships as **`PROD_BACKEND`**
  — it was `null` for most of 1.2.0 and this note used to say so. The consequence is the other
  way round from what it used to be: nothing is silently absent any more, and a pass run as
  checked out writes **real accounts, boards and games into the production user pool**, which
  today holds none. Test accounts are deletable from inside the app, so this is recoverable
  rather than fatal — but it is much easier not to do it.

      ```diff
      -export const backendConfig: BackendConfig | null = PROD_BACKEND;
      +export const backendConfig: BackendConfig | null = DEV_BACKEND;
      ```

      **Put both testing toggles back before the build is cut.** There are two, and checking only
      the first is how one of them ships:

      | File | Testing value | Must ship as |
      | --- | --- | --- |
      | `src/services/backendConfig.ts` | `DEV_BACKEND` | **`PROD_BACKEND`** |
      | `src/contexts/PremiumContext.tsx` | `__DEV__ && true` | `__DEV__ && false` |

      **The gate before `eas build` is cutting step 5 in [CLAUDE.md](./CLAUDE.md)**, not a
      `git status` on `apps/mobile/src`: eas-cli uploads untracked files anywhere in the tree, and
      a toggle that was _committed_ while flipped (it happened once, via `git add -A`) passes any
      working-tree check. Step 5 reads both values out of `HEAD` for that reason.

- [⬜] **Run §17, the kill switch, against dev** — and read prod with `curl` rather than deploying to
  it. The app half of those rows does not depend on which backend answers, and the prod half is one
  command: `curl https://poker-api.toondeboer.com/config` should say
  `{"accounts":true,"sharing":true}` (it did on 2026-09-04, 2026-09-12 and 2026-09-18). This said
  "against prod" until somebody worked out what that means. The flags are CDK context —
  `featureAccounts` / `featureSharing`, defaulting to `on` and absent from `cdk.json` — so flipping
  one is **a deploy to production**, and the Infra workflow cannot do it at all: its only input is
  the stage. Against dev it is
  `npm run deploy:dev -w @poker/infra -- -c featureSharing=off`, from a laptop with credentials,
  and re-running it without the flag puts it back. Doing that to prod during a review is how a
  reviewer meets a feature that has been switched off.
- [⬜] **And §15–§16 need the Club entitlement.** A dev client cannot buy it, so set
  `FORCE_PRO_IN_DEV` in `PremiumContext.tsx`, which forces Pro **and** Club. Without it the share
  button and join field are simply not there, which reads exactly like sync being broken. On a
  store build, buy it in the sandbox instead.
- [⬜] **§15 needs two devices**, and a third for the "boards follow the account" row. One phone
  cannot see any of the failures worth finding.

---

## Running the pass: what needs what

**Where things stand is `npm run testing:status`** — rows and cells per section, by icon. Do not
write a count into this file; every one it carried went stale within a day. The cost of the pass
is **setup churn** — flipping entitlements, switching backends, signing two accounts in on two
devices — so the sessions below group rows so each setup is paid for once.

**Where a session runs is not "any device".** A dev client and a store build share a bundle id, and
on Android they are signed with different keys — so swapping between them means uninstalling, which
takes the local data you were about to test with it. Keep them apart:

- **This Mac** — the iOS Simulator plus an Android emulator on a **Google Play** system image (FCM
  and the Google sign-in tab both want Play services). Dev clients, `DEV_BACKEND`.
- **The phones** — store builds only, which means `PROD_BACKEND` and the rows in §20.

Three switches decide what a build can see:

- **`FORCE_PRO_IN_DEV`** in `PremiumContext.tsx` — forces Pro **and** Club together, from one
  literal. It is the only way to exercise either without a real purchase.
- **`FORCE_FREE_IN_DEV`** beside it — forces the free/ad experience. **Only one of the two may be
  true at a time.**
- **`backendConfig`** in `backendConfig.ts` — `DEV_BACKEND` for everything on the Mac, per §0.

**Two accounts cost one inbox.** Sign-up wants an address with one `@`, no whitespace and something
either side (`validateCredentials` in `@poker/core`), so `you+a@…` and `you+b@…` are two accounts
that both arrive in one place. Every two-account session below uses the same pair.

| Session | Where                                          | Switches                 | Sections                                                                               |
| ------- | ---------------------------------------------- | ------------------------ | -------------------------------------------------------------------------------------- |
| **S1**  | Mac + a real inbox                             | both off                 | §14 accounts, including delete · §14b on Android, re-run on iOS                        |
| **S2**  | Mac                                            | PRO=true, then FREE=true | §16, run twice                                                                         |
| **S3**  | Simulator **and** emulator, signed in as A / B | PRO=true on both         | §15 boards · §15b · §18 clock · §19 registration                                       |
| **S4**  | Mac                                            | PRO=true                 | §11 payouts · §12 leaderboard · §13 dealer **on iOS**                                  |
| **S5**  | Mac                                            | both off                 | §5 keyboard first, then §2 · §3 · §4 · §8                                              |
| **S6**  | iPad Simulator                                 | PRO=true                 | §7 tablets                                                                             |
| **S7**  | Mac, against **dev**                           | both off                 | §17 kill switch                                                                        |
| **P**   | The phones, once a candidate is on a track     | none — a release build   | §20 first, then §1 · §1b · §16b · §16c · §19 delivery · §9 · §13 locked · §6 · §10 iOS |

**S1 comes first for what it unblocks**, not for itself: every two-account session is stuck behind
it, and its rows need a person with an inbox rather than a script.

**Do §5 before §11–§13.** Its failure mode — a field under the keypad, a header behind the status
bar — recurs in every sheet those sections open, and you will spot it faster having just looked for
it.

**§19 does not fully run on the Mac, whatever this used to say.** Registration does, and is worth
checking there. Delivery did not, on 2026-09-14: APNs refused the iOS Simulator's token with
`BadDeviceToken` (a dev client's sandbox token against the environment Expo sends to), and FCM
accepted the Android emulator's message without it ever appearing. The rows that end with a
notification on screen want the phones and a store build — §20.

### The switch trap

**Some rows test the _locked_ state, and those need the switch back off.** §16 in particular asks
what a non-subscriber sees, and the whole point of the share button being hidden without Club is
that it is invisible — which `FORCE_PRO_IN_DEV = true` destroys. `FORCE_FREE_IN_DEV` exists for the
opposite case, when the store account signed into the device already owns `pro_lifetime` and you
want the ad-supported UI anyway. **Only one of the two may be true at a time.** Plan on running §16
twice, once each way, rather than discovering halfway through that every locked-state row passed
because everything was unlocked.

### Where the risk actually is

- **§19's delivery rows have never been seen to work**, on any build or platform — registration is
  all that has been run. §15 and §18 were in the same state until 2026-09-13/14, and their first runs
  found the shared clock broken three separate ways and shared boards unable to remove anything.
  That is what a section nobody has opened looks like.
- **Android billing has never been exercised at all** (§1, §1b, §16b), and it is the one area a
  laptop cannot help with: it needs the Play internal track and a licence tester. Budget for it
  rather than discovering it last.
- **§14's sign-up rows need a person with an inbox**, and every two-account row in §15–§19 is
  queued behind them.
- **§11–§13 cover what this release invented.** If time runs short, short-change something else.
- **Android has seen almost none of this.** Several features were checked on an iOS Simulator only,
  and synthetic taps do not exist here — assume the first real Android tap finds something.
- **§1 blocks submission** and cannot start until the build is on a track. It is the long pole, not
  the big one.

### The shortest pass that can ship

Everything in this file is worth running; not all of it is worth holding a release for. **If the
goal is shipping soon, these are the rows a release should not go out without**, because each is a
store rejection, a lost purchase, or a headline feature that does not work — and none of them is
covered by a unit test:

1. **§20** in full, on the phones, before anything else touches them.
2. **§1, §1b and §16b** on the store builds — billing and guideline 3.1.2.
3. **§14's sign-up, confirm, sign-in, delete rows** and **§14b's completed provider sign-in against
   prod** — the sign-in card is the first thing a reviewer taps.
4. **§15's first eight rows and §18's first eleven**, on two devices — share, join, sync, and the
   shared clock the listing advertises.
5. **§16c's first six rows** — that a person can tell a one-time purchase from a subscription.
6. **§3 and §5's sheet rows, and one look at every sheet**, on both platforms.
7. **§13's peek rows on iOS**, and **§12's upgrade row** — the one piece of data a user cannot
   recreate.
8. **§19's first row on the phones** — a notification actually arriving, not just a device
   registering.

Anything else left ⬜ at submission should be a decision, not an accident: mark it 🟡 with the reason.

### Rows that cover a fix found by review

Defects fixed on the release branch that were **found by review rather than by testing** — so these are rows this checklist previously let through. Worth running
deliberately rather than waiting for them to come up in sequence.

| Fix | Where it shows up |
| --- | ----------------- |

---

## 1. Billing — the highest risk in any release · **blocks submission**

Nothing in development can exercise this fully: the Android emulator has no Play Billing
(`BILLING_UNAVAILABLE`) and the Simulator has no StoreKit configured. Needs a real device with a
sandbox/test account, and for Android, a build uploaded to a Play track.

|                                                                                                                                                                                                                                                                                                                                                                                 | iOS | Android |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --- | ------- |
| Paywall opens from **every** entry point. Settings' **Pro**, **Club**, **Presets** and **Sound Pack** cards; **Payouts**; **Leaderboard** (both its locked card _and_ "Share this board"); the **game** screen; the **Groups** sheet; and the **shared-clock** screen. **Was written as "five" and is not** — Club, Groups, the game screen and the shared clock all came later | ⬜  | ⬜      |
| Price string renders (not blank, not `one-time` alone)                                                                                                                                                                                                                                                                                                                          | ⬜  | ⬜      |
| **Purchase completes** and Pro unlocks (ads gone, Presets, Sound Pack, Payouts + Leaderboard usable)                                                                                                                                                                                                                                                                            | ⬜  | ✅      |
| **Restore purchases** works on a fresh install of the same account                                                                                                                                                                                                                                                                                                              | ⬜  | ✅      |
| Cancelling a purchase leaves the app in a sane state, no error toast                                                                                                                                                                                                                                                                                                            | ⬜  | ⬜      |
| **A refund revokes the entitlement.** Refund with _revoke access_ in the store console → the app loses Pro. **Known gap, accepted — see [Known-and-accepted](#known-and-accepted--do-not-file-these)**                                                                                                                                                                          | ⬜  | ⬜      |

### 1b. The Club subscription · **new in 1.2.0**

A subscription is not a second one-time purchase. **It ends**, and nothing in this app has ever had
to handle something a person bought stopping working — every row below is a first.

|                                                                                                                                                                                                                      | iOS | Android |
| -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --- | ------- |
| Both SKUs appear and are priced — monthly **and** annual. One store having only one of them is a half-shipped product                                                                                                | ⬜  | ⬜      |
| **Subscribing grants Pro as well.** A subscriber who never bought Pro can open the leaderboard — otherwise they are hosting a board they cannot see                                                                  | ⬜  | ⬜      |
| **Restore brings back both**, on a fresh install on the same store account — Pro and Club, not one                                                                                                                   | ⬜  | ⬜      |
| Cancelling in the store leaves the app sane, and access continues to the end of the paid period                                                                                                                      | ⬜  | ⬜      |
| **After it expires: sharing stops, and Pro does not.** Once a subscription has granted Pro it keeps it, so the boards stay visible and only hosting goes. Getting this wrong takes the sight of every board they own | ⬜  | ⬜      |
| An expired subscriber's **existing shared boards keep working for the other members** — they are still on the server, and stranding them is worse than the cost it saves                                             | ⬜  | ⬜      |
| Resubscribing restores hosting without anything being lost                                                                                                                                                           | ⬜  | ⬜      |
| A Pro-only buyer is **never** told to buy Pro again by any Club message                                                                                                                                              | ⬜  | ⬜      |

> **Expiry is the row most likely to be skipped and most likely to hurt.** `entitlementsFrom` reads
> `entitlements.all` rather than `active` precisely so a lapsed subscriber keeps Pro through a
> reinstall; these rows are what prove it.

#### The iOS life cycle, in half an hour — with a Sandbox Apple Account

**Subscribing, cancelling and lapsing are all reachable in one sitting, but only in this order.**

**What the two accounts do.** TestFlight installs the build and needs a **real** Apple Account. The
**sandbox** account only ever pays for what is bought inside the app, and is signed in at
Settings → Developer → Sandbox Apple Account. A sandbox tester's email **cannot be an existing Apple
Account** — a `+alias` works — and its email and password cannot be edited afterwards.

**Why the order matters.** A purchase made with the real Apple ID grants the entitlement to _this
install's_ RevenueCat customer, and signing a sandbox account in afterwards does not take it away:
the app keeps showing Club until that subscription lapses on its own. Signing out **before the app's
first launch** is what stops the old receipt re-attaching.

1. App Store Connect → Users and Access → **Sandbox**: create a tester, and set its **Subscription
   Renewal Rate** to **every 3 minutes**.
2. Delete the app. Reinstall it from TestFlight, then close TestFlight **without opening the app**.
3. Settings → your name → **Media & Purchases** → **Sign Out**.
4. Settings → **Developer** → **Sandbox Apple Account** → sign in as the tester. No Developer menu
   means Developer Mode is off (Settings → Privacy & Security), and turning it on restarts the phone.
5. Open the app **from the home screen**. Club and Pro must both be locked. If Club is unlocked here,
   the old receipt re-attached and this device cannot run the test.
6. Buy Club. **A sandbox tester has never bought Pro**, so the leaderboard opening is what proves
   Club grants Pro — the row a personal account can never show once it owns Pro.
7. **A sandbox subscription renews, it does not expire.** At 3 minutes it renews every 3 minutes, up
   to **12 times**, so leaving it alone takes about 36 minutes. Cancel instead: Settings → Developer
   → **Sandbox Apple Account → Manage** (older iOS: Settings → App Store → Sandbox Account → Manage),
   then wait out the current period.
8. **Force-quit and reopen** before judging: entitlements are cached for a few minutes, so a
   foreground refresh is what shows the lapse.
9. Afterwards: sign the sandbox account out, sign back in under Media & Purchases, and reinstall from
   TestFlight for a normal build.

**A plain TestFlight purchase is the slow path.** Since late 2024 a TestFlight subscription renews
**every 24 hours, up to 6 times**, lapsing around day 8 — so the expiry row is not reachable that way
in a sitting. Signing out of Media & Purchases costs nothing permanent (iCloud, Find My and backups
are a different account slot), but Apple Music and App Store downloads stop until you sign back in,
and nothing is cancelled or refunded.

#### The Android life cycle — a licence tester on the internal track

**Play accelerates the same clock, and harder.** A licence tester's subscription renews on the
timings below and then **ends after 6 renewals** (free trials and introductory periods don't count),
so a lapse is something you can sit and wait for rather than schedule around:

| Real period      | Test period     |
| ---------------- | --------------- |
| Weekly / monthly | ~5 minutes      |
| 3 months         | ~10 minutes     |
| 6 months         | ~15 minutes     |
| **Yearly**       | ~**30 minutes** |

Others worth knowing while running §1b: free trial 3 minutes, grace period 5 minutes, account hold 10
minutes, purchase acknowledgement 5 minutes — and **an unacknowledged purchase is auto-refunded after
3 minutes**, which looks exactly like a purchase silently reversing itself. Times are approximate.

**Run the expiry row on the monthly plan**, not the annual: 6 × ~5 minutes is about half an hour to a
lapse, against roughly three hours for the annual. Buy the annual once for its own §16b row and let it
be.

**Getting there:** the build must be on a Play track (internal testing is enough), signed with the
same key, and the tester's Google account added to the **licence-testing list** in Play Console
(Setup → License testing) _and_ to the track's tester list. Miss the licence list and purchases are
charged for real; miss the track and the build is not installable.

> Sources: [Testing subscriptions in TestFlight](https://developer.apple.com/help/app-store-connect/test-a-beta-version/testing-subscriptions-and-in-app-purchases-in-testflight/),
> [Create a Sandbox Apple Account](https://developer.apple.com/help/app-store-connect/test-in-app-purchases/create-a-sandbox-apple-account/),
> [Manage Sandbox Apple Account settings](https://developer.apple.com/help/app-store-connect/test-in-app-purchases/manage-sandbox-apple-account-settings/),
> [Test Google Play Billing](https://developer.android.com/google/play/billing/test).

> Set `FORCE_PRO_IN_DEV`/`FORCE_FREE_IN_DEV` in `PremiumContext.tsx` to exercise the _gated UI_
> without buying — but that does **not** test billing itself. Both flags leave the **price** fetch
> alone, so the paywall still shows a real price under either. Worth remembering the next time a
> missing price looks like a store problem: it's a read-only lookup that grants nothing, and it
> works locally.

<a id="android-billing"></a>

> **Why Android's purchase rows can't be done locally.** Play Billing only talks to an app the Play
> Store itself recognises: the package must be uploaded to a Play Console track (internal testing is
> enough), signed with the same key, and the tester's account added to the licence-testing list. A
> locally-built debug APK fails all three, which is why it returns `BILLING_UNAVAILABLE` rather than
> a purchase sheet. **These rows therefore belong to the internal-testing pass, after the build is
> uploaded** — they are never blocked on a code change, which is worth remembering when one of them
> is red. iOS is the mirror image: StoreKit sandbox works against a local device build, which is why
> its column clears earlier and why its ✅ says nothing about Android.

---

## 2. Blind structure editor

Tablet layout is covered separately in §7.

|                                                                                                                                                                                                                                                             | iOS | Android |
| ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --- | ------- |
| Settings scrolls as one page — no scroll island                                                                                                                                                                                                             | ⬜  | ⬜      |
| Blind structure row shows correct count + range, opens the editor                                                                                                                                                                                           | ⬜  | ⬜      |
| 30 rows scroll smoothly; inputs editable                                                                                                                                                                                                                    | ⬜  | ⬜      |
| Clearing a blind field shows **empty**, not `0`; blur restores the old value                                                                                                                                                                                | ⬜  | ⬜      |
| `+` → Insert below / Duplicate, at top, middle and end                                                                                                                                                                                                      | ⬜  | ⬜      |
| Delete down to 2 levels → trash buttons disable                                                                                                                                                                                                             | ⬜  | ⬜      |
| Sticky footer appears only when dirty                                                                                                                                                                                                                       | ⬜  | ⬜      |
| **Discard** restores the active values                                                                                                                                                                                                                      | ⬜  | ⬜      |
| **Apply mid-tournament keeps your level** (start Level 12, edit, apply → still 12)                                                                                                                                                                          | ⬜  | ⬜      |
| Apply a schedule **shorter** than the current level → warning shown, lands on last level, **timer does not crash**                                                                                                                                          | ⬜  | ⬜      |
| **The timer does not jump at the last level.** Step to the last level and back with Next and Previous: every element stays exactly where it is, and the card under the blinds reads "Last Level" instead of "Next Level"                                    | ✅  | ✅      |
| Tap-to-jump: confirm → timer _and_ notification/Live Activity both follow                                                                                                                                                                                   | ⬜  | ⬜      |
| Jump chip is **inert** while the draft is dirty                                                                                                                                                                                                             | ⬜  | ⬜      |
| Back with unapplied edits → Apply / Discard / Keep editing                                                                                                                                                                                                  | ⬜  | ⬜      |
| …via **hardware back** (Android), which raises the dialog. **On iOS the swipe gesture is now disabled while a draft is unapplied** — the header back button is the way out, so a draft cannot be swiped away and the navigator cannot be left inconsistent. | ⬜  | ⬜      |
| Kill the app with a dirty draft → relaunch → draft and footer still there                                                                                                                                                                                   | ⬜  | ⬜      |

---

## 3. Generator

|                                                                                  | iOS | Android |
| -------------------------------------------------------------------------------- | --- | ------- |
| Slow / Standard / Turbo produce **visibly different** schedules                  | ⬜  | ⬜      |
| Smallest chip 5, start 5 → `5/10 10/20 15/30 20/40…`, **never 6/12**             | ⬜  | ⬜      |
| Chip 25, start 25 → matches a real casino sheet (`25/50 50/100 75/150 100/200…`) | ⬜  | ⬜      |
| Chip seeds itself from the structure you're editing                              | ⬜  | ⬜      |
| Sheet reaches the bottom edge — **no see-through strip** below it                | ⬜  | ⬜      |
| "Replace structure" fits on **one line** with its icon                           | ⬜  | ⬜      |
| Replace writes the draft only; active schedule unchanged until Apply             | ⬜  | ⬜      |

---

## 4. Round duration

|                                                                                                     | iOS | Android |
| --------------------------------------------------------------------------------------------------- | --- | ------- |
| mm:ss commits on blur — no Save button needed                                                       | ⬜  | ⬜      |
| Type `12`/`30`, back out → next round is 12:30                                                      | ⬜  | ⬜      |
| Changing it **mid-round leaves the running round's remaining time alone**                           | ⬜  | ⬜      |
| A round shorter than 10s is **kept**, not silently rewritten (type `5`, leave, come back → still 5) | ⬜  | ⬜      |
| Seconds field caps at 59, and the field shows the clamped value after blur                          | ⬜  | ⬜      |

---

## 5. Keyboard behaviour

The most-regressed area in this app: Android's edge-to-edge requirement means nothing here comes for
free, and a `Modal`'s own window measures differently again. Re-check it whenever a sheet, a scroller
or a number field is touched.

|                                                                                                                                  | iOS | Android                                                                                                                                                                                    |
| -------------------------------------------------------------------------------------------------------------------------------- | --- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Focus the preset-name field → **Save Preset is fully visible** above the keyboard                                                | ⬜  | ⬜                                                                                                                                                                                         |
| No dead space / over-scroll after the nudge — clearance matches `BREATHING_ROOM = 24`                                            | ⬜  | ⬜                                                                                                                                                                                         |
| Same on a **small** phone (iPhone SE class / 720×1280)                                                                           | ⬜  | ⬜                                                                                                                                                                                         |
| **Any** focused field stays visible when the keypad opens — Settings, blind editor, sheet                                        | ⬜  | ⬜                                                                                                                                                                                         |
| Number fields show a **Done** bar above the keypad (iOS), on the **first** open                                                  | ⬜  | ➖                                                                                                                                                                                         |
| …and it doesn't look bolted on next to the keyboard's rounded edge                                                               | ⬜  | ➖                                                                                                                                                                                         |
| In a **sheet**, the Done control belongs to the sheet — nothing floating in the gap above the keypad                             | ⬜  | ⬜                                                                                                                                                                                         |
| A sheet's **footer buttons stay tappable** with the keypad up (generator: Cancel + Replace structure)                            | ⬜  | ⬜ — check on **3-button navigation** if you have it; its nav bar is roughly twice a gesture bar's, and Android reports the IME height _excluding_ it, so a shortfall shows up worst there |
| Scrolling **keeps the keypad up** — generator sheet                                                                              | ⬜  | ⬜                                                                                                                                                                                         |
| Scrolling **keeps the keypad up** — blind structure editor                                                                       | ⬜  | ⬜                                                                                                                                                                                         |
| Generator sheet fields usable with the keyboard up — sheet resizes _and_ scrolls, top not pushed off-screen                      | ⬜  | ⬜                                                                                                                                                                                         |
| Payouts: focus the **Bounty** field — now the lowest of six, so it's the one Android's edge-to-edge would leave under the keypad | ⬜  | ⬜                                                                                                                                                                                         |
| Leaderboard: focus **Add a player** with the roster long enough to scroll — field stays visible                                  | ⬜  | ⬜                                                                                                                                                                                         |

---

## 6. Notifications & Live Activity

|                                                                                                                                                                                                                                                                         | iOS | Android |
| ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --- | ------- |
| Round expiry fires the alert + alarm with the app **foregrounded**                                                                                                                                                                                                      | ⬜  | ⬜      |
| Expiry while **backgrounded** advances **exactly one** level, and says so if more time passed                                                                                                                                                                           | ⬜  | ⬜      |
| Live Activity / notification show the right level + time, and the "open the app" caption                                                                                                                                                                                | ⬜  | ⬜      |
| Blinds are the most prominent thing on it, after the countdown                                                                                                                                                                                                          | ⬜  | ⬜      |
| After a level jump, the pending "time's up" notification names the **new** next blind                                                                                                                                                                                   | ⬜  | ➖      |
| Notification survives swipe-away from Recents — start a round, swipe the app out of the app switcher, and the timer notification keeps counting down instead of vanishing with it                                                                                       | ➖  | ⬜      |
| First launch after install asks for notification permission **exactly once**                                                                                                                                                                                            | ➖  | ⬜      |
| **After denying once**, force-stop and relaunch → still **exactly one** dialog, and it's the system sheet ("Allow Poker Timer to send you notifications?"), not an app-drawn alert in front of it                                                                       | ➖  | ⬜      |
| Denying **twice** blocks the permission permanently (Android's own behaviour) — confirm the background timer degrades rather than crashes, and that Metro logs the "permanently denied" warning                                                                         | ➖  | ⬜      |
| **With notifications denied, Settings shows the "Notifications are off" card** at the top, above Pro. It is the only route back and has never run on a device                                                                                                           | ➖  | ⬜      |
| Its **"Turn on notifications"** button shows the _system_ dialog when Android will still ask, and falls through to the "Open Settings" alert when it will not — the permanently-blocked case                                                                            | ➖  | ⬜      |
| Granting the permission in system settings and **returning to the app makes the card disappear** without a relaunch                                                                                                                                                     | ➖  | ⬜      |
| The card is **absent** whenever notifications are allowed, and absent on iOS entirely                                                                                                                                                                                   | ⬜  | ⬜      |
| **Force-quit mid-round, relaunch → exactly one Live Activity**, not two. Repeat three times: still one, and it's the live round rather than a stale one                                                                                                                 | ⬜  | ➖      |
| Stopping/resetting the timer leaves **no** Live Activity behind — **🟡 it does not, and that is accepted for 1.2.0.** There is no Stop control at all, and Reset leaves the card up. Swiping it away by hand is the only way to clear it                                | ⬜  | ⬜      |
| Swipe a Live Activity away by hand mid-round, then change level → a fresh card appears and there is still only one                                                                                                                                                      | ⬜  | ➖      |
| **No notification badge on the app icon.** Start a round so the timer notification is up, then look at the launcher icon — no dot, no count. New in 1.2.0 (#278), and it had no row until it was noticed there wasn't one                                               | ➖  | ⬜      |
| 🚫 **Upgrading from 1.1.4 clears the old notification channels.** Android channels are immutable once created, so #278 had to mint `...V2` ids and delete the originals. Needs 1.1.4 and this release installed from Play in sequence — [see below](#channel-migration) | ➖  | ⬜      |

<a id="channel-migration"></a>

> **Why the channel-migration row is 🚫.** A notification channel cannot be changed after it is
> created — that is the whole reason #278 mints `PokerTimerChannelV2` / `PokerTimerAlertChannelV2`
> and deletes the originals rather than just setting `setShowBadge(false)` on them. So the fix has
> two halves: new installs get badge-free channels, and **upgrades have to have the old ones
> removed**. Only the first half is testable here.
>
> The second needs 1.1.4 and this release installed **from Play, in sequence**, and a sideloaded
> `preview` APK cannot stand in: it is signed with the upload keystore rather than Play's app
> signing key, so Android refuses to install it over a Play build.
>
> **It matters for real users rather than testers.** Everyone updating from 1.1.4 has the old
> channels; nobody on a fresh install does. So the untested half is the one that covers the entire
> existing user base, and the tested half covers nobody who is already here.

> **Backgrounded expiry needs a release build.** `adb shell input keyevent
KEYCODE_HOME` reliably brings Expo's own `DevLauncherActivity` back on top of the task stack on a
> dev-client build (confirmed via `logcat`), so resuming afterwards showed the dev-launcher picker
> rather than the real app state. That is dev-client tooling noise and never present in a release
> build, which is why the row was marked un-automatable rather than broken — it needs a
> release-configuration build on a real device, run by hand.
>
> Worth keeping as the pattern rather than the incident: when a row cannot be exercised, check
> whether the obstacle belongs to the **build type** before concluding it belongs to the app. Three
> separate blockers this release — this one, the deep-link cold launch, and D1's redirect — were all
> the dev launcher owning something a release build does not give it.

---

## 7. Tablets

**The Android tablet column was measured, not eyeballed** — `Android_tablet` emulator, 2560x1600 at
density 320, so **1280x800dp**, running the release-configuration `preview` APK. Screens reached by
`pokerkit://` deep links, which a release build answers directly; sheets by tapping through `adb`.
Each figure below is the span of the content against the page background, sampled across several
rows of the screenshot:

| Surface                    | Measured                            | Against                     |
| -------------------------- | ----------------------------------- | --------------------------- |
| Settings                   | **968dp**, equal 156dp margins      | 1000 cap, less 2x16 padding |
| Blind editor               | **868dp**, equal 206dp margins      | 900 cap, less 2x16 padding  |
| Timer card                 | **500dp**, equal 390dp margins      | centred, not full-bleed     |
| Generator sheet, Pro sheet | **640dp** each, equal 320dp margins | 640 cap, exactly            |

**Why pixels rather than "it looks right".** The standing example in this repo is a form sheet that
satisfied an `assertVisible` while its content sat outside the sheet frame entirely — visible to the
test, invisible to a person. A span is the cheapest thing that cannot be fooled that way, and it is
also how D5 was both found (342dp where 868 was wanted) and confirmed.

**Two rows could not be cleared this way**, and the reason is worth keeping: payouts and the
leaderboard's record sheet both need **Pro**, and Play Billing does not exist on an emulator
(`BILLING_UNAVAILABLE`) — the same constraint that keeps §1's Android column off local builds. A
layout row can hide behind an entitlement.

|                                                                                                                                                                   | iPad | Android tablet |
| ----------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---- | -------------- |
| Settings: Tournament + Presets **side by side**, capped and centred                                                                                               | ⬜   | ⬜             |
| Blind editor list + sticky footer capped at 900 and centred                                                                                                       | ⬜   | ⬜             |
| Timer card centred, not full-bleed                                                                                                                                | ⬜   | ⬜             |
| Generator and Pro sheets capped at 640 and centred, **not** full-bleed (the 1.2.0 fix — was 🟡 accepted in 1.1.4)                                                 | ⬜   | ⬜             |
| Payouts: cards capped and centred, payout rows readable                                                                                                           | ⬜   | ⬜             |
| Leaderboard: standings and the record sheet capped and centred — **standings verified on an iPad Pro simulator; the record sheet needs a tap and was not opened** | ⬜   | ⬜             |
| iPad **mini** still gets the phone layout                                                                                                                         | ⬜   | ➖             |

---

## 8. Small phones

|                                                                                                                                                                                                                                                                                          | iOS | Android |
| ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --- | ------- |
| Timer fits with no scrolling, nothing clipped                                                                                                                                                                                                                                            | ⬜  | ⬜      |
| Settings cards readable, no overlap                                                                                                                                                                                                                                                      | ⬜  | ⬜      |
| Blind rows: level chip, LIVE badge and both buttons all fit                                                                                                                                                                                                                              | ⬜  | ⬜      |
| Payouts: "Paid places" segments wrap rather than breaking a label mid-word. **Six players is enough** — the control is Auto + 1..6 and `MAX_PAID_PLACES` is 6, so a bigger field adds nothing. Was written as "25+ players, which offers the most segments", which is not how it behaves | ⬜  | ⬜      |

---

## 9. Cold launch

|                                                                                                                  | iOS | Android |
| ---------------------------------------------------------------------------------------------------------------- | --- | ------- |
| Launch → no visible resize before the timer appears                                                              | ⬜  | ⬜      |
| Leaderboard survives a force-stop: players, games and standings all still there                                  | ⬜  | ⬜      |
| Payout settings survive a force-stop (buy-in, bounty, denomination, pinned places)                               | ⬜  | ⬜      |
| Deep link straight to `pokerkit://settings` and `pokerkit://blinds` → splash lifts **immediately**, not after 4s | ⬜  | ⬜      |

> **Why the deep-link row is 🚫:** same root cause as §6's blocker. `adb shell am start -W -a
android.intent.action.VIEW -d "pokerkit://blinds" com.toondeboer.pokerkit` on a fully force-stopped
> process reports `LaunchState: COLD` / `Activity: ...DevLauncherActivity` — the deep link resolves
> to Expo's dev-launcher picker, not `MainActivity`, because the dev launcher owns the URL scheme.
> `DevLauncherActivity` doesn't exist in a release build, so this row is untestable against
> dev-client tooling by construction. Needs the TestFlight / Play internal build.

---

## 10. Screen stays awake

The screen is held on while a round counts down, and released on pause/stop. **The releasing half
had never been verified on hardware until 1.2.0** — the 1.1.4 fix routed every transition through
one module-level queue in `useKeepScreenAwake.ts` and then shipped untested, verified on Android
but not iOS, and it stayed that way for a release. Both halves are now confirmed on a device, so
the carry-over entry `ROADMAP.md` kept for it is gone.

**Before testing, check the device isn't the reason.** Set a short auto-lock — iOS
_Settings → Display & Brightness → Auto-Lock → 30 Seconds_ (it must not be _Never_), Android
_Settings → Display → Screen timeout → 30 seconds_. A phone set to never sleep will fail every row
here no matter what the app does. If a row still fails, the Metro log shows whether
`keep-awake: releasing screen lock` was reached, which splits an app bug from OS behaviour in one
line.

**Check the window flag, not just your eyes.** `adb shell dumpsys window | grep -c 'fl=KEEP_SCREEN_ON'`
is 1 while the lock is held and 0 once it's released, which answers the question in one line and
doesn't need you to sit and watch a screen for a whole auto-lock interval. Confirm the sleep itself
with `adb shell dumpsys power | grep mWakefulness` (`Awake` / `Asleep`). **Read it from a known
baseline** — force-stop, relaunch, and check the flag is 0 _before_ starting a round. A relaunch can
restore a running tournament and re-acquire the lock on its own, which makes the next Start/Pause tap
land the opposite way round and reads exactly like a broken release.

|                                                                                                                                                                                   | iOS | Android |
| --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --- | ------- |
| Screen doesn't sleep while a round is running, left untouched past the OS timeout                                                                                                 | ⬜  | ⬜      |
| Pausing releases it — the screen sleeps normally again                                                                                                                            | ⬜  | ⬜      |
| Stopping/resetting releases it too                                                                                                                                                | ⬜  | ⬜      |
| With a round **running**, leave the timer screen for Settings — the screen should still stay awake (the round is still going), and start sleeping again once you pause from there | ⬜  | ⬜      |

---

## 11. Payouts (Pro)

Almost all of the _arithmetic_ here is unit-tested in `@poker/core` — the table summing to exactly
the prize pool is asserted across the whole realistic input range, so a row that just re-adds the
numbers is wasted effort. **What's left for a human is the screen**: that the controls fit, the
keypad doesn't cover them, and the figures land where you can read them.

**Not a bug: the top payout can break the rounding.** With buy-in 35, bounty 4, 8 players and
"Round payouts to" 5, first place gets **98**. The pool is 8 x 35 - 8 x 4 = 248, which is 49 fives
with **3 left over that cannot be expressed in fives at all**. `distribute()` in
`packages/core/src/payouts/payoutStructure.ts` gives that remainder to the largest weight rather
than dropping it, deliberately -- "money that vanishes from a payout table is a bug the host
discovers with cash in hand". So every place is a multiple of the denomination **except** the top
one, which absorbs the indivisible part. The percentages are derived from the actual amounts, so
they legitimately read as non-round numbers too.

Set `FORCE_PRO_IN_DEV` in `PremiumContext.tsx` to see the unlocked screen without buying.

|                                                                                                                                                                                                         | iOS | Android |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --- | ------- |
| Locked state: Settings row shows the Pro pill, the screen still opens and offers the unlock                                                                                                             | ⬜  | ⬜      |
| Buy-in / Players / Rebuys / Add-ons / Bounty accept typing and a **cleared field doesn't show a literal `0`**                                                                                           | ⬜  | ⬜      |
| **Add-on price** appears only once Add-ons is above 0, and disappears again at 0                                                                                                                        | ⬜  | ⬜      |
| Rebuys grow the pool and the Entries row reads "8 players + 4 rebuys". Places follow the **player** count, not entries — but a bigger pool _can_ fund one more place, so don't treat the count as fixed | ⬜  | ⬜      |
| Payout rows and "Where it comes from" reconcile on screen: prize pool + bounties = collected                                                                                                            | ⬜  | ⬜      |
| A bounty **equal to or above** the buy-in explains itself instead of showing an empty table                                                                                                             | ⬜  | ⬜      |
| Pinning a place count overrides Auto; switching back to Auto follows the field again                                                                                                                    | ⬜  | ⬜      |
| Settings' Payouts summary row updates after editing and going **back** (not just on relaunch)                                                                                                           | ⬜  | ⬜      |
| **Share payouts** opens the share sheet, and the pasted text matches the table on screen                                                                                                                | ⬜  | ⬜      |
| **Chop sheet**: shares add up to the money still on the table, and nobody is below the guarantee                                                                                                        | ⬜  | ⬜      |
| Chop sheet: the chip fields are usable with the keypad up, and the sheet header clears the status bar                                                                                                   | ⬜  | ⬜      |
| Chop button is hidden when only **one** place is paid — there is nothing to split                                                                                                                       | ⬜  | ⬜      |

---

## 12. Leaderboard (Pro)

The aggregation, ranking and tie-breaks are unit-tested. The human rows are the roster editing, the
record-a-game interaction, and persistence — see also the cold-launch row in §9, which is the one
that matters most here because **this is the only data in the app a user can't recreate by retyping
it**.

|                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       | iOS | Android |
| --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --- | ------- |
| Locked state: Pro pill on the Settings row, screen opens and offers the unlock                                                                                                                                                                                                                                                                                                                                                                                                                                        | ⬜  | ⬜      |
| Adding a player: duplicate and empty names keep the button disabled                                                                                                                                                                                                                                                                                                                                                                                                                                                   | ⬜  | ⬜      |
| Name field isn't covered by the keypad, and dismisses on return                                                                                                                                                                                                                                                                                                                                                                                                                                                       | ⬜  | ⬜      |
| Record a game: tapping who played, then tapping them in finishing order, gives 1st/2nd/3rd                                                                                                                                                                                                                                                                                                                                                                                                                            | ⬜  | ⬜      |
| ~~Winnings shown per place match the Payouts screen **for the field that turned up**~~ — **the leaderboard carries no money as of 1.2.0.** `Placing` is a player and a place, and nothing else: a board accumulating what each player has won across sessions is a bankroll tracker, which the comparable apps are rated 18+ for. The row describes a feature this release deliberately removed                                                                                                                       | ➖  | ➖      |
| Un-picking a player who was already ranked also clears their place                                                                                                                                                                                                                                                                                                                                                                                                                                                    | ⬜  | ⬜      |
| Saving updates the standings, and Settings' summary row, immediately                                                                                                                                                                                                                                                                                                                                                                                                                                                  | ⬜  | ⬜      |
| Removing a player keeps past games — everyone else's totals unchanged                                                                                                                                                                                                                                                                                                                                                                                                                                                 | ⬜  | ⬜      |
| **End-of-game prompt, once per game:** go up to level 3 or higher, then reset → "Record this game?" appears. "Not now", then keep playing and reset again → **no second prompt** in that game                                                                                                                                                                                                                                                                                                                         | ✅  | ✅      |
| **Going back to level 1 asks once too.** Get to level 3 or higher without resetting, then tap Previous down to level 1 → "Record the last game?" on arriving, once. Already asked in that game → nothing. In the new game, nothing until it has reached level 3 itself                                                                                                                                                                                                                                                | ✅  | ✅      |
| **The prompt's other ways in and out.** "Record" opens the sheet with the roster in it. Jumping to level 1 in the blind editor asks like Previous does. A game already recorded from the leaderboard is not asked about again                                                                                                                                                                                                                                                                                         | ⬜  | ⬜      |
| Resetting on **level 1 or 2** does _not_ prompt, and neither does Next followed by Previous from level 1 (a false start or a mis-tap, not a finished game)                                                                                                                                                                                                                                                                                                                                                            | ⬜  | ⬜      |
| No prompt with an **empty roster**, or when Pro is locked — the sheet would have nothing to offer                                                                                                                                                                                                                                                                                                                                                                                                                     | ⬜  | ⬜      |
| Back from a prompt-opened leaderboard returns to the **timer**, and the header says "Back"                                                                                                                                                                                                                                                                                                                                                                                                                            | ⬜  | ⬜      |
| **Saving the prompted record starts the next game at level 1.** The prompt's message says the blinds go back to level 1 once it's saved; record and save → back on the timer it shows **Level 1** with level 1's blinds, round paused at full time                                                                                                                                                                                                                                                                    | ⬜  | ⬜      |
| **Nothing else moves the blinds:** "Not now" on the prompt, closing the prompt-opened sheet without saving, and recording a game from the leaderboard's own **Record a game** button all leave the level where it was. "Own button" means a leaderboard opened **from Settings**: on one the prompt opened, the first save resets the blinds whichever button made it — closing the prompt's sheet and saving through the button is still the game the prompt asked about (`LeaderboardScreen`'s `resetBlindsOnSave`) | ⬜  | ⬜      |
| Record sheet: header clears the status bar and the footer clears the keypad (the §5 failure mode)                                                                                                                                                                                                                                                                                                                                                                                                                     | ⬜  | ⬜      |
| Group row shows the current board and opens the sheet; switching groups swaps the standings **and** the roster                                                                                                                                                                                                                                                                                                                                                                                                        | ⬜  | ⬜      |
| Creating a group makes it active and empty; the previous group's players and games are untouched when you switch back                                                                                                                                                                                                                                                                                                                                                                                                 | ⬜  | ⬜      |
| Renaming a group in place commits on return **and** when you tap away — a row, another group's buttons, the backdrop, Done — rather than being discarded                                                                                                                                                                                                                                                                                                                                                              | ⬜  | ⬜      |
| An empty or duplicate rename shows the reason under the field **while typing**, and leaves the group's name as it was                                                                                                                                                                                                                                                                                                                                                                                                 | ⬜  | ⬜      |
| Reopening the sheet after a rename doesn't come back mid-edit with the keyboard up                                                                                                                                                                                                                                                                                                                                                                                                                                    | ⬜  | ⬜      |
| Deleting a group warns how many games go with it, and the board falls back to another group rather than showing nothing                                                                                                                                                                                                                                                                                                                                                                                               | ⬜  | ⬜      |
| Groups sheet: the rename field isn't covered by the keypad, and the sheet header clears the status bar (the §5 failure mode)                                                                                                                                                                                                                                                                                                                                                                                          | ⬜  | ⬜      |
| **Upgrading keeps an existing leaderboard.** Record a game on the _previous_ build, update, reopen → the same players, games and standings, unchanged                                                                                                                                                                                                                                                                                                                                                                 | ⬜  | ⬜      |
| **Share standings** is disabled with nothing to report, and enabled once a game is recorded — including after **removing every player**, which keeps the games but leaves nothing to say                                                                                                                                                                                                                                                                                                                              | ⬜  | ⬜      |
| Shared standings text lists only players who have played, ranked, with no markdown characters                                                                                                                                                                                                                                                                                                                                                                                                                         | ⬜  | ⬜      |
| **Signed out, no "that's me" affordance appears** on any player row — this is the state every user is in until accounts ship                                                                                                                                                                                                                                                                                                                                                                                          | ⬜  | ⬜      |
| A player left linked to an account that no longer exists can still be **unlinked**, so they aren't stuck                                                                                                                                                                                                                                                                                                                                                                                                              | ⬜  | ⬜      |

> **Reset does not return you to level 1, and that is deliberate** — it re-clocks the _round_ and
> leaves the blind level alone, because a blinds timer has no "tournament over" button and a host
> who resets to re-clock a level after an interruption must not lose their place in the structure.
> See `useEndOfGamePrompt.ts` and the `CHANGELOG.md` entry for the prompt. **The practical
> consequence for testing:** to run the "resetting on level 1 does not prompt" row you have to get
> back to level 1 yourself — use tap-to-jump in the blind structure screen, or record a game from
> the prompt, which starts the next one at level 1 — since reset alone will not take you there.

---

## 13. Deal a hand (Pro)

**The whole betting half of this section is gone**, along with the engine it tested — see the
Gambling classification section in [ROADMAP.md](./ROADMAP.md#gambling-classification--the-rating-record).
Roughly thirty rows went with it: blinds posting, fold/check/call, raise validation, Min/Pot/All-in,
side pots, awards, finishing order, every save-to-leaderboard row, knockouts and progressive
bounties. None of that exists any more, and rows testing it would be worse than no rows.

The dealing and hand evaluation are unit-tested in `@poker/core` — every card dealt exactly once,
every showdown ranked. **What is left for a human is the passing-the-phone part**, which no test can
see: whether one player's cards are ever visible to the next, and whether the table can follow what
is happening from across it.

**The peek rows are the important ones.** They are the only thing standing between a phone changing
hands and somebody seeing a hand they should not. They were also the rows a synthetic tap could not
verify on the iOS simulator, so they have never been exercised by anything but a human.

**Run on Android, 2026-09-08** (`Pixel_stable`, API 35, dev client rebuilt for #211's native
modules), driven through `adb` against real element bounds and checked in screenshots rather than by
assertion. **One row failed and is fixed in #234**: with everybody else mucked, the table printed
"Everyone else mucked — no hand had to be shown" and displayed the remaining player's hole cards
directly above it. `showdownFor` was right; `TableView` keyed the reveal on reaching the showdown
rather than on anybody having to show. Exactly the defect class this section exists for — invisible
to a unit test, obvious in a screenshot.

|                                                                                                                                                              | iOS | Android |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------ | --- | ------- |
| Locked state: Pro pill on the Settings row, the screen still opens and offers the unlock                                                                     | ⬜  | ⬜      |
| Seating: tapping a player seats them, tapping again unseats; Deal stays disabled below two                                                                   | ⬜  | ⬜      |
| **Tapping a seat shows only that seat's two cards**, and tapping it again hides them                                                                         | ⬜  | ⬜      |
| **Tapping a second seat hides the first.** Never two hands visible at once — this is the one that matters when the phone is going round                      | ⬜  | ⬜      |
| **Turning a street hides whatever was showing.** Deal the flop with a hand revealed and it must close, or the next player inherits it                        | ⬜  | ⬜      |
| Muck takes a seat out: the row dims, they are left out of the showdown, and the "in" count drops                                                             | ⬜  | ⬜      |
| Mucking down to one player leaves **no cards shown** at the showdown — an uncontested hand is not revealed                                                   | ⬜  | ⬜      |
| The showdown reveals every hand still in, ranked best first, with the winner starred and each hand named                                                     | ⬜  | ⬜      |
| **No chips, no pot, no bet and no amount appear anywhere on the screen.** Check by eye, in a screenshot — this is the property the rating rests on           | ⬜  | ⬜      |
| The action to take a seat out reads **Muck**, never Fold                                                                                                     | ⬜  | ⬜      |
| **A hand survives a force-stop.** Deal, kill the app from the switcher, reopen → the same board and the same hole cards come back                            | ⬜  | ⬜      |
| A finished hand survives too: the showdown is still on screen after a relaunch                                                                               | ⬜  | ⬜      |
| "Next hand" deals again and the button moves on                                                                                                              | ⬜  | ⬜      |
| Ending a game where **nothing has been dealt** does not ask — there is nothing to lose                                                                       | ⬜  | ⬜      |
| Ending a game mid-evening asks first, and cancelling keeps the cards                                                                                         | ⬜  | ⬜      |
| 🚫 Readable across a table — card faces and whose cards are showing, at arm's length. **Needs a real table**, and no screenshot substitutes for the distance | ⬜  | ⬜      |
| Tablet: the table is capped and centred rather than running the full width                                                                                   | ⬜  | ⬜      |

**Why three rows are not ✅ on Android:**

- **Locked state — 🚫 on a dev build.** `FORCE_PRO_IN_DEV` has to be `true` to reach this screen at
  all locally, which is the same switch that hides the locked state. Needs the TestFlight / Play
  internal build, like the billing rows.
- **"Next hand" — 🟡 dealing again is verified; the button moving is not.** The button index is not
  drawn anywhere on the table, so there is nothing on screen to check it against. The rotation is
  unit-tested in `dealerSession.test.ts`.
- **Readable across a table — 🚫 by nature.** An emulator on a laptop cannot answer "legible at
  arm's length across a kitchen table". Needs a real device and a real table.

**A seat sitting out is not reachable from the app** — there is no control for it, so there is no
row. The dead code path is tracked in [ROADMAP.md](./ROADMAP.md#minor-cleanups).

---

## 14. Accounts · **new in 1.2.0**

Every screen here was written, wired to Cognito and exercised from a script. **The email flow has
not been completed from inside the app**, which is a different thing — the script never mistyped a
code, never backgrounded the phone mid-flow, and never had to find the entry point.

**Read this before starting.** The account screens are reachable from Settings, and `backendConfig`
must point at a real backend or they cannot work at all. If sign-up says the build cannot do it,
that is the switch, not a bug.

**The email flow has now been completed from inside the app, on iOS** — sign-up, a real code
arriving in the inbox from `Poker Blinds Timer`, a wrong code retried, and confirmation signing in.
That happened against **prod**, which is the pool that matters: it is prod SES's deliverability that
would bite on launch day, and a dev-pool pass cannot prove it.

**Android is still partly run.** What a laptop can drive was driven; **every row that needs a
confirmation code is 🚫, because running it needs somebody with an inbox.** These rows are never
mirrored, so iOS clearing them says nothing about Android — see the note under the table.

**Those 🚫 are now runnable.** The blocker was an inbox and a build that could reach these screens;
the `preview`-profile APK is both — release configuration, `PROD_BACKEND`, `expo-crypto` compiled
in. Repeat the iOS pass on Android with fresh `+aliases`: the ones used on iOS are spent, and
sign-up rows need an address Cognito has not seen.

|                                                                                                                                                                                                                                                                                                                                                                                                                                   | iOS | Android |
| --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --- | ------- |
| After signing in **with email**, only the signed-in card shows — no second Sign in or Create-an-account form beneath it                                                                                                                                                                                                                                                                                                           | ⬜  | ⬜      |
| Settings shows the account row, and it opens the account screen                                                                                                                                                                                                                                                                                                                                                                   | ⬜  | ⬜      |
| **Sign up with a real address → the code arrives.** This is the row the whole feature rests on: Cognito's own sender was capped and landed in spam, which is why it now goes through SES                                                                                                                                                                                                                                          | ⬜  | ⬜      |
| The code arrives **in the inbox, not spam**, and is from `Poker Blinds Timer`                                                                                                                                                                                                                                                                                                                                                     | ⬜  | ⬜      |
| Confirming with the emailed code signs you in                                                                                                                                                                                                                                                                                                                                                                                     | ⬜  | ⬜      |
| 🚫 **After confirming, the account can reset its password.** **There is no password reset yet — see [Known-and-accepted](#known-and-accepted--do-not-file-these).** The original note stands for whenever it is built: a user confirmed without the emailed code ends up `email_verified: false` and Cognito refuses to send to them at all, which reads as a mail failure and is not one. [See D-note](#accounts-email-verified) | ⬜  | ⬜      |
| A **wrong code** says so and lets you try again, rather than dead-ending                                                                                                                                                                                                                                                                                                                                                          | ⬜  | ⬜      |
| An **already-taken email** says so in words, not an error code                                                                                                                                                                                                                                                                                                                                                                    | ⬜  | ⬜      |
| A **wrong password** on sign-in says so and does not clear the email field                                                                                                                                                                                                                                                                                                                                                        | ⬜  | ⬜      |
| Sign out, then sign back in — the boards are still there                                                                                                                                                                                                                                                                                                                                                                          | ⬜  | ⬜      |
| **Force-quit mid-sign-up, relaunch** → not signed in and not stuck; signing up again with the same address behaves sanely.                                                                                                                                                                                                                                                                                                        | ⬜  | ⬜      |
| **Airplane mode during sign-in** says there is no connection, and does **not** sign you out of an existing session                                                                                                                                                                                                                                                                                                                | ⬜  | ⬜      |
| **Delete account removes the data, not just the login.** Delete, then sign up again with the same address: no old boards, no old claims. App Store 5.1.1(v) asks for the data as well                                                                                                                                                                                                                                             | ⬜  | ⬜      |
| After deleting, the app still works — local boards intact, timer fine, no crash on next launch                                                                                                                                                                                                                                                                                                                                    | ⬜  | ⬜      |

**These 🚫 are a different blocker from the billing rows.** They are not blocked on a store build
— `DEV_BACKEND` reaches a real Cognito pool and SES has production access, so the flow works. They
are blocked on **somebody with an inbox**: every one of them turns on receiving a confirmation code,
and that is the one step no script can do honestly.

**They do not need `DEV_BACKEND`, and reaching for it is the worse option.** That instruction dates
from when a dev client was the only way to open these screens. It is not any more: TestFlight and a
`preview`-profile APK both carry `PROD_BACKEND` and have the native modules compiled in. Running
against prod therefore needs **no `backendConfig` edit at all** — which removes the single line that
has been committed by mistake twice in this repo (#283, caught by the clean-tree gate and fixed in
#286; `dc786d1` before it) — and it exercises prod SES rather than dev's. Accounts are new in 1.2.0
and 1.2.0 has not shipped, so there are no real users in that pool to endanger, and the delete row
cleans up after itself by design.

**Use a real address you control, with `+aliases`.** Cognito treats every distinct address string as
a distinct user while Gmail delivers the lot to one inbox, so one mailbox supplies as many accounts
as the ordering needs.

**What the two 🟡 mean:**

- **Wrong password.** The half that could be checked was checked: a failed sign-in **keeps the email
  field**, which is what the row is really guarding against. The wording of the wrong-password
  message itself needs an account that exists.
- **Airplane mode.** Says there is no connection, in words, and keeps what was typed — verified. The
  second half of the row, that it does **not** sign you out of an existing session, needs a session,
  so it needs the sign-up rows above first.

<a id="accounts-email-verified"></a>

> **Why the password-reset row is there.** Both smoke accounts were `CONFIRMED` with
> `email_verified: false`, because they had been confirmed administratively rather than through the
> emailed code. Cognito then refuses to send to them — _"no registered/verified email"_ — which looks
> exactly like SES being broken. Real sign-up should set it; this row is what proves it does.

### 14b. Signing in with Apple and Google

**Needs `backendConfig = DEV_BACKEND` and a rebuilt dev client** — `expo-web-browser` and
`expo-crypto` are native, so a reloaded JS bundle talks to a binary that does not have them.

**And this is not scoped to sign-in — it takes the whole app down at launch.** `socialSignIn.ts`
imports `expo-crypto` at module scope, and it is pulled in by `cognitoAuthProvider` →
`AuthContext` → `_layout`, so a dev client built before #211 red-screens with
`Cannot find native module 'ExpoCrypto'` before anything renders. **No section of this checklist
can be run on such a build**, not just this one. Rebuild first — see §0.

| Row                                                                                                                                                                                                                           | iOS | Android |
| ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --- | ------- |
| **Continue with Apple** on a fresh install creates an account and signs in                                                                                                                                                    | ⬜  | ⬜      |
| **Continue with Google** on a fresh install creates an account and signs in.                                                                                                                                                  | ⬜  | ⬜      |
| Signing out and back in with the same provider returns to the **same** account, not a new one                                                                                                                                 | ⬜  | ⬜      |
| **The linking case.** Sign up with email+password, sign out, then sign in with a provider on the _same address_ — the boards and season are still there. This is the one that fails silently and looks exactly like data loss | ⬜  | ⬜      |
| 🚫 **Hide My Email** — needs a **second Apple ID**, and cannot be run with one. See below                                                                                                                                     | ⬜  | ⬜      |
| Closing the provider sheet halfway leaves the screen usable, with **no red error** — cancelling is not a failure                                                                                                              | ⬜  | ⬜      |
| Declining at the provider does the same                                                                                                                                                                                       | ⬜  | ⬜      |
| **Use email instead** reveals the email form, and email sign-in still works                                                                                                                                                   | ⬜  | ⬜      |
| With no network, tapping a provider opens the sheet and **Safari** reports being offline; dismissing it leaves no app error                                                                                                   | ⬜  | ⬜      |

**Where the ✅s came from.** The iOS column was run on the iOS Simulator on 2026-09-07 against
`DEV_BACKEND`; Android was opened on a `Pixel_stable` API 35 emulator on 2026-09-11, which is why
only two of its rows are ticked.

**Both pools are configured correctly, and that is worth separating from the rows.** On dev and on
**prod**, both providers reach their real sign-in page: Google's names the Cognito domain (prod says
`pokerkit.auth.us-east-1.amazoncognito.com`, with **no `-dev`** — verified in logcat rather than by
reading the file), and Apple's shows the app's own icon and name, which comes from the Services ID
record. A `redirect_mismatch`, a missing identity provider or a bad client id all fail _before_ that
page, so none of them is present on either pool — and prod has its own Services ID, Google client and
redirect URIs, so dev passing says nothing about it.

**What is still not proven is a completed sign-in**, on either pool or either platform. That needs
real provider credentials, which cannot be driven from a laptop. Those rows are the highest-value
ones left in this file: the two provider buttons are the first thing on the sign-in card, so a
failure there is a Guideline 2.1 rejection rather than a missing feature.

**Two things that look like a broken sign-in and are not.** On a fresh emulator Chrome's own
first-run screen sits in front of the Custom Tab (the launch path is `BrowserProxyActivity` → Chrome
Custom Tab, confirmed in logcat). And _Declining at the provider_ is a different code path from
closing the tab — the latter is already covered, the former needs somebody to reach the provider's
own decline button.

_On Android the offline row's browser is Chrome rather than Safari; the behaviour asked for is the
same — the browser reports being offline and dismissing it leaves no app error._

**Hide My Email needs a second Apple ID, and the obvious way to test it does not work.**
Apple offers the Share/Hide choice only on _first_ authorization and remembers the answer
afterwards. Revoking at Settings → Apple ID → Sign in with Apple gets the prompt back — but it does
**not** give a clean test, because Cognito identifies a federated user by the provider's _subject_,
not by the address. That sub is stable for one Apple ID and team, so re-authorizing with a relay
address matches the same Cognito user and signs you into the account you already have; only the
email attribute changes.

That is the correct behaviour and worth knowing: identity keys on the sub, so somebody toggling
their relay settings does not fracture their account. What it means for testing is that
"a relay address gets its own account" is only reachable on a **first** sign-in from an Apple ID
that has never used the app.

The code path is in any case the same one the Google row already covers — an address matching
nothing in the pool, `no-account-to-link`, a new user. What Hide My Email adds beyond that is the
**revocation** gap: if somebody later turns the relay off, mail to them stops and password reset
fails silently. Apple's server-to-server notification endpoint is what would tell us, and it is
deliberately not built — see `ROADMAP.md`.

---

## 15. Shared boards (Club) · **new in 1.2.0, needs two devices**

**One device cannot test this.** The whole feature is a board on one phone appearing on another, and
every interesting failure — a stale board, a write that never arrives, a member seeing an empty
board — only shows with two.

**A dev client cannot buy `club`.** Set `FORCE_PRO_IN_DEV` in `PremiumContext.tsx`, which forces
both entitlements. Without it the share button and join field are simply absent, silently and
correctly, which reads exactly like sync being broken.

**It needs two accounts as well as two devices, and that is the harder half.** Checked on Android
on 2026-09-09: the share control is gated on `accountsAreReal && account && mayShare &&
group.canInvite` (`GroupsSheet.tsx`), and joining is gated on being signed in. So **every row here
is blocked behind §14's sign-up rows**, which are themselves blocked on somebody with an inbox —
budget for that before setting two phones up, because `FORCE_PRO_IN_DEV` does not help with it.

Two things were confirmed without an account and need no repeating: with nobody signed in the sheet
**explains itself rather than failing** — _"Sign in to join a board. Joining is free — the person who
shares a board is the one who pays for it."_ — and the share control is **absent rather than broken**,
which is the shape the guest rows below are about.

**Reading the table: each column is the platform that acted**, not the platform that watched. Run on
2026-09-14 on the §18 pair, Android hosting as one account and the iPhone joining as another. Invite
codes were read from the dev table rather than typed off a screenshot, which is worth doing again — a
mistyped code fails identically to a broken one.

**Why several rows are still ⬜ after a run that looked complete:** the game half of the offline row
was never done (only a player added with no signal, which arrived exactly once on reconnect), and
_Dismiss_ on the "Not saved for others" card is unverified — the tap may not have landed, and
re-joining clears a board's refusals anyway, so it could not be confirmed after the fact.

> **Test data, not a defect: Bob is still on the dev board for the guest.** The host removed him
> before removals reached the server, and the host's phone has hidden him since, so nothing can take
> him off now. Only a board used before that fix can be in this state — don't file it.

|                                                                                                                                                                                                             | iOS | Android |
| ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --- | ------- |
| **The host shares a board** — the code arrives in the share sheet with a message naming the app                                                                                                             | ⬜  | ⬜      |
| **A second device joins by pasting the code**, and the board arrives with its whole roster and season, not empty                                                                                            | ⬜  | ⬜      |
| Pasting **the entire shared message** works, not just the bare code                                                                                                                                         | ⬜  | ⬜      |
| A **wrong or expired code** says so and leaves the app usable                                                                                                                                               | ⬜  | ⬜      |
| **A guest pays nothing.** A device with neither Pro nor Club joins, and can read the board it was sent — if it hits a paywall, the feature is dead                                                          | ⬜  | ⬜      |
| That guest **cannot** create a board of their own (Pro) or share one (Club) — the create and share controls are absent, not broken                                                                          | ⬜  | ⬜      |
| **A player added on one device appears on the other** after foregrounding it                                                                                                                                | ⬜  | ⬜      |
| **A game recorded on one appears on the other**, with the same standings                                                                                                                                    | ⬜  | ⬜      |
| **Record with no signal, then reconnect.** Airplane mode, add a player and record a game, come back — both arrive, and nothing was lost or doubled                                                          | ⬜  | ⬜      |
| **A deletion propagates.** Remove a player on the host; the guest stops showing them                                                                                                                        | ⬜  | ⬜      |
| **Removing with no signal says so and changes nothing** — the player stays, and the alert says removing needs signal                                                                                        | ⬜  | ⬜      |
| **A guest has no remove, delete or rename** on a board somebody else shared — only an admin can, and a guest's used to change their phone alone                                                             | ⬜  | ⬜      |
| **A game the admin deletes stays gone on the guest** — foreground the guest twice and it does not come back                                                                                                 | ⬜  | ⬜      |
| **A board deleted locally stays deleted**, and is not re-added by the next sync                                                                                                                             | ⬜  | ⬜      |
| The **share button is absent on a board you joined** — only an admin can invite, so offering it would only ever explain itself                                                                              | ⬜  | ⬜      |
| 🚫 **Sign in on a third device → the boards are there**, without anybody sharing anything. **Needs a genuine third device** — two phones cannot show that boards follow the account rather than the pairing | ⬜  | ⬜      |
| A write the server refuses shows the "Not saved for others" card, and dismissing it works                                                                                                                   | ⬜  | ⬜      |
| Renaming a board on one device does **not** revert on the next sync                                                                                                                                         | ⬜  | ⬜      |
| **An admin sees the members button on their own board**, and a member sees none on a board they joined                                                                                                      | ⬜  | ⬜      |
| **Removing a member stops that phone syncing the board.** They keep the local copy, and their next write comes back refused rather than vanishing                                                           | ⬜  | ⬜      |
| **The code they were sent stops working afterwards** — rejoining needs a fresh one, and the sheet says the code was replaced                                                                                | ⬜  | ⬜      |
| Your own row says **"you"** and offers no remove; leaving is still on the boards list                                                                                                                       | ⬜  | ⬜      |
| The **only admin cannot be removed**, and the sheet says why rather than failing                                                                                                                            | ⬜  | ⬜      |

---

### 15b. Reporting, leaving, and the filter · **what guideline 1.2 asks for**

Apple's 1.2 wants four things of an app carrying user-generated content: a filter on what goes in, a
way to report, a way to block, and published contact details. **Three of them had no rows at all**,
and the notes for review claim all four — so these are what make the claim checkable by somebody
other than the person who wrote it. The fourth, removing a member, is new in 1.2.0 and has its rows
in §15.

|                                                                                                                                                                   | iOS | Android |
| ----------------------------------------------------------------------------------------------------------------------------------------------------------------- | --- | ------- |
| **The filter refuses a name as it is typed** — try an obvious slur as a board name and as a player name: the reason appears under the field, and nothing is saved | ⬜  | ⬜      |
| **Reporting a board you joined** — the flag icon, a reason, optional detail, and a confirmation that says a person will read it                                   | ⬜  | ⬜      |
| A report that **cannot be sent says so** (airplane mode), rather than thanking somebody for a report that never left the phone                                    | ⬜  | ⬜      |
| **Leaving takes every name on that board off the phone**, and it does not come back on the next foreground or the next sign-in                                    | ⬜  | ⬜      |

> **The other half of a report is on the server**, and it is checked once against prod in §20: a
> report raises the `ContentReports` alarm, which emails `alertEmail`. An SNS email subscription
> delivers nothing until somebody has confirmed it, so "reports are monitored and answered" is a
> promise with a confirmation link behind it.

---

## 16. Club, Pro, and what each unlocks

The rules are unit-tested in `clubPolicy`. **What a human has to check is that nobody is told to buy
something they already own**, which is the failure that reaches a store review.

|                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             | iOS | Android |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --- | ------- |
| A **Pro-only** account (no Club) can use every local feature and **cannot** share a board — and the message names Club, not Pro                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             | ⬜  | ⬜      |
| A **Club** subscriber gets Pro with it — the leaderboard works without buying Pro separately                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                | ⬜  | ⬜      |
| A Club subscriber sees **"Pro is included with Club"**, not "Pro unlocked". **The reason given here used to be wrong** — it said the second "implies a permanence they have not got", and `clubEver` means they _do_ keep Pro after a lapse. The distinction is that they did not buy Pro outright (`ownsProOutright`), not that they will lose it                                                                                                                                                                                                                                                                                                                                          | ⬜  | ⬜      |
| **Restore purchases is offered even when the app thinks you are unlocked.** The person who needs it most is the one whose purchase this device has not recognised                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           | ⬜  | ⬜      |
| Buying **Pro** while subscribed does not double-charge or confuse the paywall                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               | ⬜  | ⬜      |
| Nobody is ever told to buy something they hold — check the messages for a Pro-only, a Club-only, and a signed-out account                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   | ⬜  | ⬜      |
| A **signed-out** person tapping "Join a board" is offered a sign-in, not a paywall and not an empty sheet                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   | ⬜  | ⬜      |
| **A free user can report an ad (Guideline 2.5.18).** Under the Pro card's button, "Seen an inappropriate ad? Report it" opens a mail draft to the support address, subject "Report an ad", footer naming the platform and version. **Pro and Club users don't see it** (no ads). With no mail app set up it opens `/support` instead of doing nothing                                                                                                                                                                                                                                                                                                                                       | ⬜  | ⬜      |
| **A free user in the EEA/UK sees the ad consent form on first launch**, before any banner loads. Needs a GDPR message published in AdMob; from elsewhere set `FORCE_EEA_IN_DEV` in `services/adsConsent.ts` on a dev build. After answering (either way) banners load, and the form does not return on the next launch                                                                                                                                                                                                                                                                                                                                                                      | ⬜  | ⬜      |
| **"Ad privacy choices" under the Pro card reopens the form**, and only shows where the form applies. Outside the EEA/UK there is no form and no link, and banners load as before                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            | ⬜  | ⬜      |
| **A Pro or Club user is never shown the consent form**, including on a cold launch before the store has answered                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            | ⬜  | ⬜      |
| **First launch offline in the EEA shows no ads and no error**; the form appears on a later launch with a network                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            | ⬜  | ⬜      |
| **A full-screen ad follows every other round change.** On a free account, let two rounds run out and tap the alert's next-round button each time: the first round change after launch shows nothing; at the second: the new round starts, then (after the ad-free offer below, the first time) a full-screen ad opens over it and closes with its own close button. The clock shows the right time afterwards. Same for the alert's other button, with the clock staying paused. A dev build serves Google's test ad. **On iOS this is the row that caught [D1](#d1)**: candidate 1 never showed the ad there at all                                                                        | ✅  | ⬜      |
| **A round ending while an ad is still open is handled.** Leave the ad open until the next round runs out. **Neither platform advances the blinds by itself.** Android: the "Timer Finished!" notification fires over the ad (the ad counts as the app being away), and on closing the ad the round-end alert is waiting with the "ran out about N rounds ago, while the timer wasn't on screen" note. Its heads-up sits across the top of the screen and **takes the taps meant for the ad's ✕ until it is swiped away**. iOS: the round-end alert is waiting behind the ad, with no note (the app never left the screen). **The blocked ✕ is accepted for 1.2.2** — see Known-and-accepted | ⬜  | 🟡      |
| **No full-screen ad for Pro or Club, or at the first round change after launch**, including when reopening the app onto a round that ended while it was closed. For Pro and Club none is even requested; that is only visible in a log, so a dev build with a `console.log` in `onRoundChanged` is the way to check it                                                                                                                                                                                                                                                                                                                                                                      | ⬜  | ⬜      |
| **The "go ad-free" offer comes before the first ad of each launch.** At the round change that is due an ad, the Pro paywall opens instead, headed "An ad plays next", with Unlock Pro, the trial where available, and **Continue to ad**. Continue → the sheet closes and the ad opens (on iOS only once the sheet has fully gone). Buying Pro or starting the trial there → "Done" and **no ad**. The next due ad in the same launch comes without the offer; relaunching offers it again. **Leave the offer open until the round runs out**: it closes itself, the round-end alert appears, and the next round change shows the ad without the offer                                      | ✅  | ⬜      |
| **Opened for Pro by a free user, the paywall is about one purchase.** Subtitle "One-time unlock. Yours forever.", the Pro card, then Club as a single row. No subscription price or button is on screen, and the whole sheet fits without scrolling on a phone. Needs a build where the Club plans load, or the row is absent                                                                                                                                                                                                                                                                                                                                                               | ⬜  | ⬜      |
| **Skipping a round with Next and Reset leads to an ad at the Reset.** On a free account, just launched: Start, Next, Reset → nothing. Start, Next, Reset again → the offer, then the ad, with the clock paused at full time behind it. Keep going: every second one shows an ad, without the offer. Next on its own never shows one. **Reset on its own** and **Next, Previous, Reset** show nothing and count for nothing.                                                                                                                                                                                                                                                                 | ✅  | ✅      |
| **Skipping a round in the other order counts too.** Start, Reset, Next, Start, and again: no ad at the Start, but one at a later Reset or round end                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         | ⬜  | ⬜      |
| **"See Club" expands the full Club card in place** — both plans, the renewal sentence and both legal links — and the subtitle changes to the two-purchases line. Closing and reopening the sheet starts collapsed again                                                                                                                                                                                                                                                                                                                                                                                                                                                                     | ⬜  | ⬜      |
| **Opened for Club, nothing is collapsed**: the Club card in Settings, "Share this board" and the shared clock still open with the full Club card first. A **Pro owner** opening the sheet also sees the full Club card                                                                                                                                                                                                                                                                                                                                                                                                                                                                      | ⬜  | ⬜      |
| **A free user who has had no trial is offered one** under "Unlock Pro": the text names 14 days, says ads return and Pro features lock afterwards, that nothing is deleted, and what Pro costs. 🚫 **iOS: needs `pro_trial_14d` live in the sandbox** — without it the button is absent, which is correct                                                                                                                                                                                                                                                                                                                                                                                    | ⬜  | ⬜      |
| **Starting the trial unlocks everything Pro does and removes ads.** iOS shows the store sheet at no charge. The paywall then reads "Free trial — 14 days left" with **Unlock Pro still there**, and Settings' Pro card shows a "Trial" badge rather than collapsing to "Pro unlocked"                                                                                                                                                                                                                                                                                                                                                                                                       | ⬜  | ⬜      |
| **The trial never says "Pro unlocked", and never unlocks sharing**: Club still has to be bought, and its card still offers it                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               | ⬜  | ⬜      |
| **When the trial ends, ads return and Pro screens lock**, including with the app left open across the moment. A leaderboard and presets made during it are still there after buying Pro. On an emulator, move the clock: `adb root`, then set the date 15 days on                                                                                                                                                                                                                                                                                                                                                                                                                           | ⬜  | ⬜      |
| **A trial cannot be had twice.** After it ends the paywall says so and offers only Unlock Pro. **iOS: reinstall and Restore purchases — still ended.** Android: reinstalling does offer it again, which is known and accepted                                                                                                                                                                                                                                                                                                                                                                                                                                                               | ⬜  | ⬜      |
| **Buying Pro during a trial** leaves Pro held when the trial's date passes                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  | ⬜  | ⬜      |
| 🚫 **Club shows its free trial to an eligible user**: "Annual · 14 days free" over "then <price> a year", the same for monthly, and the terms line names the trial length, the renewal and cancelling a day before it ends. **Needs the introductory offer live in the store**; without one the ordinary prices show, which is correct                                                                                                                                                                                                                                                                                                                                                      | ⬜  | ⬜      |
| 🚫 **Somebody who has already had the Club trial sees ordinary prices**, with no "free" anywhere on the Club card                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           | ⬜  | ⬜      |
| 🚫 **Starting the Club trial unlocks Club and Pro at once**, and the store sheet shows the free period and the price that follows                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           | ⬜  | ⬜      |
| 🚫 **A Club trial cancelled before its first charge leaves nothing**: once it expires, Pro locks again and ads return. **A subscriber who has paid at least once still keeps Pro after lapsing** — check both, they are the two sides of one rule                                                                                                                                                                                                                                                                                                                                                                                                                                           | ⬜  | ⬜      |

### 16b. Buying Club · **the rows a subscription is rejected over**

**Guideline 3.1.2 is the reason for most of these.** An app selling an auto-renewable subscription
has to show its title, the length of its period and its price **in the app**, and carry working
links to the Terms of Use and the Privacy Policy. A missing link is a rejection, and it is the kind
that costs a whole review cycle.

**What actually blocks these, because "approved" is the wrong word.** Apple approves a first
auto-renewable subscription **with an app version, in the same submission** — so waiting for
approval before testing is waiting for something that cannot come first. What StoreKit wants is the
products at **Ready to Submit**; at _Missing Metadata_ it returns nothing, which is the state that
makes the Club section correctly absent rather than empty. Play approves no products at all: its
base plans start **inactive**, and an inactive one is invisible to RevenueCat.

So get both stores to Ready to Submit / active, and these rows then run on the first candidate that
reaches TestFlight or Play internal testing — before submission, not after it.

|                                                                                                                                                                                                                          | iOS | Android |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | --- | ------- |
| **The Club section appears at all** once the products are live — and is absent before, rather than showing an empty box                                                                                                  | ⬜  | ⬜      |
| **Both plans show a price**, taken from the store rather than written into the app — so it is right in every currency                                                                                                    | ⬜  | ⬜      |
| **Each says its billing period** — "Monthly" and "Annual". Price without period is the 3.1.2 rejection                                                                                                                   | ⬜  | ⬜      |
| It says **renews until cancelled**, and where to cancel — App Store on iOS, Play Store on Android                                                                                                                        | ⬜  | ⬜      |
| **"Joining a board is always free" is on screen.** The misunderstanding most likely to kill the feature                                                                                                                  | ⬜  | ⬜      |
| **Terms of Use opens `/terms`** in a browser, and the page loads                                                                                                                                                         | ⬜  | ⬜      |
| **Privacy Policy opens `/privacy-policy`**, and the page loads                                                                                                                                                           | ⬜  | ⬜      |
| Buying **monthly** grants `club` **and** `pro` — the board opens straight away, with no second purchase                                                                                                                  | ⬜  | ⬜      |
| Buying **annual** does the same                                                                                                                                                                                          | ⬜  | ⬜      |
| **Cancelling at the store** removes hosting but **leaves Pro** — the boards stay visible. This is the promise `clubEver` exists to keep                                                                                  | ⬜  | ⬜      |
| **A subscriber is never offered the plans again** — the two plan buttons are replaced by "Club active"                                                                                                                   | ⬜  | ⬜      |
| **…but the card itself stays**, carrying the renewal terms and both legal links. Changed in 1.2.0: the whole section used to vanish, which took the cancellation terms with it — away from the one person who needs them | ⬜  | ⬜      |
| Cancelling a purchase halfway leaves the sheet usable, with no error — cancelling is not a failure                                                                                                                       | ⬜  | ⬜      |
| **Restore brings back both entitlements** on a fresh install                                                                                                                                                             | ⬜  | ⬜      |

### 16c. Telling the two purchases apart · **new in 1.2.0**

**The failure these exist for is somebody starting a subscription while meaning to pay once.** Until
this release both were sold in one amber sheet headed "Pro", behind buttons that all said "Unlock
Pro", so nothing on screen distinguished a one-time purchase from a recurring one. Everything below
is about whether a person can tell, before they tap, which of the two they are buying.

|                                                                                                                                                                                                                                                                                                                                                  | iOS | Android |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | --- | ------- |
| Settings shows **two separate cards**, Pro badged **One-time** and Club badged **Subscription**                                                                                                                                                                                                                                                  | ⬜  | ⬜      |
| The two are **visibly different colours** — Pro amber, Club violet — on the cards, the pills and the buttons                                                                                                                                                                                                                                     | ⬜  | ⬜      |
| Opening the sheet from a **locked Pro feature** puts Pro first, filled; Club is below it and outlined                                                                                                                                                                                                                                            | ⬜  | ⬜      |
| Opening it from **"See Club"** puts Club first, filled; Pro is below it and outlined                                                                                                                                                                                                                                                             | ⬜  | ⬜      |
| **Both stay buyable either way** — the unfocused card is outlined, never hidden, and its button still works                                                                                                                                                                                                                                      | ⬜  | ⬜      |
| Each card says its shape in words: Pro _"paid once … nothing to renew"_, Club _"renews automatically until cancelled"_                                                                                                                                                                                                                           | ⬜  | ⬜      |
| The **shared clock** row in Settings carries a **CLUB** pill, and the Pro rows carry **PRO** pills — a subscriber sees neither on what they hold                                                                                                                                                                                                 | ⬜  | ⬜      |
| **Groups → the Club offer** appears for a signed-in non-subscriber and opens the sheet on Club                                                                                                                                                                                                                                                   | ⬜  | ⬜      |
| That offer is **absent on a cold launch until the store answers** — never shown while entitlements are still the default                                                                                                                                                                                                                         | ⬜  | ⬜      |
| **Start a clock → "See Club"** opens the sheet on Club, and the refusal sentence above it still reads the same                                                                                                                                                                                                                                   | ⬜  | ⬜      |
| Club is **absent everywhere** with `featureSharing=off` — the Settings card, the paywall's Club card, the groups offer and the clock's button                                                                                                                                                                                                    | ⬜  | ⬜      |
| Club is **absent everywhere** in a build whose subscriptions are not live — no empty card, no dead button                                                                                                                                                                                                                                        | ⬜  | ⬜      |
| **The annual plan comes first and is the filled button**; the monthly sits below it, outlined                                                                                                                                                                                                                                                    | ⬜  | ⬜      |
| The annual carries **"Save N% vs monthly"**, and N is right for the two prices **actually on screen** — work it out by hand and compare                                                                                                                                                                                                          | ⬜  | ⬜      |
| 🚫 **The claim is absent rather than wrong** when it cannot be made: only one plan returned by the store, or an annual that is not cheaper. **Needs a base plan deactivated in the store**, which is a live product change and not worth making to test a negative — `annualSavingPercent` returns `null` for both cases and that is unit-tested | ⬜  | ⬜      |
| 🚫 In a **non-euro storefront** the saving is still correct — the whole reason it is computed from numbers instead of the formatted price strings. **Needs a store account in another currency**; the arithmetic itself is unit-tested in `clubSaving.ts`                                                                                        | ⬜  | ⬜      |
| The leaderboard's free text share now reads **"Send a text summary"** and still produces exactly that — a text blob in the system share sheet                                                                                                                                                                                                    | ⬜  | ⬜      |
| **"Share this board" sits beside it**, violet, for a signed-in non-subscriber, and opens the sheet on Club                                                                                                                                                                                                                                       | ⬜  | ⬜      |
| For a **Club subscriber** the same button is grey and opens Groups — not the paywall, and not a second invite-minting path                                                                                                                                                                                                                       | ⬜  | ⬜      |
| It is **absent on a board somebody else hosts.** Inviting to one you are only a member of is refused on role, so selling Club for it is a lie                                                                                                                                                                                                    | ⬜  | ⬜      |
| It is **absent** with `featureSharing=off`, in a no-backend build, and while signed out                                                                                                                                                                                                                                                          | ⬜  | ⬜      |
| It is **absent on a cold launch until the store answers** — same rule as the Groups offer                                                                                                                                                                                                                                                        | ⬜  | ⬜      |

> **The iOS half is waiting on a lapse, not on anything being wrong.** A subscriber is never
> offered the plans again — the buttons are replaced by "Club active", which is its own ✅ row — so
> the claim cannot be read off the screen while Club is held. TestFlight purchases are sandbox
> ones and lapse after six renewals, and the paywall shows both plans again afterwards.
>
> **"Save N%" is the one row in this section that is not mirrored**, and the exception is
> deliberate. Everything else here is logic, so one platform proves it. A price claim is not: the
> two numbers come from the storefront, Apple and Google are priced independently, and the whole
> reason `annualSavingPercent` takes RevenueCat's numeric `price` rather than the formatted string
> is that the inputs differ per store. An Android ✅ therefore says nothing about what an iPhone
> displays.
>
> Worked example, at €2.99 monthly and €19.99 annual: 2.99 x 12 = 35.88, and
> 1 - 19.99/35.88 = 0.4429, which `Math.round` renders as the **44%** on screen. Do the same
> arithmetic against whatever the iPhone actually shows rather than assuming these two prices.

---

## 17. The kill switch

**An untested switch is worse than none**, because it gets reached for in an emergency. Verified
from a laptop against dev in both directions; these rows are the app half.

|                                                                                                                                                                                                                                                                                                                                                                                                                                                                         | iOS | Android |
| ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --- | ------- |
| With `featureSharing=off` deployed, a **cold launch** shows no share button and no join field, and nothing syncs                                                                                                                                                                                                                                                                                                                                                        | ⬜  | ⬜      |
| Turning it back on and relaunching restores both — within the 60-second cache                                                                                                                                                                                                                                                                                                                                                                                           | ⬜  | ⬜      |
| With `featureAccounts=off` deployed, a **cold launch** shows no Account row in Settings                                                                                                                                                                                                                                                                                                                                                                                 | ⬜  | ⬜      |
| 🚫 …and `pokerkit://account` **still opens the screen**, because a confirmation email has to land somewhere. **Split from the row above during 1.2.0's pass**: the entry point disappearing is checkable on a dev client, the deep link is not — the dev launcher owns `pokerkit://`. Proving it needs a _release_ build pointed at dev, which means committing `DEV_BACKEND` to build from, and that line has been committed by mistake twice here. Not worth one cell | ⬜  | ⬜      |
| **With the backend unreachable entirely** (airplane mode at launch), the app treats the features as off rather than queueing writes at a server that is not there                                                                                                                                                                                                                                                                                                       | ⬜  | ⬜      |

---

## 18. Shared clock (Club) · **new in 1.2.0, needs two devices**

**Needs the backend deployed with the `/sessions` routes**, and `FORCE_PRO_IN_DEV` until Club can be
bought — hosting is gated on `hasClub` and joining on being signed in, so without either the Start
button is disabled with a sentence saying why. That sentence is the feature working, not a failure.

**One device answers less here than in §15.** A session is peer-to-peer: any participant can pause,
skip a level or resume, and every interesting failure is about two clocks disagreeing. What one
device can show is the gate, the codes and the refusals.

**The transport is HTTP polling at 4s against a 5s heartbeat**, so "immediately" is the wrong
expectation throughout, and the section reads `stale` only after fifteen seconds without contact.
**Measured on 2026-09-13, a press took 6–16 seconds to reach the other phone, not the four this
used to promise** — every device's heartbeat rewrites the one stored row, so a newer press can be
overwritten before the other phone reads it, and arrives on a later beat. A pause that shows up
fifteen seconds later is a pass; one that never arrives is not. See `ROADMAP.md`.

**Reading the table: where a row involves both devices, each column is the platform that pressed.**
Run on 2026-09-13 and re-run on 2026-09-14 after #268, on an iPhone 17 Pro Simulator (iOS 26.5) and
`Pixel_stable` (API 35), both dev clients against `DEV_BACKEND` with `FORCE_PRO_IN_DEV`, signed in as
two accounts. The first run found three defects — hosting and joining refused for everyone, no press
ever leaving the phone, and heartbeats dropped on arrival — all fixed the same day, and nothing here
passed before they were.

**Two things seen once and never explained — watch for them on real phones.** Shortly after a resume,
the iPhone's countdown stood still for about seven seconds while Android's ran, then caught up. And
in one session the host stopped sending heartbeats altogether, so the joiner read "Out of touch"
while the host read "In step"; a fresh session on the same builds behaved, and the logs say nothing.
If a phone shows that asymmetry, note which one is hosting.

|                                                                                                                                              | iOS | Android |
| -------------------------------------------------------------------------------------------------------------------------------------------- | --- | ------- |
| **Settings → Tournament shows "Shared clock"**, and it opens this screen. Absent with `featureSharing=off`, and on a build with no backend   | ⬜  | ⬜      |
| **Without Club**, Start is disabled and says sharing is part of Club — and that **joining is free**                                          | ⬜  | ⬜      |
| **Signed out**, both Start and Join are disabled and each says to sign in — not "subscribe"                                                  | ⬜  | ⬜      |
| While entitlements are still loading, it says so rather than refusing — a subscriber must never be told they have not paid                   | ⬜  | ⬜      |
| **Hosting produces a six-character code** from the alphabet that drops what gets misheard — no I, O, S, Z                                    | ⬜  | ⬜      |
| **A second device joins by typing it**, and sees the same round, level and countdown within ~4s                                              | ⬜  | ⬜      |
| Lower case and spaces work — the code is normalised on the way in                                                                            | ⬜  | ⬜      |
| **A wrong code says no clock is running under it**, and leaves the screen usable                                                             | ⬜  | ⬜      |
| **Pausing on either device pauses both.** This is the row the feature exists for — and either device, not just the host                      | ⬜  | ⬜      |
| **Two people pause at the same moment** and both phones settle on the same answer rather than splitting                                      | ⬜  | ⬜      |
| A level jump travels too — `blindIndex` is in the message                                                                                    | ⬜  | ⬜      |
| **Killing the host app leaves the joiner counting down**, and it reads `stale` after ~15s rather than freezing or lying                      | ⬜  | ⬜      |
| Reopening the host **rejoins and the two agree again** within a poll                                                                         | ⬜  | ⬜      |
| **Airplane mode on the joiner** for 30s, then back: it catches up rather than needing a rejoin                                               | ⬜  | ⬜      |
| Leaving stops the polling — the clock keeps running locally and nothing further is sent                                                      | ⬜  | ⬜      |
| 🚫 **A session expires six hours after its last message.** Cannot be run in a sitting; the TTL is asserted in the store's unit tests instead | ⬜  | ⬜      |

**Where to look if it does not work.** `sessionTransport` is `null` on any build with no
`backendConfig`, and the Settings row is then absent rather than leading somewhere broken — check
that first, and check `GET /config` says `sharing` is on, because the row reads it too. A 401 on
every poll means the token, not the code.

---

## 19. Push notifications · **new in 1.2.0, needs two accounts**

**It needs credentials, and in practice a store build.** An APNs key for iOS and an FCM v1 service
account for Android, both held by EAS. **Registration can be checked anywhere** — a device that
registered has a `PUSH#<token>` row under `ACCOUNT#<its sub>` in the table. **Delivery did not run on
the Mac**, whatever this used to promise: on 2026-09-14 APNs refused the iOS Simulator's token with
`BadDeviceToken`, and FCM accepted the emulator's message without it ever appearing. Production
APNs/FCM are a different set of credentials again, so every row that ends in a notification on screen
wants the phones and a store build — see §20.

**The server bug is fixed and on prod.** `POST /me/push-token` answered 400 "no group" to every
device until #268 — the groups handler's group-id guard ran before the push routes — so no row here
could ever have passed. Prod has carried the fix since the 1.2.0 deploy, and dev additionally carries
extra push-ticket logging. If registration still fails, it is not this.

**Two quiet failures to rule out before suspecting the token:**

- **Registration rides on the notification permission and never asks for it.** A device that never
  allowed notifications simply never registers, silently and correctly. On the emulator:
  `adb shell pm grant com.toondeboer.pokerkit android.permission.POST_NOTIFICATIONS`.
- **A refused send only surfaces in a receipt**, fetched separately and later. The sender logs a
  ticket's error code now (not the token), but nothing fetches receipts at all, so a bad token or a
  revoked key leaves no trace on the server — see `ROADMAP.md`.

**It also needs two accounts**, because the sender never notifies whoever recorded the game.

**🟡 Delivery is proven; every behaviour _around_ delivery is accepted untested.** On 2026-09-19 a
game recorded on the Android raised a notification on the iPhone within seconds, naming the board and
not the player, with the recording device correctly silent — the first time push has been seen to
work at all. The rest of the section was **deliberately not run**: the cold-start tap, the offline
receiver, the outbox replaying without re-notifying, a failed push not failing the write, and an
uninstalled receiver not erroring the sender.

**The accepted risk, stated plainly:** the mitigation is error logging and monitoring, to be added
after 1.2.0, and **it does not exist yet**. Until it does there is no signal at all — nothing fetches
push receipts, so a bad token, a revoked key or a duplicate notification produces no error, no log
and no alert. A regression here is invisible until somebody reports it. Carried in
[ROADMAP.md](./ROADMAP.md).

**The duplicate-notification row is the one to run first when this is revisited.** A replayed outbox
item re-notifying is the failure most likely to reach a person, hardest to notice from the server,
and the only one of the five that annoys every member of the board at once.

**Delivery needs two real devices.** A simulator or emulator can only verify _registration_ — a `PUSH#<token>` row under `ACCOUNT#<sub>` — and never delivery: APNs
refused the Simulator's token with `BadDeviceToken` and FCM accepted the emulator's message without
it ever appearing. On two real devices signed into different accounts on the same board, the other phone is
notified within seconds, the recorder is not, and the text names the board rather than the player.

**The two things that look like a broken token and are not**, kept because they cost a session once:
a device that never allowed notifications **never registers**, silently and correctly; and a refused
send surfaces only in a **receipt**, which nothing fetches — so a bad token or a revoked key leaves
no trace on the server at all.

|                                                                                                                                                                                                                                    | iOS | Android |
| ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --- | ------- |
| **A member records a game; the other member's phone shows a notification** within a few seconds                                                                                                                                    | ⬜  | ⬜      |
| **The person who recorded it is not notified** — they are holding the phone                                                                                                                                                        | ⬜  | ⬜      |
| **It names the board, not the player.** No player name appears on the lock screen                                                                                                                                                  | ⬜  | ⬜      |
| Tapping it opens the app — and does not crash from a cold start                                                                                                                                                                    | ⬜  | ⬜      |
| **Declining the notification permission means no push, and no error.** Somebody who said no should not be asked again by this feature                                                                                              | ⬜  | ⬜      |
| 🚫 **Signed in on two devices, both are notified** — needs the _receiving_ account on two devices plus a separate sender, so **three devices** — a token is a row per device, and the second sign-in must not unregister the first | ⬜  | ⬜      |
| **Recording while the other phone is offline**: it arrives when that phone comes back, or not at all — never as a duplicate                                                                                                        | ⬜  | ⬜      |
| **The outbox replaying a queued game sends no second notification.** Only a write that actually landed notifies                                                                                                                    | ⬜  | ⬜      |
| **A failed push never fails the write.** Break it deliberately (sign out on the receiver, delete the app) and recording still succeeds                                                                                             | ⬜  | ⬜      |
| Uninstalling the receiving app and recording again does not error on the sender — the token is forgotten on `DeviceNotRegistered`                                                                                                  | ⬜  | ⬜      |

---

## 20. The store build itself · **only answerable once it is on a track**

Three things nothing else in this file covers, each of which can only be asked of a build that came
out of EAS and went to TestFlight or Play internal testing.

|                                                                                                                                                                                                                  | iOS | Android |
| ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --- | ------- |
| **It talks to prod.** Account → Continue with Google: the page must name `pokerkit.auth.us-east-1.amazoncognito.com`, with no `-dev`. This is what proves the local testing toggles did not ship                 | ⬜  | ⬜      |
| **Updating from the live version keeps everything.** Install 1.1.4 from the store, set a round length, edit a structure, save a preset — then update to the candidate and check all of it survived, Pro included | ⬜  | ⬜      |
| **A report reaches a person.** File one against prod and confirm the alarm email arrives at `alertEmail` — `/support` promises an answer within two business days.                                               | ⬜  | ⬜      |

**Run the update row before anything else touches that phone.** It needs the live version installed
with data on it, and installing the candidate is the step being tested — there is no way back except
reinstalling 1.1.4 from the store and starting again.

**And do the prod check before signing in anywhere**, because the answer changes what every row
after it means: a candidate pointed at dev writes test accounts into the pool that exists to be
thrown away, and passes everything while proving nothing about what ships.

---

## Open defects

One entry per defect found this cycle, numbered in the order they were found (D1, D2, …), with an
anchor so the rows above can link to it. Keep an entry after it's fixed so the reasoning survives the
release; the whole section is cleared when the release ships, since by then the fix is in the
changelog and the reasoning is in the commit.

|                                                   | Found in                                   | State                                             |
| ------------------------------------------------- | ------------------------------------------ | ------------------------------------------------- |
| [D1](#d1) iOS never showed a full-screen ad (§16) | Candidate 1 (iOS 36), on the iOS simulator | ✅ fixed; confirmed on an iPhone with candidate 3 |

<a id="d1"></a>

**D1 — on iOS the full-screen ad was refused every time.** The alert's buttons asked for the ad
500 ms after the tap, and on iOS the Time's Up alert's modal was still on screen then: Google's SDK
presents from the top view controller, finds one that is still presenting the alert, and gives up
with _"The provided view controller is already presenting another view controller"_. With a
2-second wait it opened every time, so it was timing, not configuration. Android never had the
problem, because an ad there is its own activity — which is why trying this row on the Android
emulator found nothing wrong.

It also lost the round count. `show()` resolves as soon as the request is handed to the SDK, and a
failed presentation arrives only as an ERROR event, so the "keep the count if showing fails" path in
`interstitial.ts` never ran. Net effect: no full-screen ads on iOS at all.

Fixed by showing the ad from the alert modal's `onDismiss` on iOS (which is why the alert now stays
mounted while hidden — an unmounted modal never reports its dismissal), and by restoring the count
from the ERROR event. Android keeps the short delay. Found on the simulator, and
confirmed on a real iPhone with candidate 3 (build 38), where the ads open as they should.

> **A `preview`-profile APK is the way round a Play block**: `distribution: internal` with no `developmentClient` gives a release-configuration
> **APK installed from a link** — no Play track, no verification, and no dev launcher owning
> `pokerkit://`. Two traps if you reach for it: it will **not** install over a Play build (upload
> keystore against Play's app signing key — uninstall first), and it cannot be promoted to a track,
> so it is a testing artifact and never the shipped one.

## Known-and-accepted — do not file these

- **A refund does not revoke the entitlement on Android.** Revoking access needs Play's
  real-time developer notifications (RTDN) wired to RevenueCat, which they are not. Accepted in
  1.2.0 (it was D2); the fix is tracked in `ROADMAP.md`.
- **There is no password reset.** `cognitoAuthProvider` has no `forgotPassword`, so §14's reset
  row cannot pass until it is built. Bounded: an address that is also a Google or Apple account
  can sign in that way instead. Accepted in 1.2.0 (it was D7); tracked in `ROADMAP.md`.
- **Renaming a shared board only renames it on the phone that did it.** There is no
  `PATCH /groups/{groupId}`, so the server's name is whatever the board was created with and can
  never be anything else. `mergeBoard` therefore keeps the **local** name — taking the server's
  would revert somebody's rename on the very next foreground, permanently — and the consequence is
  that two members can see different names for the same board. Deliberate, documented in
  `mergeBoard.ts`, `apps/infra/SYNC.md` under known gaps, and carried in `ROADMAP.md` with the fix.
  **§15's rename row is about the rename not _reverting_, which is a different thing**; it was
  re-discovered from scratch on the 1.2.0 pass because nothing here said so.

- **On Android, the round-end notification can block an open ad's ✕.** When a round runs out
  behind a full-screen ad, the "Timer Finished!" heads-up sits across the top of the screen and
  takes the taps meant for the ad's close button until it is swiped away; Back still closes the ad.
  It needs a round to end during the few seconds an ad is up, which normal level lengths make rare.
  Found on the candidate 2 emulator pass; accepted for 1.2.2 and tracked in `ROADMAP.md`.

- **iPad mini uses the phone layout** — 744pt is under the 768 threshold, deliberate.
- **`uuid` advisory (moderate)** — `xcode@3.0.1` hard-requires `^7.0.3`; no in-range fix exists.
  Build tooling only, unreachable from app code.
- **Neither the Live Activity nor the Android notification can advance the blind level on its own**
  — they have no notion of blind levels, and on iOS nothing of the app's runs while backgrounded.
  Exactly one level advances when the app is reopened, however long it was away. Deliberate; both
  surfaces carry a caption saying so.
- **The Live Activity and the notification carry no Pause/Resume/Stop buttons** — built, then
  descoped before ever shipping. Both surfaces are display-only by design (see ROADMAP.md).
- **Simulator Live Activity flakiness** — `Failed to start Live Activity` in the Simulator is
  environmental, not app code.
- **A Pro user whose entitlement resolves late sees the reserved ad band collapse once at launch.**
  The banner slot reserves its height from the first layout pass, keyed on `isPremium` (which starts
  `false`) rather than the full `shouldShowAds` policy — gating it on the async `consentResolved`
  would reintroduce a 0 → full-height jump for every free user, which is the far more common case.
- **The floating gear icon in the corner of a dev-client build** is Expo's own dev-menu trigger, not
  app UI. It never ships in a release build.
