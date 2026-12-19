# Changelog

All notable user-facing changes to the **Poker Blinds Buzzer** mobile app are documented here.
The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and the app
follows [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

Add changes under `[Unreleased]` as you merge them; roll that section into a dated,
platform-tagged heading (e.g. `## [1.1.3] - 2026-07-20 — Android`) when you cut a release.

## [Unreleased]

## [1.2.3] - 2026-12-18 — iOS & Android

### Release

- **Cut for 1.2.3.** The accumulated `[Unreleased]` entries are rolled into this heading; the date is
  the cut date and is corrected to the ship date when the release goes live. Native versions bumped
  to 1.2.3 in `Info.plist`, `build.gradle` and `app.json`.
- Store listing: `STORE_LISTING.md` opens with "Submitting 1.2.3 — everything to paste": the build
  numbers of the candidate to submit, What's New for both stores, and the App Review note covering invite links,
  password reset and crash reports. App Privacy and Data Safety were updated for the crash reports on
  2026-12-19.

### Added

- **Forgot your password?** Signing in with email now has a way back: the app emails a code, you choose
  a new password, and you're signed in. Accounts made with Google or Apple have no password and keep
  using that button.

- **The app can open invite links**, ready for a later version that sends them: a tapped
  `…/join#<code>` link opens "Join this board", and without the app the website's new `/join` page shows
  the code to paste and the way to the stores. The code is after the `#`, so it never reaches the
  website's server, and that page loads no analytics or ads. **Sharing a board still sends the code
  alone**: the only domain for the link has the developer's name in it, so links wait for a neutral one.
  The website half (the page, and the files Apple and Google read) is live on `main`.

- iOS: **Settings says when notifications are off**, with a button to turn them back on, as it already
  did on Android. Without them a round ends without a sound while the app is in the background.

- **Crash and error reports.** When the app crashes or something goes wrong in it, it reports that to
  Sentry, on servers in the EU. A report holds the error, the screens before it and the type of device. It
  never holds an account, email address, player name or board. There is no usage tracking.

### Changed

- Updated to **Expo SDK 58**, React Native 0.88 and React 19.3, which are made for the iOS 27 SDK that
  Apple requires from April 2027. It also includes Expo's fix for the extra memory use that SDK 56
  brought.

- Ads and purchases: AdMob 17 and RevenueCat 11, which uses Google Play Billing 9 on Android.

- Android: banners now use Google's standard sizes, 320×50 on phones and 728×90 on tablets. AdMob 17 only
  offers a much taller flexible banner there, which covered part of the timer.

- Tooling: Node 22.13 or later, because Expo SDK 58 needs it.

- Deal a hand: **the unused "sitting out" code is gone.** Nothing in the app could set it. Games saved by
  1.2.2 still load.

- iOS: the app now uses Apple's scene life cycle, without which an app built with the iOS 27 SDK does
  not open.

- Website: **served from AWS instead of Vercel since 2026-12-17**, at the same address, because Vercel's
  free plan is for non-commercial use only. It is now a static export in a private S3 bucket behind
  CloudFront (the `PokerWeb` stack). Every push to `main` deploys it once CI passes, and
  `npm run check:web` checks every address the stores, AdMob, AdSense and Google depend on.

- Website: the logo and screenshots are much smaller files (2.1 MB down to 0.2 MB), and the privacy
  policy says that Amazon CloudFront delivers the website.

- Tooling: CI builds the website on every pull request, and a newer push no longer cancels a run on
  `main` or a release branch.

### Fixed

- Android: **a round that ends during a full-screen ad no longer covers the ad's close button.** The
  "Timer Finished!" notification now arrives quietly in the notification list while an ad is open,
  still with its sound and vibration, instead of as a banner across the top of the screen.

- Leaderboard: **dates read "3 Sep 2026" on every phone.** They followed the phone's region, so the
  same day could read 3/9 on one phone and 9/3 on another.

- The clock and battery icons at the top stay white on every screen. They could turn black on a dark
  background, for example after opening the app through a shared link on Android.

- iOS: **"Keep editing" keeps the blind editor open.** Leaving with unapplied changes could close it
  behind the question. Swiping back now asks the question too, where it used to do nothing.

- iOS: **the round-end notification no longer goes missing after you look at the app.** Returning to the
  app during a round, or just opening Control Center, cancelled it, so the round ended without a sound
  unless the app was open. Dismissing the round-end alert now also stops the notification from repeating.

- **Reset now clears the timer from the Lock Screen** (iOS) and the notification list (Android). A paused
  card used to come straight back and stay there until it was swiped away. It returns when the next
  round starts.

### Security

- Dependencies: updates within the current version ranges that close 11 of 22 Dependabot alerts,
  including the critical one (`cross-spawn`, `ws`, `semver`, `terser`, `node-forge`, `vitest`). All are
  build and test tools, except `semver`, which the app only uses to compare its own version numbers. The
  11 that stay open are listed in `ROADMAP.md`.
- Crash reports: cleaning a report before it leaves the phone could take seconds on a very long error
  message, because three of the patterns that remove links, email addresses and ids retried from every
  character. They now take one pass. Inviting by code had the same problem in three smaller places
  (trailing punctuation and slashes). Found by CodeQL. Its last alert goes too: a test transport used
  only in development now numbers its sessions instead of drawing a random id.

## [1.2.2] - 2026-12-15 — iOS & Android

### Release

- **Shipped as iOS build 40 and Android build 28**, both from `0d453e9`. Android went live on
  2026-12-14 and iOS on 2026-12-15. Native versions are 1.2.2 in `Info.plist`, `build.gradle` and
  `app.json`.

### Added

- Mobile: **full-screen (interstitial) ads for free users, at every other round change.** Answering
  the end-of-round alert works exactly as before — "next round" starts the clock straight away — and
  a full-screen ad then opens over it; the clock keeps correct time underneath. `shouldShowInterstitial`
  in `@poker/core` refuses one for Pro and Club and before the consent gate. The count of round
  changes starts at launch, so the first round change after opening the app never shows one —
  reopening onto a round that ended while the app was closed doesn't greet you with an ad. (Candidates
  1 and 2 showed one at every round change after a 3-minute launch grace; every other round is
  clear of AdMob's "one interstitial per two user actions" guidance, and needs no timer.) Preloaded, so it appears at once or that round gets none. Non-personalized like the
  banner, so the privacy policy and store declarations are unchanged. **On iOS it waits for the
  alert to finish closing** (the modal's `onDismiss`), because iOS refuses to present an ad while
  another screen is still on top; candidate 1 used a fixed 500 ms instead and showed no ad on iOS at
  all. For Pro and Club no ad is requested either, not only not shown, and a showing that fails keeps
  the next round due one.

- Mobile: **a "go ad-free" offer before the first full-screen ad of each launch.** Instead of the
  ad, the Pro paywall opens first, headed "An ad plays next", with Unlock Pro, the 14-day trial where
  it can be started, and "Continue to ad". Continuing closes it and the ad opens once it has fully
  closed (the same iOS reason as above, via a new `onClosed` on the shared sheet); buying Pro or
  starting the trial there means no ad at all. Offered only when an ad is actually loaded, so
  "Continue to ad" always leads to one, and only once per launch, because every extra tap here is
  one a host makes mid-game. A round that runs out while the offer is open closes it and the round-end alert
  takes over (on iOS it could not present over the sheet at all, and the level was left paused
  with no alert); that ad is skipped and the next round change shows it.

- Mobile: **skipping a round counts towards the full-screen ads, and Reset can show one.** Moving up a
  level with Next and then resetting the clock ends a round without the round-end alert, so it counted
  as no round change at all and could put ads off indefinitely. That Reset now counts like the alert
  does: every second round change shows the ad (the first one of a launch after the ad-free offer).
  Next never shows an ad, and neither do Reset on its own or a level corrected with Previous, unless
  an ad was already due. Doing it in the other order (Reset, Next, Start) counts as well, and the ad
  comes at the next Reset or round end. The rule is `wasRoundSkipped` in `@poker/core`.

### Changed

- Mobile: **recording a game from the end-of-game prompt starts the next one at level 1.** Resetting
  after the blinds have climbed asks "Record this game?"; once that record is saved, the blinds go
  back to level 1, and the prompt now says so. Reset on its own still keeps the level, so re-clocking
  a round after an interruption never loses your place, and a game recorded from the leaderboard's
  own button (which may be an old one, with a tournament running) never moves the blinds. Pro only,
  like the leaderboard.

- Tooling: **CI runs on every push to `release/**`**, not only on pull requests into it. PR runs
  test each change against a proposed merge; the push run tests the merged branch that becomes the
  binary.

- Store listing: `STORE_LISTING.md` opens with "Submitting 1.2.2 — everything to paste": the release
  notes for both stores, the App Review note about the full-screen ads, and the steps in each console.

- Roadmap: building with the iOS 27 SDK is planned as 1.2.3's main job, ahead of Apple's April 2027
  deadline, with the package versions and code changes it needs. 1.2.2 is unaffected.

### Fixed

- Mobile: **"Record this game?" is asked once per game, not at every Reset.** Any Reset above level 1
  used to ask, so a host who had just started a new game was asked again and again. It now asks once,
  at whichever comes first: a Reset from level 3 up, or going back to level 1 (with Previous, or by
  jumping there in the blind editor) after a game that got that far. It asks again only after the
  blinds have been back at level 1, and not about a game whose result was already saved. The rule is
  `endOfGame` in `@poker/core`.

- Mobile: **the timer no longer jumps at the last blind level.** The "Next Level" card disappeared
  there, so everything around it moved and changed size. It now stays, reading "Last Level — The
  blinds stay here".

- Mobile: **the round-end alert no longer says the app "was closed" when it wasn't.** When more
  than a round's worth of time has passed, it now says the level ran out "while the timer wasn't on
  screen". A full-screen ad left open for a whole round counts as the app being away on Android
  (the ad is its own activity), and the old wording described something that had not happened.

## [1.2.1] - 2026-11-20 — iOS & Android

### Release

- **Cut for 1.2.1.** The accumulated `[Unreleased]` entries are rolled into this heading; the date is
  the cut date and is corrected to the ship date when the release goes live. Native versions bumped
  to 1.2.1 in `Info.plist`, `build.gradle` and `app.json`.

### Added

- Mobile: a **"Seen an inappropriate ad? Report it"** link under the Pro card in Settings, shown
  only to users who see ads. It opens a mail draft to the support address, pre-filled with the
  platform and app version, and falls back to the website's `/support` page when no mail app can
  take it. App Review Guideline 2.5.18 requires apps with ads to let users report inappropriate
  ones, and AdMob's ad-info icon covers some ads but not all, and never reaches us.

- Mobile: **a real ad consent flow, replacing the placeholder.** Free users in the EEA, UK and
  Switzerland are shown Google's consent form (the UMP SDK, through
  `react-native-google-mobile-ads`' `AdsConsent`) before the first ad is requested, and an **"Ad
  privacy choices"** link under the Pro card in Settings reopens it. Nobody else sees a form, and
  Pro and Club users are never asked, since they have no ads to consent to. Serving AdMob there
  without a certified consent platform was a standing compliance gap.
  - **Ads stay non-personalized for everyone, whatever the form's answer.** The privacy policy and
    both store privacy declarations promise that, and there is still no App Tracking Transparency
    prompt. The form decides whether ads may be requested at all, not which kind.
  - The ads SDK now starts only once the consent answer allows a request, and app measurement is
    delayed until then (`GADDelayAppMeasurementInit`, `DELAY_APP_MEASUREMENT_INIT`). It used to
    start at launch.
  - **Needs a GDPR message published in AdMob → Privacy & messaging before it does anything.**
    Without one the SDK has no form to show, and ads go on being requested exactly as before:
    observed on an Android emulator, the update fails with "no form(s) configured for the input
    app ID" and `canRequestAds` still comes back `true`, so a banner loads. Shipping without the
    message is therefore no regression, and no fix either.
  - Native config changed (manifest, `Info.plist`, a ProGuard keep rule), so existing dev clients
    need a rebuild.
- Store listing: **new screenshots for Android phone and tablet, iPhone and iPad**, the first set
  that shows 1.2.0 (timer, blind structure, payouts, leaderboard, dealer), each with a caption.
  They are tracked under `store-assets/android/screenshots/` and `store-assets/ios/screenshots/`
  and rebuilt from the raw captures by `store-assets/generate-screenshots.js`. An iPhone 6.3" set
  (1206×2622) is included as well, because App Store Connect's 6.1"/6.3" slot refuses the 6.9"
  files.

- Mobile: **the paywall shows Club's free trial when the store offers one.** An eligible user sees
  "Annual · 14 days free" with "then €19.99 a year" beneath (and the same for monthly), and the terms
  line says it renews at that price unless cancelled a day before the trial ends. The trial itself is
  an introductory offer configured in App Store Connect and Play Console; with none configured, or
  for somebody who has already had it, the sheet shows the ordinary prices as before.
- Mobile: **a 14-day free trial of Pro.** The paywall offers "Start 14-day free trial" under the
  Unlock button to anyone who has bought nothing and has not had a trial. During it everything Pro
  unlocks works and ads are off; Settings and the paywall show the days left and keep "Unlock Pro"
  on screen. When it ends, ads return and the Pro features lock again, and nothing made during it is
  deleted. It can be started once.
  - **The user starts it; it is never automatic.** On iOS it is a free in-app purchase
    (`pro_trial_14d`, "14-day Trial"), the form App Review Guideline 3.1.1 requires, and the text
    above the button states the length, what locks afterwards and what Pro costs. Android has no
    such product and records the start date on the device.
  - **Shows nothing on iOS until the product exists in App Store Connect.**
  - `Entitlements` in `@poker/core` gains `proTrial`; a trial makes `isPremium` true but never
    `ownsProOutright` or `hasClub`.

### Changed

- Store listing: **an App Store creative asset** for the new product page header and search
  results placements (iOS 27 and later), in `store-assets/ios/creative/universal.png`, built by
  `store-assets/ios/generate-creative-asset.js`. Uploaded from App Store Connect's Asset Library on
  2026-11-18, separately from the app.
- Store listing: **`STORE_LISTING.md` opens with "Submitting 1.2.1 — everything to paste"**: the
  steps for each console with the release notes and the App Review note inline. The iOS notes carry
  no emoji; the Play notes are 325 of 500 characters. The 1.2.0 release notes and the
  "stale / drafted replacement" pairs for the promotional text and description are gone, since the
  1.2.0 copy is what is live; git keeps the history.
- Website: **the privacy policy describes the consent form and the Pro trial.** The Advertising
  section says where the consent form appears, that the answer never makes ads personalized, and
  where to change it; the RevenueCat entry says it receives the date a Pro trial started. "Last
  updated" moves to November 2026. Lands with the release, since it describes 1.2.1.
- Mobile: **a Pro trial is recorded on the RevenueCat customer** as a `pro_trial_started` attribute
  holding the start date. RevenueCat's trial charts only count subscription trials, and an Android
  Pro trial never reaches the store, so this is the one place Pro trial starts can be listed and
  counted. Best effort: failing to tag never fails the trial.
- Mobile: **Club's prices show before its trial wording is known.** Trial eligibility is a second,
  slower question to the store, and waiting for it kept the whole Club offer off the paywall for
  several seconds after a cold start. The plans now appear with their prices straight away and
  switch to "14 days free" when the answer arrives. Found testing the release branch on the iPhone
  simulator.
- Mobile: **Club keeps Pro unlocked afterwards only once it has been paid for.** Pro used to stay
  with anyone who had ever held Club. A free trial that is cancelled before its first charge now
  leaves nothing behind, since otherwise starting and cancelling a trial would be a free permanent
  Pro. Nobody who has paid for Club is affected. The paywall line now reads "once you've paid for
  Club, Pro stays unlocked even if you cancel".
- Mobile: **the paywall leads with the one-time purchase again.** Opened for Pro by somebody who
  has bought nothing, the sheet reads "One-time unlock. Yours forever." and shows the Pro card with
  Club as a single row beneath it; "See Club" expands the full Club card in place, with its plans,
  renewal terms and legal links unchanged. Since 1.2.0 the same tap opened on a sentence about a
  subscription with two subscription buttons under the Pro card. Opening the sheet for Club (the
  Club card, sharing a board, starting a shared clock) is unchanged, and Pro owners and subscribers
  still see the full Club card.
- The support address moved from `apps/web/src/lib/contact.ts` into `@poker/core`
  (`CONTACT_EMAIL`), since the app links to it now too. The website re-exports it unchanged.
- Tooling: a `development-simulator` EAS build profile, for running the dev client on the local
  iOS simulators while local iOS builds are blocked on Xcode 27. No change to any shipped build.

## [1.2.0] - 2026-09-24 — iOS & Android

### Release

- **Cut for 1.2.0.** The changelog's accumulated `[Unreleased]` entries are rolled into this dated
  heading, and `ROADMAP.md` goes from 1,038 lines to 772 — every finished item out, including the
  eight sections and lines that carried their own _"Delete this when 1.2.0 is cut"_ instruction.
  The native versions needed no bump: `Info.plist`, `build.gradle` and `app.json` were set to 1.2.0
  deliberately in #148 back in August.

  **Clearing it out found four claims that contradicted shipped reality**, which is the argument for
  doing this at cut time rather than letting the file accrete:

  - The shared clock had a whole section titled _"transport absent"_ and an entry saying a real
    transport "got harder, not easier" because it needed the deleted AppSync bus stood back up. It
    needed three HTTP routes and a polling loop, and shipped.
  - Sign in with Apple and Google was _"decided, not started"_ and blocked on credentials and on the
    federated-MAU question. Both were answered — the credentials weeks ago, the pricing on
    2026-09-05 — and the file said so about the MAU question **forty lines from where it also listed
    it as open**.
  - The backend plan still described "AppSync Events for push". Push goes through Expo's service;
    AppSync was deleted in #227.
  - Three items under _before anything connects to it_ described work that has since shipped: a
    table route that no longer exists at all, Cognito's built-in email, and moving account deletion
    server-side.

  **`RELEASE_TESTING.md` was deliberately not reset**, against the letter of cutting step 3. That
  step clears the _previous_ release's results; 1.2.0's pass has not been run yet, so the ✅ in it
  are this release's own — §14b's iOS rows and the Android ones added today. Resetting now would
  erase evidence and force re-running work, which is the opposite of what the step is for. It gets
  reset when 1.2.0 ships, alongside the tag.

### Added

- **A board's admin can remove somebody from it.** The board that somebody else's name appears on
  is the one place the app lets a person put text in front of another, and until now the only
  answers to that were leaving your own board or asking the person to stop. The server has been able
  to do this all along — `DELETE /groups/{id}/members/{accountId}` has wanted `manageAdmins` since
  the routes were written, and refuses to leave a board with no admin — but nothing in the app ever
  called it. Groups → the members button on a board you administer lists everyone on it, and
  removing somebody **also replaces the invite code**, because removal without that is not
  revocation: the code they were sent would still let them back in.

  **The list has no names in it, and that is deliberate.** A board strips other people's account ids
  before it leaves the server, so the app cannot say which account holds which player; people are
  listed by when they joined. Doing better would mean undoing that, which is a worse trade than a
  list you have to read a date off.

  Not gated on Club: hosting is what the subscription buys, and moderating a board you already host
  is not something to lose when one lapses.

- **The website says plainly what the app does with money.** A new section on the support page:
  nothing is wagered, staked or paid through the app; the card table deals and holds no chips; the
  payout screen is a calculator that settles nothing; the leaderboard records results and not
  amounts. It is there because it is the question a poker app invites, and because the honest answer
  is short.

- **A finished game asks before it is thrown away.** Start a new game with an unsaved one on screen
  and the app offers to put it on the leaderboard first — it dealt every hand, so it already knows
  who finished where. Nothing is lost either way: a finished game survives the app closing, and its
  Save button is still there next time.
- **Android tells you when notifications are blocked, and how to fix it.** Turn the permission down
  and the timer cannot alert you when the blinds go up in the background — previously with no
  explanation and no way back. Settings now says so and opens the right page, and the message goes
  as soon as it is fixed.
- **A leaderboard now survives having no signal.** Adding a player or recording a game writes the
  board on the phone first and tells the server second, keeping what could not be sent in an outbox
  that is retried when the app comes back to the foreground, when somebody signs in, and on the
  next cold launch. The night at a table with one bar of reception is the case the whole thing is
  built for: nothing waits on a network, and nothing is silently lost when the network never comes.
  A write the server _refuses_ — a board somebody removed you from between Tuesday and Thursday —
  is kept aside to be shown rather than dropped or silently applied, and anything that depended on
  it is held back with it, so a game can never be recorded naming a player who was never added.
  The leaderboard says so plainly when that happens — what was not saved, why, and the part that
  matters: it is on your phone and the other players will not see it.
- **Boards can be shared.** A board's row in the groups sheet has a share button that makes an
  invite code and hands it to the usual share sheet; whoever gets it pastes it into _Join a board_
  in the same list, and the board arrives with its whole roster and season. Paste the code on its
  own or the entire message it came in — either works. The code never expires, so sharing again
  replaces the last one, which is the only way to take one back from somebody you did not mean to
  send it to. Boards follow the account rather than the phone: sign in on a second device, or
  reinstall, and every board you are on comes back. The share button only appears on boards you can
  actually invite people to. **The host pays and guests do not**: sharing a board of your own is a
  subscription, and joining one somebody sent you costs nothing at all — no account purchase, not
  even Pro, because a board you were invited to is visible without it. Everything Pro unlocks stays
  exactly as it is and nobody who has bought it loses anything — and the subscription includes Pro,
  so hosting is one purchase rather than two — and once a subscription has unlocked Pro it stays
  unlocked, so stopping it costs you the sharing and nothing else.
- **A board now reads back what other people did to it.** When the app comes to the foreground, and
  again once anything queued has been sent, each board is fetched and merged with what is already
  on the phone. Merged rather than replaced, which is the whole of the design: a board that
  existed before any of this has a history the server has never been told about, so trusting the
  server's copy would delete a season of game nights. Somebody else's additions arrive, an admin's
  removals are applied, and a game recorded thirty seconds ago does not flicker off the screen
  while the request is in flight. A game or player you delete stays deleted, and a board you rename
  keeps the name you gave it — on your phone only, since a rename is not yet sent to anybody else.
- **Deleting your account now deletes what is on the server too.** Every board membership, claim
  and shared result goes first and the login goes last — the other order leaves rows nobody can
  ever reach again, because once the login is gone there is no way to prove they were yours. If it
  is interrupted, asking again finishes the job.
- **Confirmation codes now come from an address that belongs to this app**, signed so mail
  providers can prove it. They were arriving in spam, which for a code that expires is the same as
  not arriving.
- **Anything that needs the server can be switched off without a store release.** If sharing or
  sign-in misbehaves after a release, they can be turned off from a laptop in a minute rather than
  through a review that takes days — and turned back on the same way. The app asks at every launch,
  and treats an unreachable server as off rather than queueing work at a server that is not there.
- **Claim yourself on a leaderboard.** Signed in, a player on the board can be linked to your
  account — and because every game ever recorded refers to the person rather than to an account,
  the whole season becomes yours with nothing rewritten. It can be undone, so a mis-tap costs
  nothing. Two things are refused rather than guessed at: a person somebody else has already
  claimed, and holding a second seat on the same board, since one person is one seat and holding
  two would double-count their nights. **Only visible while signed in**, which nobody can be yet.
  Signing out or deleting an account lets go of the players it had claimed, so nobody is left linked
  to an account that no longer exists — and if one ever is, it can still be unlinked rather than
  being stuck for good.
- The Pro sheet lists what Pro actually buys now. It was still selling the previous version's
  feature set — the screen where somebody decides to pay was describing an app with fewer things in
  it than the one they had just been using, and dealing a hand, the headline of this release, was
  missing from it entirely.
- The website describes the app that exists: dealing a hand when nobody brought cards, progressive
  bounties, and a dealt game putting itself on the leaderboard with knockouts included.
- Accounts can now talk to a real server. The sign-in screens are wired to Amazon Cognito, including
  the step nobody thinks about until they meet it: creating an account sends a code to your email
  and does **not** sign you in until it comes back, so the screen asks for it rather than saying
  "welcome" to somebody who is not logged in. Every refusal says what to do about it — that address
  is already taken, that code has expired, wait a minute and try again — rather than "that didn't
  work". Settings has an Account row that leads to them, and they run against a real
  user pool rather than the development stub they were written against.
- **Progressive bounties (Pro).** Knock somebody out and half their bounty is yours in cash — the
  other half goes onto your own head, so whoever is winning becomes the one worth beating. It is the
  format nobody can run on paper: the bounty on every head changes a dozen times an evening, and
  nobody is keeping that straight between hands. The app deals the game, so it keeps the ledger —
  who is worth what, who collected it, and the last player standing takes the bounty on their own
  head, which is theirs and came out of their own buy-in. The odd unit of an odd split goes into the
  pocket rather than onto the head, so somebody is handed real money tonight. If a pot goes unclaimed
  the bounty on that head has nowhere to go, and the app says so at the end rather than leaving
  somebody to count the cash and find it short. Flat bounties are unchanged and stay the default:
  one number, understood by everyone, settled at the table.
- **A game the app dealt now knows who knocked whom out (Pro).** A bounty is money that changes
  hands the moment somebody busts, a dozen times over an evening, usually while the host isn't
  watching — which is why a game written down afterwards has never tracked it, and why the
  leaderboard's money column was prize money only. A game the app deals watched every hand, so it
  knows exactly whose chips took whom out, and the board now counts knockouts and pays the bounty
  into the total. The credit goes to whoever won the pot the busted player's last chips were in,
  which with side pots is frequently _not_ whoever won the most money that hand. A split pot splits
  the bounty — one bounty between the two of them, since only one was ever collected, divided the
  same way the pot itself was. A pot nobody could claim pays no bounty to anybody, rather than
  picking a winner.
  Games recorded by hand show nothing here rather than zeros — nobody can say, and a guess rendered
  as a total is worse than no total.
- **A way back when the app breaks.** Instead of a blank screen or the app closing on itself, there
  is now a page saying what went wrong, with the message on it — the only place that message exists,
  and what makes a bug report useful. Trying again is the first offer. The second is for the case
  that trying again cannot fix: something the app saved that it can no longer read, which is loaded
  again on every launch and so fails the same way forever. Starting fresh clears the round in
  progress, the blind structure, the payout setup, presets and the sound choice — and **keeps the
  leaderboard**, because deleting the app is what somebody stuck does otherwise, and that takes
  seasons of game nights with it. It says exactly what it will take before it takes it.
- Groundwork for one clock on several phones: a screen that starts a shared clock or joins one with
  a code, and the whole loop behind it — a local pause, resume, reset or level change goes out to
  the table, and anybody else's comes back and moves this phone. There is no host: whoever is
  nearest the phone presses it, and two people pressing at once settle on the same answer rather
  than the table quietly splitting in two. It says plainly when it has lost touch, and keeps
  counting down while it has, because the phone still knows how much of the round is left — it just
  no longer knows whether somebody paused it. **Nothing links to it yet**: there is no server behind
  it, and a join code nobody else can join is worse than no join code.
- Groundwork for one clock on several phones: the protocol a shared session runs on, and the join
  code that gets read out across the table. The code leaves out every character that can be misread
  — no `O`/`0`, no `I`/`1`, no `S`/`5` — and refuses a typo rather than guessing, because guessing
  can drop somebody into a stranger's game night with a plausible countdown on it. What travels
  between phones is **how much of the round is left**, never when it ends: two phones whose clocks
  disagree by half a minute would otherwise show different countdowns on the same table, so each
  one anchors what it receives to its own clock as it arrives. **Nothing in the app uses this yet**
  — there is no server behind it, and the wiring into the timer comes next.
- Groundwork for accounts: the sign-in, sign-out and delete-account screens exist and work, and the
  seam an identity provider plugs into is defined in `@poker/core`. **Nothing links to them and no
  account is real yet** — they run against a development stub with no server behind it, so the way
  in stays closed until there is. Account deletion is built in from the start rather than added
  later, since an app that lets people create an account has to let them delete it from inside the
  app.
- **A game the app dealt puts itself on the leaderboard (Pro).** When the last chip changes hands,
  one button saves the night: everybody's finishing position is already known, because the app dealt
  every hand and watched them go out. Winnings come from the payout structure you set, priced for
  the field that actually sat down. It records the top three even when fewer places pay, so a
  friendly game still has a winner and the board's tie-breaks still work — the same rule the
  record-a-game sheet follows by hand.
- A game in progress now survives the app being closed. Shut the app between hands — or have the
  phone die mid-evening — and reopening it puts you back at the same table, same stacks, same cards
  in the middle. A stored game is checked whole before it is trusted, and dropped entirely if
  anything about it no longer adds up: unlike the leaderboard, where one bad row is dropped and a
  season of history kept, a half-restored game is a table paying the wrong person from stacks that
  do not balance. Losing an evening you can deal again is the better of the two.
- Raising in a dealt hand now takes any amount, not just the minimum or everything. Type it, or tap
  Min, Pot or All in to fill it in — and then confirm, because a raise is the one thing on that
  screen that can end somebody's night by mis-tap. "Pot" is the size players actually name at a
  table: call first, then raise by what is in the middle after that. It only appears when it lands
  somewhere between the two ends, since a Pot button that quietly means "all in" is worse than no
  Pot button.
- **Play a hand from the phone (Pro).** For a table that has chips but no cards — on holiday, or
  when the deck is somewhere nobody can remember. The phone deals a real hand of hold'em: everyone
  can see the board, the pot and every stack, and only the player to act can see their own two
  cards, after tapping to reveal them. That last part is why the reveal is a tap rather than
  automatic: one phone goes round the table, and cards that appear by themselves are cards the
  previous player has already seen. Blinds, betting, side pots when somebody is all-in for less,
  and who wins at the showdown are all decided by the same rules the rest of the app is built on.
- Repo docs and store copy brought up to what 1.2.0 actually contains — the `README`, the
  architecture notes, and both stores' long descriptions and Pro feature lists, which all still
  described a timer whose only paid extras were presets and alarm sounds.
- Groundwork for accounts and online play: the backend is now defined as code in a new `apps/infra`
  workspace — accounts, one small database, and a realtime channel for a shared poker table.
  **Nothing in the app talks to it.** Two decisions are worth recording
  because they are hard to change later: hole cards are kept private by _where they are published_
  rather than by the app choosing not to draw them, so a card you should not see never reaches your
  phone at all; and only the server may publish, so every change to a table goes through the poker
  rules once — the same rules the phone runs, which is what stops the two disagreeing. The channel
  names both sides use are defined once and shared, because the app and the server disagreeing
  about them is the kind of mistake that is silent rather than obvious.
- Groundwork for leaderboards that several people share. A group can now live on the server rather
  than only on the host's phone: more than one person can be an admin, anybody at the table can add
  a player or record a game, and only an admin can remove one — because writing down a name should
  be easy and making a season disappear should not. People join by a link that does not expire, so
  it can be pinned in the group chat, and an admin can rotate it if it ever goes somewhere it should
  not. It is deliberately built so the app keeps
  working with no signal at a table: the things that only need your own phone — the timer, dealing,
  writing down who won — carry on offline and catch up later, and only the things that genuinely
  need everybody else wait for a connection. When an account is deleted, the players you
  claimed are let go but the games stay on the board, because a night of poker belongs to the table
  rather than to whoever wrote it down — and if you were the last person who could manage a group,
  somebody else is put in charge of it rather than it being left with nobody.
- That backend now actually runs. A development environment is deployed and has been exercised end
  to end: an account created from a real emailed code, signed in, a hand dealt and acted on, and the
  cards arriving on the right screens — including the part that matters, which is that a player's
  hole cards never travel to anybody else's phone and somebody not at the table cannot watch it at
  all. **Nothing in the app points at it**, deliberately: this release still ships with accounts
  switched off, because a development server is a thing that gets deleted and rebuilt, and nobody's
  account should live there. Two faults were found by deploying that no amount of testing beforehand
  could have: one that would only ever appear on the very first deploy of a fresh environment, and
  one that would have put an approval step in front of every website update.
- The server watches itself, and can say so: traces of every request, the numbers behind them, and
  seven alarms that email when something is actually wrong — one of which has been deliberately set
  off to check the email arrives. This was first built on an outside monitoring service and then
  moved onto Amazon's own, because measuring it showed the outside route was adding nearly two
  seconds to the first request after an idle period — on an app whose whole traffic pattern is one
  evening a week, so almost every request is that first one. Nobody would have seen a bug; they
  would have seen the app feeling slow to wake up.

- Groundwork for the multiplayer game mode: a card model, a **seeded** shuffle and a hand
  evaluator in `@poker/core`. Nothing user-facing yet. Randomness is injected rather than
  generated, so a deal is reproducible from its seed — which is what lets the same hand be replayed
  exactly in a test, and lets a server prove after the fact that a shuffle wasn't rigged. The
  evaluator finds the best five cards out of seven by checking all 21 combinations rather than
  consulting a lookup table: there is no generated data to get wrong, and the correctness argument
  fits in a sentence. Hand strength is packed into a single integer so that comparing two hands and
  asking whether they _tie_ are the same operation — split pots turn on exact equality, and a
  multi-field comparison is one wrong branch away from paying the wrong player. It is checked
  against the published five-card frequencies across all 2,598,960 hands in the deck, and against
  the number of genuinely different hands in each category, so every hand is verified rather than
  the handful someone thought to write down.
  The seeded shuffle is for **tests and replay only, never for dealing a real hand.** It carries
  32 bits of state, which is about four billion possible shuffles — a space one processor core can
  sweep in a quarter of an hour. Someone holding two cards and looking at the flop could narrow
  that to a few candidates and the turn would settle it, handing them the river and everybody
  else's cards. Choosing the seed carefully doesn't help, because the weakness is how few seeds
  there are. A real deal has to come from the platform's cryptographic random source, which the
  game will pass in; `@poker/core` deliberately doesn't ship one, since it has no platform to take
  it from and a guess would put a fake in the one place that can't have one.
- **Multiple leaderboards (Pro).** Keep a separate board for each set of people you play with —
  the regular Thursday game and the friends you only play with on holiday don't have to share one
  list of names and one set of standings any more. The leaderboard screen shows which board you're
  looking at and switches between them in two taps; groups can be renamed, and deleting one asks
  first and says how many games go with it. Players and games belong to the group they were added
  to, so nothing bleeds between them.
- The leaderboard is now stored as **groups** — a board per set of friends rather than one list for
  everybody. A leaderboard that already exists is turned into a group the first time the app opens
  after updating, keeping every player and every game, and it stays the one you are looking at, so
  nothing changes on screen. The migration is written back straight away rather than being redone
  every launch, and the board is also saved in the old format alongside the new one — so if this
  version ever had to be rolled back, the previous one would still find everybody's history rather
  than an empty board it would then overwrite. There is still only one board visible for now: a host who plays with one crowd
  never meets the concept, and the picker for switching between groups comes next.
- Groundwork for **poker groups** in `@poker/core` — a separate board for each set of friends you
  play with, instead of one list for everybody. Nothing user-facing yet. The important decision is
  that a group's roster is _people_, not accounts: someone who turns up to one game night on holiday
  and will never install anything still belongs on the board, so a name is all that is needed and
  signing in is an optional extra on top. Modelling it the other way round would mean nobody can be
  scored until they have downloaded the app, which is backwards for a game played in someone's
  kitchen. Because every recorded game refers to the person rather than to an account, **signing up
  later never rewrites anything**: you claim the name you have been playing under and every night
  you were ever part of is already yours. Two things are refused rather than guessed at — a person
  somebody else has already claimed, and holding two seats in the same group, since one person is
  one seat and holding two would double-count their nights. Claiming can also be undone, so a
  mistake doesn't mean rebuilding the group. An existing single board becomes a group when the time
  comes, keeping every player and every game, and someone who never used the leaderboard gets no
  group at all rather than an empty one to delete. The stored leaderboard already carries the
  account a player has been claimed by, so the first claim to be saved survives the next launch
  instead of quietly vanishing.
- A whole **game** in `@poker/core`, hand after hand until somebody has all the chips. Nothing
  user-facing yet. The button moves round, players who run out are left out of the next deal, and
  the order people went out in is kept as it happens — which is the part that cannot be worked out
  afterwards, since once everyone is on zero the final chip counts say nothing about who went out
  first. Two players busting in the same hand are separated by the stack they started it with, the
  bigger one finishing higher, which is what a table does. The point of all this is the last step:
  a finished game turns straight into a leaderboard entry, with everyone's finishing position and
  winnings already known, instead of the host tapping them in afterwards from memory. It records the
  top three finishers even when the game paid fewer places or no money at all, so a friendly game
  still has a winner and the board's tie-breaks still have something to work from — the same rule
  the record-a-game sheet already follows by hand.
- A whole hand of Texas hold'em in `@poker/core` — the piece that joins the others up. Nothing
  user-facing yet, but this is the first time the cards, the betting and the pots play a hand from
  the shuffle to the chips being pushed. It deals, posts the blinds, runs each street, deals the
  flop, turn and river, and settles: the last player standing takes it without showing, or the
  hands are compared and the pots — including side pots — go to whoever can win them. When everyone
  is all-in the rest of the board runs out with no more betting, the way a table does it. The
  heads-up exception is handled, because it is the one everybody forgets: with two players the
  button posts the small blind and acts first before the flop, then acts last on every street after
  it. There are no burn cards: a dealer burns one so a marked or glimpsed top card can't be read,
  and with a shuffle nobody can see it would remove a card for no gain. Asserted over two thousand
  randomly played hands — every hand finishes, no chip is created or destroyed, no card is ever
  dealt twice, every showdown is judged on a full five-card board, and what is paid out is exactly
  what went in. A player too short to cover the big blind is all-in for less and everybody behind
  still has to call the full amount, which is the rule rather than the easier thing to write.
- The betting round for the multiplayer game mode, in `@poker/core`. Nothing user-facing yet. It
  decides whose turn it is, what they may legally do, and when the round is over — including the
  three rules people actually get wrong at the table: a raise must be at least as big again as the
  last one; a player can always put their last chip in even when that falls short of a legal raise;
  and **going all-in for less than a full raise does not reopen the betting** — everyone still has
  to match it, but players who have already acted may only call or fold rather than raise again.
  A betting round that could never end would be the worst possible failure here, so termination is
  asserted over thousands of randomly played-out rounds, along with chip conservation and the
  guarantee that everyone still in has either matched the bet or is all-in.
- Side pots for the multiplayer game mode, in `@poker/core`. Nothing user-facing yet. When someone
  is all-in for less than the bet, the money splits into a main pot they can win and side pots they
  can't, so the biggest stack can't win chips nobody had to match — and a player who folds leaves
  their chips behind without being able to win them back. A pot that won't divide evenly hands its
  odd chips out one at a time starting to the left of the button, the way a dealer does it, rather
  than to whoever happens to be first in a list: the result is identical however the players are
  ordered, which is asserted by shuffling every input and comparing. What is paid out always adds
  up to exactly what went in.
- **Payouts (Pro).** Set a buy-in and the app works out what each place wins, so the split is agreed
  before the first hand instead of argued about heads-up. Bounties come **out of** the buy-in rather
  than sitting on top of it — a 20 buy-in with a 5 bounty is still 20 out of each pocket, 15 to the
  prize pool and 5 to knockouts — because the alternative means collecting more than the buy-in you
  advertised. Every payout is rounded to a note you can actually hand over (1, 5, 10 or 25) while
  the table still sums to _exactly_ the prize pool: the split uses the largest-remainder method, so
  nothing is quietly lost to rounding and nothing is quietly handed to the winner. If the pool can't
  stretch to the usual number of places at your chosen note size, it pays fewer places rather than
  announcing one that wins nothing. Paid places
  follow the field size by default — roughly the top fifth, the home-game convention rather than a
  casino's tenth — and can be pinned instead. Bounties are flat by default: the app states the
  per-knockout figure and players settle it between themselves at the table. A game the app deals
  can do better than that — see the knockout and progressive-bounty entries above. The maths is in
  `@poker/core`, with the
  sums-to-the-pool invariant asserted across the whole realistic range of buy-ins, field sizes,
  bounties and denominations rather than at a handful of points.
  - **Rebuys and add-ons** are counted too. A rebuy is another buy-in — it grows the prize pool and
    re-arms that player's bounty, exactly as buying in did. An add-on is different: it buys chips,
    not a bounty, so all of it goes to the prize pool and it can carry its own price. How many
    places get paid still follows the number of _players_ rather than the number of entries —
    thirteen players with five rebuys is thirteen people to pay, not eighteen — though the extra
    money can fund a place a thinner pool couldn't have paid at your chosen note size.
- **The timer offers to record a game when one ends (Pro).** Reset the timer after the blinds have
  climbed and the app asks whether to add the result to the leaderboard, opening the record sheet
  straight from the prompt. There is no true "tournament over" signal in a blinds timer — reset
  deliberately clears the round and leaves the blind level alone — so this is a deliberate
  heuristic: resetting _after progressing_ is someone starting fresh, which almost always means the
  last game just finished. Resetting on level one is a mis-tap and is left alone, and the prompt
  stays quiet unless Pro is unlocked and there is someone on the roster to record against.
- **Chop the remaining money (Pro).** When the players still in agree to end it there, the payouts
  screen works out the deal: everyone left keeps the lowest prize still live, and whatever is above
  that is split by chip stack. A purely chip-proportional split is the obvious version and it's
  wrong — a short stack can come out below the place they'd already locked up, which no table would
  accept. The shares always add up to exactly the money still on the table.
- **Share the payouts or the standings to your group chat (Pro).** A button on each screen hands the
  table a plain-text message — buy-in, field, what each place wins and the bounty; or who's winning
  after however many nights. Plain text on purpose, since chat apps render no formatting, and with
  no app link appended: you're telling your table what the payouts are, not advertising.
- **Leaderboard (Pro).** Keep score across game nights: who has won most, who turns up, and what
  everyone has taken home. **Local-first and single-device** — no accounts, no sign-in, and nothing
  leaves the phone; the host's device is the source of truth for their group. Recording a game is
  two taps per player and no typing: tap who bought in, then tap them in the order they finished.
  Winnings are never entered by hand — they come from the payout structure above, recomputed for the
  field that actually turned up rather than the one you planned for. Games played counts everyone
  who bought in, not just who cashed, so a player on a bad run still appears on the board. The board
  ranks by wins and breaks ties predictably (podiums, then money, then fewer games). It shows money
  **won**, deliberately not net profit: a bounty settled by hand changes hands in cash during play
  and can't be reconstructed at the end of the night, so a profit figure would be confidently wrong
  for anyone in a bounty game. Bounties from a game the app dealt _are_ counted, because it watched
  them happen.
- `@poker/core` coverage is now measured across **every** source file and enforced by a threshold in
  CI, so a module with no test at all fails the build instead of being invisible. Coverage read 97%
  before this and was really 86% — v8 only reports files a test imports. It is now 99% statements /
  100% functions, with 38 new tests covering preset, review and sound-pack persistence, the
  corrupt-value and storage-unavailable fallbacks in every loader, the shared store/entitlement ids,
  and blind-maths edges at the top and bottom of the chip ladder.

- **Sign in with Apple or Google.** Two taps instead of typing an address, waiting for a code and
  typing that too — the providers have already checked the address, so there is nothing to confirm.
  Email and password is still there behind _Use email instead_, and signing in either way lands on
  the same account: somebody who created one with a password and later taps Continue with Google
  finds their boards and their season where they left them.

- **You can report a shared board, and leave one.** A board somebody sent you carries names they
  typed, and until now there was nothing to do about an offensive one: the boards list has a flag
  button on any board you joined, which asks what is wrong and sends it to us, and a leave button
  beside it. A report reaches a person by email within minutes rather than sitting in a table
  nobody opens. **Leaving is not the same as deleting, which is why it is a different button** —
  deleting a board only ever removed it from the phone, so the membership stayed on the server and
  the board came back on the next device and on the next reinstall. Leaving ends the membership
  first and removes the local copy only if that worked, so a board can never quietly return, and it
  says so plainly when the server could not be reached. Both buttons appear only on boards somebody
  else shared: reporting your own board is reporting yourself, and leaving one is deleting it.
- **Names are checked before other people have to read them.** A player name or a board name is
  written onto everybody's phone once a board is shared, so both are now refused if they are
  offensive or longer than 40 characters, and the field says which rule was broken instead of only
  greying out the button. The check deliberately does not refuse ordinary words that happen to
  contain something — Scunthorpe, therapist and raccoon all pass, and there are tests to keep it
  that way. It stops the lazy case rather than a determined one, which is why reporting sits beside
  it rather than instead of it.
- **`STORE_LISTING.md` holds copy, and `ROADMAP.md` holds the reasoning about it.** The listing file
  carried a full restatement of the gambling argument that `ROADMAP.md` already made — and the two
  copies had drifted, with the listing calling the Individual-developer-account rule settled fact
  while the roadmap correctly called it unresolved. The duplicate is gone and replaced by a pointer;
  what stays is what gets said to a reviewer. "Honest declaration is the whole strategy" and the
  table of copy that reads badly beside a gambling question moved to `ROADMAP.md`, because they are
  decisions about copy rather than copy.
- **`npm run check:listing`, and CI runs it.** Nothing verified the character counts in
  `STORE_LISTING.md`, and every one of them is pasted into a field with a hard limit — two were
  wrong when somebody finally measured. It also compares the paywall's `PRO_FEATURES` against the
  listing's summary of it, by count: the file already carried a note saying that list had drifted
  twice and to go and read it first, and a note is not a check.

  **It found a third on its first run.** The Play release notes said 283 characters, counted as code
  points; a store counts **UTF-16 code units**, and those four emoji are one code point but two
  units each — so the real number is 286. Harmless at 286 against a 500 limit, and the difference
  between 497 and 503 is a rejection. Every count in the file is now the UTF-16 one, and the file
  says so.

- **`STORE_LISTING.md` is navigable, and holds only what gets pasted somewhere.** It had grown into
  three things at once — copy to paste, reasoning about that copy, and a log of release notes back
  to v1.1.3 — with no way in but scrolling. Now: a contents list, an **at-a-glance table** of every
  one-line field and which console it goes in, then the paste blocks, then the reasoning below where
  it can be read once rather than every release.

  **The v1.1.3 and v1.1.4 release notes are deleted rather than archived**, on the same principle
  `CLAUDE.md` already applies to `ROADMAP.md` at release time: neither file is a record, because
  `CHANGELOG.md` and git history are. What was rescued from them is the durable half — the field
  rules for what each store accepts, including why the iOS notes carry no emoji — rewritten to stand
  on its own rather than pointing at a block that no longer exists.

  **Club now has paste blocks**, which it never did: display names, both descriptions, the group
  name, and the longer Play version that can afford the whole sentence. And every counted block was
  de-indented out of its list item so the counts can be checked mechanically — six blocks, all
  verifying, where two previously _looked_ wrong to a script and were only ever a measurement
  artefact of the indentation.

- **Both age ratings are answered and recorded: 4+ on Apple, PEGI 3 on Google.** The questionnaires
  were the last open item in the gambling section, and the answers given are written down so the
  next release is checked against them rather than re-derived. **Brazil returns 14+**, the only
  region above 3 — ClassInd rates _jogos de azar_ on theme rather than mechanics, so a poker app
  lands there whatever the betting engine does. It blocks nothing. Recorded because both files said
  "3+ on Google" flatly, which reads as a single global number and is not one.
- **The Club plan rows say their billing period once.** "Monthly · €2,99 / month" said it at both
  ends and read like a stutter. The label carries the period — which is what guideline 3.1.2 asks to
  be on screen — so the price only has to be the price.
- **`STORE_LISTING.md` records the Club products that were actually created**, replacing the plan
  for them. It said "not created yet" and carried the pre-decision price range; they exist, at
  €2.99/€19.99. It also had Play wrong in two ways that matter: Play holds **one `club` subscription
  with `monthly` and `yearly` base plans**, not two subscriptions — two would let somebody hold both
  at once, where base plans make Google enforce one and handle the switch — and **Play prices are
  entered ex-tax**, unlike Apple's, so €2.99 typed there shows a Dutch buyer €3.59. The numbers that
  land on the same customer-facing price are recorded (2.47 and 16.52), along with the note that
  base plans start inactive and are invisible to RevenueCat until activated.

  The four RevenueCat identifiers are written out too, because they deliberately differ across
  stores — `club_monthly` against `club:monthly` — and the app matches on `packageType` rather than
  on any of them for exactly that reason.

- **Club can be bought.** The paywall gains a Club section with both plans, each showing its price
  from the store rather than a number written into the app, and its billing period beside it.
  `purchaseClub` mirrors the Pro path, cancelling included — cancelling is not an error.

  **Built to what guideline 3.1.2 actually asks for**, because the app had none of it: a
  subscription has to show its title, the length of its period and its price **in the app**, and
  carry working links to the Terms of Use and the Privacy Policy. The app had no Terms or Privacy
  link anywhere — fine for a one-time purchase, a rejection for a subscription. Both now link out,
  which is what `/terms` was built for.

  **The plans are found by billing period, not by product id.** The stores disagree about what a
  Club product is called — `club_monthly` on Apple, `club:monthly` on Play, because Google models
  one subscription with base plans — so matching a name would work on one platform and silently
  return nothing on the other. `packageType` is RevenueCat's normalisation of exactly that.

  The section is **absent** until the products are live rather than empty, and disappears once
  somebody subscribes: nobody is sold what they already hold. §16b carries the rows, all blocked
  until the subscriptions are approved.

- **Firebase wired for Android push.** `google-services.json` for the `poker-blinds-buzzer` project,
  the `com.google.gms.google-services` plugin applied in both Gradle files, and
  `android.googleServicesFile` in `app.json`. Applied **by hand rather than by `expo prebuild`**,
  which would regenerate the whole native project and take `MainActivity.kt`'s lifecycle guards with
  it — the crash fix recorded in `CLAUDE.md`. Verified by `processReleaseGoogleServices` appearing
  in the task list rather than by assuming the plugin took.

  `google-services.json` is committed on purpose: it ships inside the APK and is extractable from
  it, and the build needs it. The **service account key** is a different thing entirely — a real
  credential that can send push as this app — and `.gitignore` now catches it by the name Firebase
  gives it, plus `serviceAccountKey.json`, so the next one cannot be swept up by a `git add -A`.

- **`RELEASE_TESTING.md` has rows for the shared clock and for notifications.** §18 and §19, 25 rows
  between them, and both say what they need before anybody sets up two phones: the clock wants the
  `/sessions` routes deployed and `FORCE_PRO_IN_DEV` until Club can be bought, and push wants a real
  device with EAS credentials and **two accounts**, because the sender never notifies whoever
  recorded the game. Each carries the thing most likely to be mistaken for a bug — that a press
  reaches the other phone in about four seconds rather than instantly, and that a device which never
  allowed notifications registers for nothing, silently and correctly.
- **Sharing a clock is Club; joining one is free.** The same split as a shared board and for the
  same economics — a session is a row other people poll for as long as the table runs, and a clock
  that asked everybody at the table to subscribe is a feature nobody would use. `clockHostRefusal`
  and `clockJoinRefusal` sit beside the board's rules in `@poker/core`, return a sentence per case
  rather than one title over three different refusals, and are checked in `SharedSessionContext` as
  well as where the buttons are drawn — a screen can hide a control, only the context can stop the
  act.

  **Joining asks for a sign-in and nothing else**, which is the one requirement that is not about
  paying: a session is peer-to-peer, so anybody who can watch a clock can also pause it, and that is
  a write the server will not take from a stranger.

  Enforced on the device rather than the server, like board hosting, because entitlements belong to
  the store account rather than the Cognito one and the backend cannot see them. A known limit, not
  an oversight — the same one that blocks a web view of a board.

- **Push notifications when somebody records a game on a shared board.** Through **Expo's push
  service** rather than APNs and FCM: the app is already an Expo app, so a token is one call away
  and Expo holds the platform credentials — the alternative was an APNs key, an FCM service account,
  two payload shapes and a per-platform failure mode, for the same result. A token is a row per
  device (`ACCOUNT#<id>` / `PUSH#<token>`), so signing in on a phone and a tablet buzzes both, and
  Expo's `DeviceNotRegistered` is used to forget a device that was uninstalled — the only signal
  there is that one was.

  **The notification names the board, not the player.** "Ann won" is the more interesting sentence
  and the wrong one: a board name is chosen by the group, a player name is typed by whoever added
  them, and a push is the one surface that puts text on a locked screen in front of somebody who did
  not open the app. Keeping user-typed names off it means moderation here is the story the board
  already has rather than a new one.

  **It cannot fail a recorded game.** Every failure is swallowed and logged, it only fires when the
  write actually landed — never on the outbox replaying a duplicate — and it never tells the person
  who pressed the button, who is holding the phone. The app registers on sign-in and rides on the
  notification permission the timer already asked for, so it never prompts for its own.

- **The shared clock has a transport, and it is HTTP rather than AppSync.** Three routes
  (`POST /sessions`, `GET|POST /sessions/{code}`), one `SESSION#<code>` row on the table that
  already had the right TTL, and a polling transport in the app. `ROADMAP.md` assumed this needed
  the deleted realtime bus stood back up; the protocol disagreed — `HEARTBEAT_MS` is 5s,
  `STALE_AFTER_MS` is 15s, a message is a whole state snapshot rather than a delta so a missed one
  is repaired by the next, and `SessionTransport.subscribe` returns its own unsubscribe, which is
  `clearInterval`. `sessionTransport` is no longer `null` on any build that has a backend.

  **The routes are authenticated, and the first version had them public.** The argument for open —
  that a session carries a countdown and no cards, so the worst case is a stranger watching one — is
  about _subscribing_. A session is peer-to-peer: any participant may publish, which is why the
  protocol breaks version ties on `sender`, so the join code is a write credential and a guessed one
  would pause a table's clock and jump its blind level. The app already asks for an account to join
  a shared board; asking for one to join a shared clock adds nothing new and keeps a polled route
  off the public surface. A test pins it.

- **The monetization section is revisited, and its pricing rested on a wrong number.** It said Pro
  was "around €5–6" and concluded that one month of Club being a permanent Pro was an unresolved
  leak. **Pro is €2.99.** Setting the Club monthly to €2.99 makes subscribing-and-cancelling cost
  exactly what Pro costs, so the arbitrage disappears by construction — no receipt logic, no
  minimum-months rule. A problem that only existed because of a figure nobody had checked against
  the store.

  The section now also records what the rating work cost **Club** rather than Pro: both features
  `products.ts` names as Club's future are gone — playing a hand together permanently, the shared
  clock temporarily — which left hosting as its only feature. Club launches with three (hosting,
  shared clock, push notifications) or not at all, with the cheap path for each written down, why a
  web view of a board is blocked on cross-platform entitlements rather than on the rating, and the
  sales figure that should temper the whole plan.

- **The shared clock does not need AppSync, and the protocol proves it.** The section said it needs
  "the realtime bus stood back up" — the entire Events API, channel namespace, subscribe authorizer
  and SigV4 publishing that #227 deleted. But `HEARTBEAT_MS` is 5s and `STALE_AFTER_MS` is 15s, a
  message is a whole state snapshot rather than a delta, and `SessionTransport.subscribe` returns
  its own unsubscribe — which is `clearInterval`. **HTTP polling on the existing API satisfies the
  interface**: three routes, one item type on a table that already has the right TTL, and ~40 lines
  in the app. The cost is up to four seconds of latency on a second screen, and the transport is
  swappable if that ever stops being acceptable.
- **`.git-blame-ignore-revs`, so the reformat does not eat `git blame`.** Adopting Prettier rewrote
  77 files, which would otherwise make every line in them blame to the formatting commit instead of
  to whoever wrote it. GitHub reads this file automatically; locally it needs
  `git config blame.ignoreRevsFile .git-blame-ignore-revs` once. Only provably formatting-only
  commits belong in it — for the one listed, every reformatted file was checked to equal
  `prettier(previous version)`.
- **Prettier, and a CI step that enforces it.** The repo had no formatter at all — not a dependency
  in any workspace, no `.prettierrc`, no `.prettierignore`, and nothing in CI — so `npx prettier`
  was silently downloading a version and checking against its defaults. **71 of 315 source files had
  drifted from those defaults**, across all four workspaces. Now pinned exactly (`prettier` `3.9.6`
  in the root devDependencies, alongside `turbo` and `typescript` as cross-cutting tooling), with
  the defaults written out in `.prettierrc.json` so a future version cannot change the style
  underneath us, and `npm run format` / `format:check` at the root. CI runs the check between lint
  and test.

  The whole tree is reformatted in the same commit. That is unavoidable and is the cost of the
  change: whitespace only. Verified after — 893 core tests, 260 infra tests, typecheck and lint all
  pass, and the app still launches and renders on a device, which matters because this rewrote
  source that Metro bundles.

- **`STORE_LISTING.md` carries a submission hand-off: every console step, with the answers.** Both
  age-rating questionnaires written out — including Apple's July 2025 **Capabilities** section,
  which this repo had not accounted for anywhere — plus App Privacy and Data Safety derived from the
  code rather than from a PR description, the Club product setup, and a Guideline 2.3.1 "Notes for
  Review" that names what was **removed** as well as what was added. Recorded rather than worked out
  at submission time, which is what ROADMAP item 10 asks for: the next release gets checked against
  these instead of re-deriving them under pressure.

  Two things it pins down that were previously vague. **"Used for Tracking" is No**, and that answer
  is load-bearing: `BannerAdSlot` sets `requestNonPersonalizedAdsOnly: true`, which is the only
  reason the missing ATT prompt and UMP flow are currently defensible — so nobody should switch
  personalized ads on without doing that work first. And **the review notes need a demo account with
  Pro and Club granted**, because a reviewer who cannot get past the paywall cannot see the dealer or
  the shared board, which is the release.

- **A Terms of Use page, with the zero-tolerance clause Guideline 1.2 wants** — `/terms` on the
  website, linked from `/support` and in the sitemap. It states plainly that objectionable content
  and abusive behaviour on a shared board are not tolerated, lists what that covers, says what
  happens to an account that posts it, and explains that boards are invite-only and that leaving one
  removes its names from your device. It also repeats the no-wagering statement, so a reviewer who
  follows the link from the listing finds it agreeing with the review note and with `/support`.
  Set the **License Agreement** field in App Store Connect to point at it — that is the console step
  this page exists for, and it needs no new binary.
- **Guideline 1.2 is ruled on rather than left as a worry.** Declaring user-generated content brings
  the app under 1.2, which wants four things; three are already there — the name filter, the report
  flow with an alarm behind it, and a published contact with a response commitment. The fourth,
  "block abusive users", is met in substance for a closed invite-only board: nobody reaches you
  unless you redeemed their link, and leaving removes every name on it. **The gap that actually
  matters is a EULA** — there is no terms page and no zero-tolerance statement anywhere, which is
  the item 1.2 rejections cite most often. Closing it needs no binary: the App Store Connect License
  Agreement field plus a short `/terms` page. Recorded in `ROADMAP.md`, with the block argument
  written out in `STORE_LISTING.md` so it goes in the review notes instead of being argued after a
  rejection.

### Changed

- **Pod resource bundles build on Xcode 27.** Several pods still declare a deployment target of
  12.0 or 13.0 in their podspecs, and their resource bundles inherit it — which Xcode 27 refuses,
  failing a local build with five errors naming targets like `AsyncStorage-AsyncStorage_resources`.
  The `post_install` hook now pins those to the same target `platform :ios` declares, alongside the
  code-signing setting it was already applying to them. Only resource bundles are touched, which
  hold assets rather than code, so nothing the app runs is affected — and EAS, whose image runs an
  older Xcode, never saw the problem.

- **The sign-in card leads with the provider that belongs to the device.** Continue with Apple was
  the highlighted option on both platforms, so an Android phone offered Apple as the obvious way in
  and put Google — the account already on the device — underneath it as the secondary choice. Apple
  still leads on iOS, where Sign in with Apple has to be displayed no less prominently than any
  other third-party sign-in; Android now leads with Google. Neither button is brand-coloured: Apple
  and Google both publish strict specs for those, and approximating them with a themed button and a
  glyph is more likely to breach the guidelines than a neutral treatment that does not imply it is
  their artwork.

- **The payout rounding hint no longer promises something it cannot deliver.** "Everything is
  rounded to a multiple of it, and the pool still pays out in full" claims both halves at once, and
  when the pool is not a whole number of denominations they cannot both hold — with buy-in 35,
  bounty 4, 8 players and a denomination of 5, the pool is 248, which is 49 fives with 3 left over
  that no multiple of 5 can express. `distribute()` gives that remainder to the largest weight
  rather than dropping it, deliberately, so first place shows 98 and the hint reads as if the screen
  has miscalculated. It now says where the leftover goes. The arithmetic is unchanged; only the
  sentence explaining it is.

- **The paywall says that Club includes Pro, and that Pro stays.** Club's feature list named three
  things, all of them sharing — so nothing on the sheet said a subscription unlocks Pro as well, and
  nothing said Pro is still there after the subscription stops. Both are true: `clubEver` is read
  from the receipt rather than remembered on the device precisely so it survives a lapse and a
  reinstall. The obvious reading of a subscription is that everything it unlocks stops when it stops,
  which made Club look worse than it is to the one person who had gone looking.

  **Saying it out loud is a pricing decision, not a generous one.** One month of Club is a permanent
  Pro, so advertising that invites subscribing and cancelling — except Pro and the Club monthly are
  deliberately the same €2.99, so that route costs exactly what buying Pro costs and there is no
  arbitrage to invite.

  Worded _"Pro stays unlocked even if you cancel"_ rather than _"Pro for life"_, which reads as a
  lifetime-licence claim and is a different and worse promise to make beside an auto-renewing
  subscription. It sits with the features and **not** in the renewal-terms block, which Guideline
  3.1.2 wants legible and unqualified.

  A code comment in `clubPolicy.ts` claimed the opposite of the line beside it — that Club's Pro
  "goes when the subscription does" — and `RELEASE_TESTING.md` §16 had already borrowed that
  reasoning to justify a copy rule. Both corrected.

- **The release docs were checked against the binary before shipping.** `RELEASE_TESTING.md` stops
  carrying hand-written counts — `npm run testing:status` measures them — gains the shortest pass a
  release should not ship without, and puts §14 and §16 back in order; `ROADMAP.md` loses the
  finished work it had kept and gains what the review found; `CLAUDE.md` no longer tells the cut to
  reset a checklist that step 6 still needs, and says where the release's own docs go. The store
  descriptions stop saying an account "only takes an email", and the notes for review stop
  describing a paywall that no longer exists.

- **Pro and Club are now two purchases on screen, because they are two purchases.** They were sold
  in one amber sheet headed _"Poker Blinds Buzzer Pro"_, reached from buttons that every one of them
  said "Unlock Pro", with the subscription bolted on underneath. Nothing distinguished them — same
  colour, same heading, adjacent buttons — so the only way to discover Club existed was to open a
  sheet about something else and scroll, and somebody meaning to pay once could start a subscription
  without reading a word that told them so.

  The split the app now shows is the one `clubPolicy.ts` has documented all along and no screen ever
  drew: **Pro is paid once and everything it unlocks runs on the phone; Club renews, because hosting
  is the only thing that costs something every month.** Joining stays free, and that sentence is on
  screen where the decision is made.

  - **Two cards in Settings**, badged _One-time_ and _Subscription_, so the shape of the payment is
    legible before anything is tapped.
  - **A colour each** — Pro amber, Club violet — carried through the cards, the buttons and a new
    `CLUB` pill beside the existing `PRO` one. Violet because the other four colours in the theme
    already mean something: blue is an action, green is live, red is destructive, amber is Pro.
  - **The sheet opens on what was asked for.** A locked Pro feature puts Pro first and filled; "See
    Club" puts Club first and filled. The other card stays visible and buyable, outlined rather than
    hidden — hiding it would strand somebody who tapped the wrong way in.
  - **Every hardcoded colour in the paywall is gone**, about twenty of them. That file predated the
    theme and is why the two tiers were the same colour in the first place.

- **The annual Club plan leads, and says what it saves.** The two plans were offered as equals —
  both filled or both outlined, monthly first — which is not what the prices say. €2.99 a month is
  €35.88 a year against a €19.99 annual, and because one month of Club already grants Pro
  permanently, a subscriber who does not stay is worth roughly what Pro is worth. The annual is
  where the difference actually lives, so it now comes first, is the filled button, and carries
  **"Save 44% vs monthly"**; the monthly stays one tap away, outlined, as the trial it is.

  **The percentage is worked out from what the store charges and is never hardcoded.** It is a price
  claim, so it is computed in `@poker/core` from both plans' _numeric_ prices — not by parsing
  "€19,99" back into a number, which is the same class of mistake as matching Club products by name:
  it works in the currency it was written in and produces nonsense everywhere else. It is absent
  entirely whenever there is nothing true to claim, including a storefront where the rounding lands
  badly, a promotional monthly, a missing price, or only one plan coming back from the store.

  This reverses the previous sort order, which put monthly first so that a list would not open with
  the larger number. That reasoning held while the two were presented as equals; the badge is now
  what explains the bigger number.

- **Club could not be bought from anywhere it was needed, and now can.** The share control is hidden
  without the subscription — correctly, since it could only ever refuse — but that left the groups
  sheet saying nothing at all: no button, no explanation, and no way to buy the thing that would
  bring the button back. The clock screen was worse; it stated _"Sharing your clock is part of
  Club"_ with no Club anywhere on the screen. Both now carry an offer that opens the sheet on Club,
  worded from the policy itself so the offer and the refusal cannot drift apart. Neither appears
  while the entitlements are still the default, which is the cold-launch window in which telling
  somebody who has paid to go and pay is exactly the mistake `clubPolicy` exists to prevent.

- **"Share standings" was two features wearing one word, and the free one was winning.** The
  leaderboard's share button hands a _text summary_ to the system share sheet — offline, one-way, and
  free. Putting the board itself live on everyone's phones is Club, and it lived two taps away behind
  the group row with nothing naming it. So somebody looking for the second would tap the first, get a
  text blob in a chat app, and reasonably conclude that was all sharing meant here. Nobody designed
  that; the two features grew into the same word.

  It is now **"Send a text summary"**, with **"Share this board"** beside it in Club's violet. For a
  subscriber that button is an ordinary grey navigation action opening Groups, where the per-board
  share control already lives — deliberately **not** a second implementation of minting an invite,
  because minting is also revoking, and two code paths doing it is how one silently kills the link
  the other just sent somebody.

  Absent, not disabled, wherever it would be a lie: on a board somebody else hosts (inviting to one
  you are only a member of is refused on role), with the kill switch off, in a build with no backend,
  signed out, and during the cold-launch window before the store has answered.

- **A subscriber keeps the Club card instead of watching it vanish.** It used to disappear entirely
  once `hasClub` was true — which also took the renewal terms, the cancellation instructions and the
  Terms and Privacy links away from the only person who has any use for them. The plans are replaced
  by "Club active"; everything guideline 3.1.2 asks to be in the app stays in it.

- **The Club plans are fetched at launch rather than when the paywall opens.** They were fetched by
  the sheet alone, which was fine while the sheet was the only place Club was named. It no longer
  is: Settings, the groups sheet and the clock screen each decide whether to offer Club from whether
  any plans exist, and a list nothing had asked for yet is empty — so all three would have stayed
  silent until somebody opened the sheet they were meant to lead to.

- **The notes for review stopped claiming things the binary does not do.** Four of them, found by
  reading the draft against the code rather than against the previous draft. A demo account "with
  both entitlements granted", which cannot be produced: `revenueCatProvider.ts` configures
  RevenueCat with no app user id and never calls `logIn`, so an entitlement belongs to the App Store
  account on the device rather than to a Cognito login — and a reviewer told they are past the
  paywall, who then meets it, files the rejection the note existed to prevent. An invite "by link",
  when what the app shares is a code. "A board admin can remove a member outright", true of the
  server and with no client at all until this release. And money described as "its own one-time Pro
  purchase", which stops being true the day Club ships. The notes now also say **where each feature
  is**, because guideline 2.1 asks for them to be reachable and a reviewer has no way to guess that
  the shared clock lives in Settings → Tournament.
- **The privacy declarations now account for push tokens, which they did not.** The App
  Privacy/Data Safety table in `STORE_LISTING.md` was derived before push shipped, and declared
  Device ID once: AdMob's advertising id, **not** linked to the user, for advertising. An Expo push
  token is also a Device ID, it is stored against the account (`ACCOUNT#<id>`/`PUSH#<token>`), and
  so it **is** linked — for App Functionality. Both consoles allow one data type with two purposes
  and both linked and unlinked, so this is one entry answered fully rather than a second one; the
  version that shipped in the table would have understated it, which is the kind of wrong answer
  that is found later and expensively.

  **The shared clock adds nothing, and the file now says why** so nobody re-derives it next release.
  A `SESSION#<code>` row holds seconds remaining, round length, paused, blind index, a six-hour TTL
  and a `sender` that is a random id generated per app launch — not a device identifier and not
  persisted. No names, no account id, no cards, no amounts.

- **§14b has been opened on Android, and the two rows that can be verified without credentials are
  ✅.** It had read "Android is untouched", which was true and is the sort of line that stays true
  until somebody looks. Closing the provider sheet leaves the screen usable with no red error, on
  both providers, and the offline row behaves as specified with Chrome in Safari's place.

  **What the run established is bigger than the two ticks.** Both providers reach their real sign-in
  page: Google's names `pokerkit-dev.auth.us-east-1.amazoncognito.com`, and Apple's shows the app's
  own icon and name, which come from the Services ID record — so the Services ID, Team ID, Key ID
  and the `.p8` signing the client secret are all correct, since `redirect_mismatch`, a missing
  identity provider and a bad client id each fail before that page renders. The launch path is
  `BrowserProxyActivity` into a Chrome Custom Tab, and **Chrome's own first-run screen sits in front
  of it on a fresh emulator**, which looks exactly like a broken sign-in and is not one.

  **The prod pool was then checked, and it is configured correctly too.** That is the part dev
  passing says nothing about: prod has its own Apple Services ID and Google client id, each with
  their own redirect URI, and prod is what ships. Pointed at `PROD_BACKEND`, both buttons open
  `pokerkit.auth.us-east-1.amazoncognito.com` — **verified in logcat, not read off the file** —
  with Apple's page carrying the app's icon and name.

  **What no automated run can prove is a completed sign-in**, which needs real provider credentials.
  Those four rows stay ⬜, as does _Declining at the provider_, which needs the provider's own
  decline button rather than the tab close already covered.

- **The store copy describes the shared clock and the notifications, because both are real now.**
  `STORE_LISTING.md` still opened its release-notes section by excluding the shared clock on the
  grounds that it "still has no transport" — true when it was written and false since the day
  1.2.0 gave it three HTTP routes and a polling transport. Both store descriptions, both sets of
  release notes and the Guideline 2.3.1 review note now say what the clock and the push
  notifications actually do; the Android block goes from 286 to 433 of its 500 characters, and the
  review notes from 2,835 to 3,442 of their 4,000, which is stated where the blocks are so the next
  person knows how little room is left.

  **Both long descriptions claimed the same count and neither was right.** They said `2775`; the
  App Store one is 2,848 and Play's is 2,833. The 15 between them is not a typo either — Play's
  block is indented two spaces to sit inside a list, so counting its lines as written overstates
  the text that actually gets pasted, which is now said next to the number rather than left for
  somebody to rediscover. The checker only reads a count that follows its block, and both of these
  are stated before theirs, which is how they stayed wrong. The Android note explaining UTF-16 now
  also says node's `String.length` is the measure and python's `len` is not — the emoji added here
  are one code point and two units each, which is exactly the gap that note is about.

  **The iOS release notes no longer talk about Android.** One bullet read "Android no longer asks
  twice for notification permission, and stale Live Activities are cleared away" — in the App Store
  field, naming the other platform first. The halves are different fixes on different operating
  systems and Live Activities are iOS-only, so only that half survives there.

  **The reason given for leaving Sign in with Apple and Google out of the notes was wrong.** It
  said they "need credentials nobody has created" — `cdk.json` carries a Google client id, an Apple
  Services ID, a Team ID and a Key ID for both stages, the two real secrets are in Secrets Manager,
  and the prod pool is deployed with both providers. They still stay out of the notes, because §14b
  has not been run on a real build and a bullet promising a sign-in that fails is a rejection rather
  than a missing feature — but that is now a testing decision, and the buttons ship either way.

  **The note claiming there is no terms page is gone**, because there is one: `/terms` is live,
  along with `/support` and `/privacy-policy`. What is left of that item is a single App Store
  Connect field to point at it.

- **The infra docs describe the backend that is actually deployed.** `apps/infra/README.md` still
  advertised the deleted table backend as current: a `Publishing` row describing SigV4 hole-card
  channels, "sixteen routes" including a poker table (there are seventeen, and no table), X-Ray on
  "all three functions" (there are four), a TTL "for live hands" (tombstones), 277 tests (260), and
  an alarm table listing four alarms that no longer exist while missing the three that do. The same
  sweep reached the stale prose in `pokerStack.ts`, `observability.ts` and `scripts/smoke.ts` —
  whose header still described seeding a hand and asserting on two AppSync channels, though its
  code has driven boards since the table backend went — plus a dead
  `import {} from "aws-cdk-lib/aws-appsync"` and an orphaned doc comment for alarms that were
  deleted with it. One deliberate exception: the API's deployed `description` string is still wrong
  and is left that way with a comment saying so, because correcting it would put the branch out of
  sync with the live stack for something cosmetic.
- **`apps/infra/SYNC.md`'s key table was missing two of the eight item types.** It is the schema
  reference — `ARCHITECTURE.md` points at it before changing any of this — and it listed neither the
  **report** row (`GROUP#<groupId>` / `REPORT#<accountId>`, new in #222) nor the **invite**
  (`INVITE#<token>` / `META`, which the prose below it describes but the table never showed). Its
  "two partitions answer everything" was wrong for the same reason: the invite needs a third,
  because whoever redeems a token does not know the group id yet. Both rows added, with why the
  report is keyed by its reporter.
- **`CLAUDE.md` pointed at the wrong path for `buildReactNativeFromSource`.** It reads
  `ios.buildReactNativeFromSource`, and the key actually lives under `expo.plugins` →
  `expo-build-properties` → `ios`. Anybody following the note would look under `expo.ios`, find
  nothing, and conclude the guard had been removed — which is the one thing that note exists to stop.
- **`ARCHITECTURE.md` said the app never calls `/members`; it has since 1.2.0.** `leaveBoard` sends
  `DELETE /groups/{groupId}/members/{accountId}` for the caller's own account — leaving is not an
  admin action, so it is the one member route a phone reaches, and it does not go through the
  outbox. Removing somebody else still has no client, and `/claims`, the deletions and the role
  changes are still unreached, so the paragraph's point survives; it was just one route out of date.
- **`README.md` did not say that `npm run eas:submit` goes to a testing track.** It described the
  scripts as uploading to App Store Connect and Play, with nothing about `--profile internal` or the
  `:production` variants — and this is the exact distinction that put 1.1.4 on Play's production
  track with its billing rows never run. The warning `CLAUDE.md` carries now appears where somebody
  reading the deploy instructions will actually meet it.
- **Two character counts in `STORE_LISTING.md` were wrong, and every other one was measured.** The
  promotional text is 151 characters, not 154; the 1.2.0 Play release notes are 283, not 421. Both
  were under their limits, so neither would have bitten — but the whole value of a file that
  pre-counts store fields is that the counts can be trusted. Every remaining block was measured:
  name 27, subtitle 30, keywords 99, all four IAP strings, and the 1.1.3/1.1.4 release notes all
  match what they claim. The Play notes now also record that their four emoji cost three more units
  in UTF-16 than as code points, which is what a console counts.
- **The last two unsourced claims in the gambling section are now sourced or marked.** Apple's
  "for entertainment purposes" line is real and now carries its number — **guideline 1.1.6** — with
  the note that it was written about false information rather than gambling, so it is read as a
  posture rather than a ruling. The claim that "AdSense restricts only real-money gambling" was
  **never checked against Google's publisher policy**; it sits in an option that was rejected on
  other grounds, so it is marked unverified rather than quietly relied on. Also confirmed against
  primary sources while there: `MaxAdContentRating.MA` does name gambling (the library's own type
  docs), and Belgium's loot-box exposure is criminal fines to €800,000 plus imprisonment.
- **The PEGI claim was stated more broadly than PEGI states it.** Both files said PEGI "auto-rates
  _any_ simulated gambling 18". PEGI's own wording is narrower — content that "encourages or teaches
  gambling", meaning "games of chance normally carried out in casinos or gambling halls". A betting
  engine is squarely inside that; a dealer holding no chips is not obviously inside it at all.
  Corrected, and the _Balatro_ precedent added, which the section did not have and which cuts both
  ways: it drew a **PEGI 18 for explaining poker hands**, then had it **reduced to 12 on appeal**.
  The answer given to the questionnaire does not change — there is no betting, so "does it contain
  simulated gambling" is still honestly No — but the **Google 3+ carries a risk the section did not
  acknowledge**, because PEGI had only ever been invoked to close off 13+ for the engine. If Play
  returns higher than 3+, that is the reason and Balatro is the appeal precedent.
- **The rating record says how its evidence was obtained.** Every comparable-app rating in
  `ROADMAP.md` was read back from the App Store rather than from memory — the previous pass asserted
  one was safe precedent without checking, and it is an 18+ app. The table now carries the
  descriptors the store actually returns, a note that the lookup API still serves the pre-2025 `17+`
  label for both 18+ rows, and a bankroll tracker rated 12+ that disagrees with the one rated 18+.
- **`STORE_LISTING.md` no longer states the Individual-developer-account rule as settled fact.** It
  is an unresolved risk, which is what `ROADMAP.md` has always said; the two now agree, and the
  listing records the counter-evidence and that the rule is moot for 1.2.0 either way.
- **The age-rating item covers Apple's 2025 questionnaire, which it predated.** The tiers are now
  4+/9+/13+/16+/18+, and there is a mandatory Capabilities section unrelated to chance-based
  activities. 1.2.0 answers yes to User-Generated Content and Advertising — both disclosure-only —
  and no to Social Media and Unrestricted Web Access, which are the two that would force 13+ and
  16+. So 4+ survives, but declaring UGC brings the app under Guideline 1.2, whose "block abusive
  users" requirement is the one thing served today only by leaving a board. Recorded as a decision
  to make rather than an assumption.
- **The architecture diagram shows the `LinkAccounts` Lambda.** It has been a pre-sign-up trigger
  since #209 and the diagram has been edited four times since without it.
- **§14b says the stale-dev-client crash is not scoped to sign-in.** It read as though an
  un-rebuilt dev client only blocked the Apple/Google rows. `socialSignIn.ts` imports `expo-crypto`
  at module scope and is reached through `cognitoAuthProvider` → `AuthContext` → `_layout`, so such
  a build red-screens with `Cannot find native module 'ExpoCrypto'` before anything renders and
  **no** section of the checklist can be run on it. Found by hitting it.

- **Ads are capped at general-audience content.** The Google Mobile Ads SDK was started with no
  request configuration at all, and its default admits the `MA` tier — which Google's own
  documentation describes as including alcohol, **gambling**, sexual content and weapons. Gambling
  ads served into a poker app is the one combination worth ruling out by hand, so the cap is now
  set explicitly to match the rating the app asks for. The app is _not_ flagged as child-directed,
  because it is not: a 4+ rating is a statement about what is in the app, not about who uses it.
- **Copy across the app, website and store listing now describes what the app does.** Several lines
  promised a game that no longer exists — "blinds, betting, side pots", a night that puts itself on
  the leaderboard, progressive bounties, knockout tracking. Those are gone rather than reworded.
  The board is described as a record of who won rather than a "season", and phrasing that read as
  gambling promotion rather than home poker — "half their bounty in your pocket", "real casino
  sheets", "from cash games to deep stack tournaments" — is softened without losing the meaning.

- **The app deals the cards; it does not run the game.** "Play a hand" used to be a full no-limit
  hold'em engine — stacks, blinds posted into a pot, fold/check/call/raise, side pots, all-in for
  less. It is now a dealer: it shuffles, deals everybody two cards, turns the flop, turn and river
  when the table is ready, keeps each player's cards hidden until they tap, and reads the showdown.
  The chips are on the table in front of everybody, where they always were.

  **Why:** betting chips is _simulated gambling_ under Apple's definition even when the chips are
  worth nothing, which forces an 18+ rating, PEGI 18 across Europe, and — on an Individual developer
  account — may prevent submission at all. Dealing cards is none of those things. Full reasoning and
  the comparable-app evidence are in `ROADMAP.md`.

  What goes with it: the starting stack and blind fields (there is nothing to post), the finishing
  order (busting is a chip event, and the app cannot see one), and saving a dealt game straight to
  the leaderboard. **A night still goes on the board** — through the record-a-game sheet, by hand,
  exactly as a game the app did not deal always did. The control that takes somebody out of a hand
  is now **Muck**, not Fold: folding is a betting action, and there is no betting.

  A hand still survives the app closing, and that matters more than it did: the app is now the only
  thing that knows the cards.

- **The leaderboard keeps score, not money.** It tracked what every player had won across game
  nights — "8 games · 3 wins · won 120 · 5 KOs" — and now tracks games, wins and where people
  finished. The payout calculator is untouched: set a buy-in and it still works out what each place
  wins tonight, and the chop still splits what is left. What is gone is the running total, and with
  it the buy-in and prize money that used to be stored against every game and sent to a shared
  board. Nothing that names an amount of money leaves the phone any more.

  This is a rating decision, and the reasoning is written down in `ROADMAP.md` rather than left to
  be rediscovered. Comparable apps on the App Store put a virtual card dealer and a one-shot payout
  calculator at 4+, and a home-game buy-in/cash-out scorekeeper and a poker bankroll tracker at 18+
  — so the line is not dealing and not calculating, it is accumulating real money across sessions,
  which is what the board was doing.

  **Nobody loses a game night.** Boards, players and every result already recorded still load, and
  finishing positions come back exactly as they were; the amounts attached to them fall away the
  first time the board is written back. Anything sitting unsent in the outbox still sends. Progressive
  bounties go with the money — they needed the app to watch every hand to know whose chips took whom
  out — while flat bounties stay in the calculator, settled between players at the table as they
  always were.

- **Signing in a different way finds the same account.** Somebody who created an account with an
  email and password and later signs in with Apple or Google lands on the account they already
  have, with their boards and their season, rather than on an empty one. This is groundwork for
  social sign-in and does nothing visible on its own.

- **The app now talks to a real server.** Accounts, board sharing and leaderboard sync were built
  and tested throughout this release against a development backend, but every shipped build had
  them switched off at the source — so none of it did anything. This release points at production,
  which is what turns those features from code into something you can use.

- Mobile: brought every Expo package up to the version SDK 56 actually expects — the project had
  drifted 12 packages behind, including `expo` itself, the router, notifications, the splash screen
  and `react-native-screens`. No new features; it's the accumulated bug-fix releases Expo has
  published for this SDK.

- **The testing checklist covers the things this release is judged on.** Three of guideline 1.2's
  four requirements had no rows at all — the name filter, reporting a board, leaving one — while the
  notes for review claim all four. They are now §15b. §20 adds the three questions only a store build
  can answer: that it talks to production rather than the pool that exists to be thrown away (which
  is what proves the local testing toggles did not ship), that updating from the live 1.1.4 keeps
  settings, structures, presets and Pro, and that a report actually raises the alarm email somebody
  has to have confirmed a subscription to receive.

  **The session plan was rewritten around the sections that now exist.** It described "~170 rows" in
  seven sessions and left out §14b, §16b, §18 and §19 — 47 rows, including everything new in this
  release. It now names where each session runs and why that is not "any device": a dev client and a
  store build share a bundle id, and on Android are signed differently, so swapping between them
  means uninstalling and losing the data you were about to test with.

  **Two of its claims were wrong in ways that cost time rather than accuracy.** §19 said push needs a
  real device; Expo supports it on the iOS Simulator and on a Play-services emulator, so the
  two-device session runs on one Mac. §16b said its rows wait for Apple to approve the subscriptions,
  which cannot happen first — a first subscription is approved _with_ a version, and sandbox needs
  only Ready to Submit. And §0 said to run the kill switch against prod, which means a production
  deploy the workflow cannot perform and a reviewer meeting a feature switched off.

- **The release process says what the tools actually do.** Three corrections, each found by doing
  the step rather than reading it:

  **Step 5 said EAS "builds whatever's checked out locally".** It is stronger than that, and worse:
  `eas.json` sets no `cli.requireCommit`, so eas-cli clones the repo and then copies the working
  directory over the clone — **uncommitted and untracked files are uploaded**, with no warning and
  no prompt, while the build still records `HEAD` as its commit. A build from a dirty tree is not
  the commit it claims to be and nothing downstream shows it. `backendConfig = DEV_BACKEND` is not
  `__DEV__`-gated, so the accident this invites is a release build talking to the throwaway pool.
  The step now carries the gate that prevents it.

  **Step 7 said `eas submit --profile production` "also works for Android if you prefer the CLI".**
  Not after step 6 has run: `eas submit` only uploads and has no notion of promoting, so it re-sends
  a versionCode Play already has and is refused. Promotion is Play Console → Internal testing →
  Promote release → Production. The README carried the same claim and now says the same thing.

  **And CI never runs on the release branch at all.** `ci.yml` triggers on `pull_request` and on
  `push` to `main`, so the merged combination that becomes the binary is tested by nobody — four
  PRs that each pass alone can still be broken together. The process now says to run the suite
  locally on the branch before building.

- **The documentation stopped describing a release that no longer exists.** A sweep of everything
  that had gone stale while 1.2.0 was built, and the pattern is the same each time: a file said what
  was true when somebody wrote it, and nothing made it wrong out loud.

  **Both ARCHITECTURE diagrams were missing a third of the backend.** No Sessions λ, no `/sessions`,
  no `/me/push-token`, no `SESSION#<code>` or `PUSH#<token>` item types, and no arrow to Expo's push
  service — for a whole release. CLAUDE.md's rule for keeping them honest is the reason why: it says
  to update them when "the key schema in `groupKeys.ts` changes shape", and 1.2.0's new keys were
  minted in `sessionStore.ts` and `pushStore.ts`, so the rule was satisfied while the picture was
  wrong. The rule now covers any file under `lambda/` that mints a key.

  **ARCHITECTURE also said removing somebody from a board "still has no client".** It has one as of
  this release, and the paragraph had already been corrected once for the same sentence about
  `/members`.

  **`backendConfig.ts` still opened by saying it was `null` today**, and `PROD_BACKEND` still
  described itself as never deployed, in the file whose entire job is making the choice between the
  two visible.

  **ROADMAP carried a shipped release as unstarted work**: push "not started — there is no push
  infrastructure at all", the shared clock as "needs a transport", both Club SKUs as "⬜ create
  them", nine social sign-in steps as ⬜ (step 5 naming `expo-apple-authentication`, which is not
  what shipped — sign-in goes through Cognito's hosted UI), "not before 1.2.0 ships" on two things
  that shipped in it, PR #155 as in-progress a fortnight after it merged, and prettier as something
  "nothing in CI runs".

  **And 🚫 in `RELEASE_TESTING.md` meant four different things** — needs a store build, needs an
  inbox, needs a second Apple ID, needs six hours to pass — while the legend defined only the first.
  Cutting step 6 says to run "whatever rows are marked 🚫" on the store build, which is true of 14
  cells and wrong about the rest. The legend now says which is which.

- **The testing checklist stopped miscounting itself, and now records how to count.** It described
  itself as "236 rows … 472 cells, of which 29 are ✅" and "209 of the 236 rows have no result" —
  both written before §16c and §16d existed. Measured: **268 rows, 536 cells — ⬜ 468 · ✅ 29 · 🚫 21
  · ➖ 14 · 🟡 4**, with **204 rows carrying no result on either platform** and **2 passed on both**.

  **Three of its numbers were wrong in three different ways**, which is why the method is now written
  down beside them rather than just the answer. An early estimate of 35 ✅ matched neither rows nor
  cells; 236/472 simply went stale; and a recount during this change reported 266/27 because the
  regex demanded a status cell contain _only_ an emoji — silently dropping the two rows whose cells
  read `⬜ **never verified**`. The recorded method is to split each row on `|`, take the last two
  fields, and count only where both hold a status emoji and little else.

  Two claims sitting beside those numbers were wrong too. **§1's blocked cells are 7, not 11** (the
  other 🚫 are §9's 2, §13's 2 and §14's 10 — 21 altogether), and §14's ten are waiting on a **real
  inbox rather than a store build**, which is the 🚫-means-four-things problem the legend already
  admits to. And **§14 was listed as never run at all**: §14b's nine provider rows carry ten ✅ from
  the iOS Simulator run on 2026-09-07 that the same file writes up two paragraphs later. §15, §18 and
  §19 remain genuinely untouched — 21, 16 and 10 rows, not one ✅ between them.

- **The iOS subscription review screenshot has been re-shot, and is tracked this time.** Apple asks
  for a screenshot of the purchase UI with each subscription, and the one that existed showed the
  **pre-redesign** sheet — a single amber card headed "Pro" with Club bolted on below the fold. It
  was also sitting untracked in the working tree, which meant `git status --untracked-files=all`
  could not print nothing, and cutting step 5 requires exactly that before `eas build`, because
  eas-cli uploads uncommitted _and untracked_ files while still recording `HEAD` as the commit.

  The replacement lives at `store-assets/ios/paywall-club-review.png`, **tracked**, beside the
  Android feature graphic that was already there. It shows the sheet opened on Club: both plan
  names, both periods, both prices, the renewal sentence naming the App Store, and the Terms and
  Privacy links — everything guideline 3.1.2 wants to see in one frame, with no scrolling. The same
  file serves both `club_monthly` and `club_yearly`, since it is the same purchase UI.

  It also happens to be evidence that the annual's saving is computed rather than written down: the
  capture reads **"Save 50% vs monthly"** on a US storefront — `1 − 17.99 ÷ (2.99 × 12)` — where the
  euro prices give 44%.

- **A sheet's content runs to the bottom of the screen instead of stopping short of it.** Every sheet
  reserved `space.xl + insets.bottom` — about 58pt — as padding on its container, so the scroll
  region ended that far above the screen edge and left a band of empty sheet below the last content.
  On the paywall it read as a card clipped mid-sentence with dead space underneath it.

  **Raising `maxContentHeightRatio` could not fix this, and trying it first was the wrong diagnosis.**
  The band is outside the region that ratio sizes, so a taller sheet just moved the same gap down.
  What fixes it is moving the padding rather than growing the region: a sheet **with a footer** keeps
  it on the container, because the footer has to sit above the home indicator and taking it away is a
  regression this file has already had once on the generator sheet; a sheet **without one** now
  carries the same padding in its `contentContainerStyle`, so the content scrolls the whole way down
  and the last item still ends clear of the indicator.

  **A second, quieter defect came out with it.** The keyboard branch of the height calculation had
  always subtracted `insets.top`, with a comment explaining that otherwise the sheet's own header
  ends up behind the clock and the Dynamic Island. The other branch had no ceiling at all — only a
  share of the whole window — so the same defect was one large ratio away from any caller. Nothing
  had hit it while the only values in use were 0.6 and 0.72. Both branches are now bounded, and the
  paywall asks for 0.95 to mean "as tall as it can safely be" and lets the clamp decide the rest.

  Together these give the paywall over 100pt more: the Pro card went from clipped mid-description to
  showing its description and two of its features. The review screenshot is re-shot against the
  corrected layout, since the one taken moments earlier shows the dead band.

### Removed

- **The server-side poker table is gone**, and with it the AppSync Events realtime bus. It was a
  server-authoritative betting engine — `POST /tables/{tableId}/actions`, two channel namespaces
  and a subscribe authorizer that kept hole cards private — deployed, correct, and **called by
  nothing**: the app half was never built. It went for two reasons at once. It is the other
  consumer of the betting engine being removed from the app, so the engine could not go without
  it; and a wagering authority sitting in a deployed stack undercuts the point of taking wagering
  out of the app. Nobody loses anything, because nobody could reach it.

  Nothing a person can see changes. Accounts, shared boards, the leaderboard, invites and the kill
  switch are untouched — the deploy removes 21 resources and adds none, leaving DynamoDB, Cognito
  and the HTTP API exactly as they were.

  The code is kept at the `archive/betting-engine` tag: a tested no-limit implementation with side
  pots and hand evaluation, the publisher, and the subscribe guard. **The shared clock now needs
  more work than it did** — it was waiting on a `session` namespace for a bus that existed, and now
  the bus has to be stood back up too. Recorded in `ROADMAP.md` so that is not a surprise.

- The Maestro end-to-end suite (26 flows) is gone. It had rotted while nothing referenced it: a
  hardcoded LAN address and stale selectors, no npm script, and no CI job — running it would have
  meant a ~20-minute cold Gradle build per PR, which is why it never got wired up. Verification now splits along a clearer line: logic is unit-tested in `@poker/core`,
  and everything a unit test structurally cannot see (layout, real platform behaviour, purchases) is
  a human pass driven by [RELEASE_TESTING.md](./RELEASE_TESTING.md), which now spells those rows out
  instead of deferring them to a flow.

### Fixed

- **An interrupted sign-up no longer bricks the email address.** The confirmation code arrives by
  email, so finishing sign-up means leaving the app to fetch it — and the code screen's state lived
  only in the component, so anything that tore it down while you were away (the OS reclaiming memory
  on a busy phone, a force-quit, a crash) lost the only route back to the code field. After that the
  address was unusable: signing in answered "confirm your email first — enter the code we sent you"
  and creating an account answered "there's already an account with that address", two instructions
  that contradict each other with no way to act on either. Signing in as an unconfirmed account now
  opens the code screen and sends a fresh code, so the way out is the thing the message was already
  telling you to do.

- **The blind structure editor can always be opened again (iOS).** Leaving it with unapplied changes
  by swiping back left the screen unreachable: Settings' **Blind structure** row simply did nothing,
  with no error, until you visited some other screen and came back. Nobody would think to try that,
  so the editor looked broken.

  **Swiping back now does nothing while changes are unapplied**, and the back button at the top is
  the way out — it still asks whether to apply, discard or keep editing. That also means a draft you
  have not applied can no longer be swiped away by accident. Android is unchanged; its back button
  never had the problem.

- **The blind editor uses the width of an iPad.** It was drawing its levels in a phone-width column
  adrift in the middle of the screen — about a third of a 13-inch display, with the rest empty
  either side — instead of the capped, centred layout every other screen already had. The levels now
  use the space, so the small and big blind fields are readable at arm's length rather than
  squeezed.

  One missing property. The layout capped its width and centred itself, but never claimed the space
  to cap in the first place, so the cap had nothing to act on and the column collapsed to whatever
  its rows happened to need. Every other capped screen in the app already set all three; this one
  set two.

- **The local testing toggle is off the release branch again.** `backendConfig` was committed as
  `DEV_BACKEND` by #283, which would have pointed a shipped build at the throwaway development
  stack — a different Cognito pool, so every account created against it lives somewhere built to be
  deleted. Restored to `PROD_BACKEND`. No build was taken while it was wrong; the clean-tree gate in
  the release process caught it, which is the one thing that reliably does.

- **A shared clock survives the host's app being restarted.** Force-quitting the hosting phone and
  reopening it used to leave that phone no longer in the session it had started. The session itself
  was fine — it is a row on the server with a six-hour life — but `status` and `code` were ordinary
  state, so a cold start simply dropped the phone's memory of belonging to it.

  **It read worse at a table than in a test.** By the time the host's app was back, every other
  phone had gone "out of touch", and the only way out was starting a new session with a new code for
  everybody to re-enter, mid-tournament — with nothing on screen saying any of that had happened.

  The phone now remembers which session it was in and rejoins on launch. Two things it deliberately
  does not do: it **does not** store the clock itself, because a stale time on a tournament clock
  gets read and acted on where a blank one does not, so the round and countdown arrive from the
  server on the next poll; and it **re-checks** the subscription rather than assuming it, so a
  membership that lapsed between launches does not quietly keep hosting.

  The rejoin waits for the sign-in and subscription answers to actually arrive before deciding.
  Acting on the not-yet-known values reads them as a refusal and silently declines to rejoin, which
  is indistinguishable from the bug being fixed — the same trap that once made this file's host
  button turn away every subscriber.

- **There is now a way to join a board that says "Join a board".** The paste field lives in the
  Groups sheet, and for anybody entitled the only routes into that sheet were a row showing their
  **own** board's name and a button saying **Share this board** — the opposite errand. A guest
  without Pro was the single person the app ever offered a labelled "Join a board" control to, which
  is precisely backwards: the people being invited to boards are usually the ones who already have
  one.

  Groups now carries a **Join a board** row of its own, and the sheet leads with whichever half was
  asked for — your boards and the share control when you came to share, the paste field when you
  came to join. Same idea as the paywall opening on Pro or Club depending on which was tapped, and
  for the same reason: one surface, two intents, and the caller knows which.

  Both halves stay reachable either way, and the invite message still directs people to
  Leaderboard → Groups → Join a board, which is now a control with that name on it.

- **Signing in with Apple or Google no longer ends on "Page could not be found" (Android).** The
  provider redirect goes to `pokerkit://auth`, and no `auth` route existed — so Cognito's redirect
  opened the app through the scheme's intent filter and expo-router answered with its
  **Unmatched Route** screen. The sign-in itself always succeeded, which is what made it easy to
  miss: the person was signed in behind the error, and had to back out and reopen the app to find
  that out. On the first control of the release's headline feature.

  **It could only ever have been seen on Android, on a device.** On iOS
  `ASWebAuthenticationSession` intercepts the callback inside the session, so the OS never dispatches
  a deep link and the router never sees the path; the iOS rows were ticked on the Simulator and were
  never going to catch it. It also needs a real provider round-trip, so nothing short of a build on a
  store track with real credentials would have shown it.

  The redirect now lands on a route that sends you straight to the account screen — where every
  provider sign-in starts from — by then signed in.

- **The app no longer puts a notification badge on its own icon (Android).** The timer's foreground
  service created both of its notification channels with `setShowBadge(true)`, so the launcher icon
  carried a dot for as long as the timer ran — and an ongoing status notification is not an unread
  message. Both channels now set it `false`.

  **The channel ids had to change for that to have any effect.** An Android notification channel is
  immutable once created: importance, vibration and `setShowBadge` are read when it is first
  registered and ignored on every later call for the same id, because from then on the user's own
  settings own it. Flipping the flag under the original ids would have changed nothing for anybody
  who had already run the app. `PokerTimerChannel` and `PokerTimerAlertChannel` become
  `…V2`, and the originals are deleted so they do not sit in the system settings list forever with
  nothing posting to them.

  **Push notifications are a separate channel and are not covered by this.** The sender posts no
  `channelId`, so Android falls back to a default channel whose badge setting the app does not
  control — fixing that needs the server to name a channel and the app to create it. Tracked in
  `ROADMAP.md`; the delivery rows have never been run either.

- **A signed-in subscriber can actually start or join a shared clock.** Both actions checked the
  sign-in and Club refusal as it stood when the app launched — signed out, entitlements unknown —
  and never looked again, so every attempt came back "not allowed" however long ago the person had
  signed in and paid — the button was enabled, and tapping it said _"That isn't available on this
  account."_ Found in review before any device had run §18, which is the only reason it never
  reached a store.
- **Purchases stay with the App Store or Play account for 1.2.0**, as they did in 1.1.4. Tying them
  to the app account was built for this release and taken back out before any build carried it:
  the sign-out path re-read the receipt with `restorePurchases`, which under RevenueCat's default
  transfer setting hands the first account's Club to whoever signs in next on that phone, and which
  RevenueCat says must never run without a tap because it can raise an Apple ID prompt. The design
  work is in `ROADMAP.md`.
- **A press on a shared clock reaches the other phones.** Pausing, resuming or skipping a level
  never left the phone it was pressed on: the check that stops a phone re-announcing a clock it has
  just read back from storage was set once and never cleared, so it held for every press after it.
  The other phones moved only on the heartbeat — which repeats a version they already had, and so
  changed nothing. A phone coming back from the background now also adopts the table's clock rather
  than the one it stored.
- **The shared clock stops saying nobody has joined.** The connection skipped every message whose
  version it had already seen, and a heartbeat deliberately repeats one — so a host read "Waiting
  for another phone to join…" for the whole session, a joiner read "Out of touch" fifteen seconds
  after joining with a working connection, and two people pressing at the same moment could never
  be settled. Messages are now told apart by a per-send id instead.
- **Signing in with email no longer leaves the sign-in form on screen.** The signed-in card sat
  above a second Sign in and a Create-an-account button — and App Review signs in exactly that way,
  with the demo accounts from the review notes.
- **Push notifications can reach a phone at all.** The server refused every device that tried to
  register — the route asked for a board id it has no reason to have, so it answered "no group" to
  all of them — and the app never looked at the answer. Phones got a push token, nothing was stored,
  and nobody was ever notified that a game had been recorded. The server now takes the registration,
  and the app logs when one is refused, as the server now does for a notification Expo will not send.
- **A subscriber can still find the renewal terms and the legal links.** Settings collapsed the Club
  card to a line and a badge once the subscription was active, and every other route to that sheet
  is a locked feature — so the moment somebody paid, the renewal terms, where to cancel, and the
  Terms of Use and Privacy Policy links all became unreachable. The active card now carries a
  **Subscription details** button that opens the same sheet, which is also what guideline 3.1.2 asks
  the app to keep on screen.
- **Shared-board messages say what happened, in words.** A write refused because you are no longer
  on a board used to show the server's "no such group"; it now says you are not on the board any
  more. A code that no longer works talks about an invite rather than a "link", since the app
  shares codes. Somebody who can only join boards is no longer told to "add another group", and the
  remove-member button stops reading "who joined Joined" to a screen reader. The timer's reset button,
  an icon with no label, now announces itself as "Reset round".
- **Removing a player or deleting a game on a shared board removes it for everybody.** It never
  did: the app had no call to the server's delete routes, so the player or game disappeared from the
  phone that removed it and stayed on every other phone at the table — and on the server, where the
  next sync kept showing it. An admin's removal is now sent straight away and the phone changes only
  once the server agrees; with no signal it says so and changes nothing, rather than hiding
  something that is still on everyone else's board. Somebody who joined a board no longer sees
  remove, delete or rename at all, since only an admin can do those and a guest's used to change
  their own phone and nobody else's.
- **The paywall stops selling Club where Club cannot be used.** Settings' Club card already hid
  itself with the kill switch off or with no backend; the paywall, which every locked Pro feature
  opens, did not — so switching sharing off left a subscription on sale whose only features had just
  been switched off.
- **The shared clock can be reached.** The screen, the `/sessions` routes and the polling transport
  all shipped in 1.2.0. The row that opens it did not: the route was registered while there was
  still no transport behind it — a join code nobody else can join being worse than none — and when
  the transport landed, the link did not follow. The only way in was typing `pokerkit://session`,
  while both store descriptions, both sets of release notes and the notes for review all describe
  the feature. Settings → Tournament now carries a **Shared clock** row, shown only when there is a
  backend to poll _and_ the server's `sharing` flag is on, which also puts the clock behind the kill
  switch for the first time.
- **The dealer is called "Deal a hand" everywhere.** The Settings row, the screen title and the
  locked card said "Play a hand", while the store copy, the paywall and the notes for review all say
  the app deals. It does exactly that — shuffles, deals, turns the streets, reads the showdown — and
  holds no chips to bet with, so _play_ was both the wrong word and the one most likely to be read
  as something else in the release that has to answer a gambling question.
- **An ordinary failure no longer red-screens a dev build.** Every failed auth call logged at
  `error`, so being offline — or mistyping a password — put a full-screen LogBox over a message the
  screen had already handled in words. In a dev build an offline sign-in looked like a crash, which
  is the wrong signal to send somebody working through the manual pass, and it is the same shape as
  the bug #219 fixed: treating an ordinary condition as an error. `AuthContext` now classifies
  before it logs — a recognised `CognitoFailure` (offline, wrong password, address already taken)
  logs at `warn`, and only an unrecognised one is an `error`, because only that means something here
  is wrong rather than something out there. No user-visible change on a release build, which has no
  LogBox and no logging at all.
- **The account screen printed the same error twice.** `AccountScreen` keeps one `error` state and
  rendered it in four places; the "Sign in" card and the "Email and password" card are on screen
  together once _Use email instead_ is tapped, so a failed email sign-in also printed a red line
  under the Apple and Google buttons — about a provider nobody had touched. It now shows once, in
  the card the action came from. Found running §14 on Android.
- **§15 says it needs two accounts, not just two devices.** The section warned about needing two
  phones and about `club` not being granted until the subscription exists; it did not say that
  sharing is gated on `accountsAreReal && account && mayShare && group.canInvite` and joining on
  being signed in, so **every row is blocked behind §14's sign-up rows** — which are blocked on
  somebody with an inbox. Worth knowing before setting two phones up, because `FORCE_PRO_IN_DEV`
  does not help with that half. Two things were confirmed without an account: signed out, the sheet
  explains itself rather than failing, and the share control is absent rather than broken.
- **§14 of `RELEASE_TESTING.md` carries what could be run and why the rest could not.** Every row
  that turns on receiving a confirmation code is marked blocked — not on a store build, but on
  somebody with an inbox, which is the one step no script can do honestly. They remain the largest
  untested surface in the release, and saying so is more useful than a blank column.
- **§13 of `RELEASE_TESTING.md` has been run on Android and carries its results.** Thirteen rows
  pass, verified in screenshots rather than by assertion; one failed and is the fix above. Three are
  marked with why they are not ✅ rather than left blank — the locked state needs a store build,
  "readable across a table" needs a real table, and the button moving between hands is not drawn on
  screen so there is nothing to check it against. The sitting-out row is **deleted**: `GameContext`
  exposes `toggleSittingOut` and `@poker/core` tests `sitOut`, but no component calls it, so the row
  could never have passed.
- **An uncontested hand is no longer shown at the showdown.** When everybody else mucked, the table
  printed "Everyone else mucked — no hand had to be shown" and displayed the remaining player's
  hole cards immediately above it. `showdownFor` in `@poker/core` was right — it returns `null` when
  fewer than two players are contesting, and that is tested — but `TableView` keyed the reveal on
  reaching the showdown rather than on anybody having to show, so the copy and the cards disagreed.
  This is the one thing the screen exists to prevent: the phone goes round the table at the
  showdown, so a hand exposed there is exposed to everybody, and the winner of an uncontested pot
  gives away how they play for nothing. Tapping a seat still peeks, and now warns while it does —
  previously the "make sure nobody else can see" line was suppressed at the showdown, which was
  exactly where it was most needed. Found by driving §13 on a device; no unit test could see it.
- Docs: swept the remaining files for claims that stopped being true when the table backend and the
  betting engine went. `README.md` was the worst — it described the backend as "for accounts and
  **online play**", "**not deployed**", and "nothing in the app talks to it yet", all three of which
  had been wrong since PR #204 or became wrong today. `apps/infra/README.md` listed an `EventApiDns`
  stack output that no longer exists and a "no custom domain" gap that was closed months ago, and
  `ROADMAP.md`'s future-work list still offered "the app side of the multiplayer table" as the
  obvious next thing to build — which is the one thing that cannot be built without re-opening the
  rating question. Where a document recorded something that actually happened — an alarm that fired,
  a deploy that did not undo a hand-edit — the record is kept and annotated rather than rewritten.

- Docs: recorded the decision to keep the app at 4+/3+ by removing two things before 1.2.0 ships —
  the dealt game's betting engine, and money from the leaderboard — and the evidence behind it.
  `STORE_LISTING.md` asserted the app would rate **18+** for frequent simulated gambling, which was
  correct for the app as built: betting chips is simulated gambling under Apple's definition, and a
  headline feature makes it frequent rather than infrequent. 13+ was never available either — Apple's
  13+ needs infrequent simulated gambling, PEGI has auto-rated any simulated gambling 18 since 2020
  and reaches Play through IARC, and Apple's restriction on gambling apps from Individual developer
  accounts keys on whether the app contains simulated gambling at all rather than how much.
  Comparable apps then showed a second trigger that had been missed: a virtual card dealer and a
  one-shot payout calculator are both 4+, while a home-game buy-in/cash-out scorekeeper and a poker
  bankroll tracker are both 18+ — so the line is not dealing or calculating but **accumulating real
  money across sessions**, which is what the leaderboard's running "won 120" did. `ROADMAP.md` now
  carries the full reasoning and the action items, so neither change is mistaken for an unfinished
  feature and completed by whoever finds it next.
- **The privacy policy now describes the app that actually ships.** It claimed the app "does not
  collect, transmit, or store any personal data on external servers", offered "Device-Only Storage"
  and stated there were "No advertising networks or ad tracking" — three claims the binary
  contradicted. The advertising one had been wrong for several releases, not just this one: AdMob
  has been live with real ad units since well before 1.2.0. The page now sets out what an account
  involves (an email address, held in Cognito, confirmed by a code sent through SES), what a shared
  board stores and who can see it, how long a deletion is remembered, that ads are requested
  non-personalized and what Google receives to serve one, every third party involved and what each
  is for, and how to delete the account and its server-side data from inside the app. What stays on
  the device is still called out as such, because most of the app genuinely never leaves it.
- Docs: `STORE_LISTING.md` described an app with no dealt game, no accounts and no shared boards,
  and both long descriptions promised "no account, no sign-up" — which 1.2.0 makes false in the way
  that reads as a bait-and-switch when the app then asks for an email. Both are rewritten for the
  real feature set, and the file now records what the dealt game does to the age rating: 1.2.0 is
  the release that makes the simulated-gambling answer yes. `casino` and `bet` are out of the iOS
  keyword line, replaced at the same character count by `payout` and `pot`. The Pro feature list
  had drifted again — it said six things and omitted dealing a hand, the headline of the release.
- Docs: `ARCHITECTURE.md` and `ROADMAP.md` said the backend was deployed but that "nothing in the
  app calls any of it" and that `backendConfig` is `null`. Both stopped being true at PR #204, which
  is the change that makes 1.2.0 mean anything. They now say which half of the backend the app
  actually reaches — accounts, the kill switch and the shared leaderboard — and which half is
  deployed with no client at all: the poker table, whose `sessionTransport` is still `null` and
  whose channels nothing under `apps/mobile` imports. The dealt game 1.2.0 ships is local and
  single-device, and the architecture diagram now says so rather than implying online play.
- The Add-a-player field no longer promises that names "stay on this device". They have not since
  boards could be shared, and the field is exactly where somebody decides what to type.
- Accounts: declining at the Apple or Google prompt no longer shows an error. Changing your mind is
  not a failure, and the screen now says nothing at all — as it already did when you closed the
  sheet without signing in.
- Accounts: signing in as a different person on the same phone no longer tries to move the previous
  account's boards over to them — including boards that were already on the phone before this
  release, which were the ones actually affected. It used to produce two red errors that contradicted each other —
  "the board was not created: group exists" beside "a player was not added: no such group" — and the
  board then quietly stopped syncing. Boards now stay with the account that put them on the server,
  and a board made before you ever signed in still belongs to whoever signs in first.
- Accounts: the sign-up screen no longer shows the email and password fields underneath the "check
  your email" step, where a second Create-an-account button invited starting the whole thing again.
- Leaderboard: a board you delete stays deleted. Creating another board, joining one by link, or
  simply letting a pull discover a board you are on wiped the record of what had been deleted — so
  the next time the app came to the foreground, every board you had ever removed came back, and
  wiped the record again on its way in. It could not be got rid of.
- Leaderboard: a bounty game keeps its knockouts. Games the app dealt recorded who knocked whom
  out, and every one of them was dropped the next time the leaderboard was read back off the phone
  — so knockout counts and bounty money read as zero for everybody after a restart, and the next
  save wrote the emptied game back permanently.
- Leaderboard: recording a game that cannot be saved now says so instead of closing. A refused
  result cleared the whole evening's entry and put nothing on the board, with nothing to
  distinguish it from a save that worked.
- Leaderboard: a refusal notice now only appears on the board it is about. On any other board it
  named a player who was not there, under a heading promising it was about the board on screen.
- Leaderboard: joining a board by link works again after that board had a change refused and was
  deleted. The stale refusal blocked the board from ever announcing itself, and everything queued
  behind it came back as "no such group".
- Leaderboard: renaming a board to an empty or duplicate name no longer tells the server to create
  it under the name the app just rejected.
- Payouts: two players with identical chip stacks now come out within one note of each other when a
  chop leaves money that will not divide. The leftover went to whoever was typed in first, and when
  the rounding had already favoured that same player it widened the gap instead of closing it.
- Payouts: clearing every chip stack in the chop sheet now says what is missing, instead of the
  deal silently vanishing.
- Accounts: a half-written sign-in no longer leaves the app permanently unable to talk to the
  server. A stored token blob missing some of its fields was accepted and then failed on every
  launch — either signing you out with no explanation, or never refreshing and quietly stopping the
  leaderboard from syncing at all.
- Tables: only players actually seated at a table can act on it. Any signed-in account holding a
  table id could learn that the table existed, follow its version as the game went, and be told the
  account id of whoever was to act next.
- Tables: an action that lands but cannot be broadcast is no longer reported as having failed. A
  network blip reaching the broadcast service rejected the whole request for a move that had
  already been applied, and the retry was then told it was out of date.
- Mobile: Android no longer asks twice for notification permission. The request passed a
  `rationale` object, and React Native responds to that by showing **its own** explanatory alert
  before the system permission sheet whenever `shouldShowRequestPermissionRationale` returns true —
  which it does on every launch after the first denial. So a fresh install saw one dialog and
  everyone who had ever tapped "Don't allow" saw two, for the rest of the app's life. The rationale
  is dropped: this is a timer whose entire job is to notify you, and the sheet says as much on its
  own. The service method behind the status check is also renamed
  `requestNotificationPermission` → `hasNotificationPermission`, because it only ever read the
  status and never prompted.
- Mobile: iOS no longer collects a stack of stale Live Activities. The app can only hold one, but
  its record of _which_ one lived in memory alone — so force-quitting mid-round left iOS running a
  card the next launch knew nothing about, and the app started a second one beside it rather than
  taking the first one over. Do that across a few game nights and Notification Centre fills up with
  rounds that ended days ago. Every path that touches a Live Activity now reduces however many
  exist to exactly one first: it keeps the app's own card if it is still live, adopts the single
  survivor of a force-quit rather than replacing a perfectly good card, and otherwise ends
  everything and starts fresh. Stopping the timer now clears every card rather than only the
  remembered one. The decision itself moved into `@poker/core` with tests, because it has four
  cases and the previous version got one of them wrong — with no stored id it adopted whichever
  activity the platform happened to list first, and ActivityKit documents no ordering for that
  array, so it could keep a stale card and end the live one.
  - Three further faults in the same area, found reviewing the fix. **iOS reported activities that
    were no longer on screen**: the app read `Activity.activities` unfiltered, which keeps listing
    cards that have ended, been dismissed, or been closed by iOS itself at the eight-hour limit — so
    the app could adopt a dead card, update it to no effect, and leave the user staring at a frozen
    round while believing all was well. **Updating an activity always reported success**, even when
    the id named nothing, so the app's own fallback for that case could never run. And **ending an
    activity raced the timer reset**: resetting both ends the card and redraws it, and the two ran
    concurrently, so the redraw could land after the end had already looked for cards to close and
    found none — leaving a card on screen for a tournament that had finished. Every Live Activity
    operation now runs one at a time, the same way the screen-wake lock already did.
- Mobile: sheets no longer stretch the full width of a tablet. The generator and Pro sheets are
  capped at 640pt and centred, like every other tablet surface in the app — previously `Sheet.tsx`
  had no tablet handling at all, so a form's fields ran the entire width of an iPad. This was
  accepted as a known gap for 1.1.4 partly on the expectation that moving to native form sheets
  would fix it for free; that move is still blocked, so it's fixed here instead.
- Mobile: on iOS, the generator sheet's title and its Done button no longer sit underneath the status
  bar and Dynamic Island when the keypad is up. The sheet sized its scroll region from the full
  window height, so with the keyboard's share subtracted it grew to exactly the window height and
  its top edge landed at y=0 — putting the first row of the sheet behind the clock. It stayed
  scrollable and its footer still cleared the keypad, which is why 1.1.4's keyboard pass didn't
  catch it.
- Mobile: `npm start` / `npm run ios` / `npm run android` work again. Since the SDK 56 alignment,
  npm has installed `expo-router` under `apps/mobile/node_modules` instead of hoisting it, and the
  expo CLI resolves that package from its own nested location — so every one of those commands died
  with `Cannot find module 'expo-router/_ctx-shared'` before Metro served anything. The scripts now
  set `NODE_PATH`, which appends the workspace's own `node_modules` to the CLI's lookup path.
- **The support page's money sentence survives the release.** It said the only money the app
  handles is "its own one-time Pro purchase", which stops being true the moment Club exists; it now
  says "its own in-app purchases". Shipped to the website from `main` ahead of the app (#258).

## [1.1.4] - 2026-08-19 — iOS & Android

**Release notes (App Store / Play Console "What's New" text) are drafted in
[STORE_LISTING.md](./STORE_LISTING.md#release-notes--v114)** — kept there alongside
the rest of the store copy rather than duplicated here. Both platforms shipped
v1.1.3 together, so both sets of notes cover the same changes.

### Added

- Mobile: blind levels now have their own **Blind structure** screen, reached from Settings,
  replacing the fixed-height scrollable list that was nested inside the scrolling Settings page
  (a scroll-inside-a-scroll that made a 30-level schedule awkward to edit). The new screen is a
  single list, so the whole schedule scrolls normally.
- Mobile: a level can now be inserted or duplicated anywhere in the schedule, not just appended to
  the end. New levels inserted between two others are interpolated from their neighbours and
  rounded to chip-friendly numbers.
- Mobile: a structure **generator** — pick a starting small blind, a number of levels and a speed
  (Slow / Standard / Turbo), preview the result, and replace the whole schedule in one go instead
  of hand-editing every row. It follows the way real published structures are built rather than a
  flat percentage: each speed walks a ladder of round numbers (1, 1.5, 2, 3, 4, 6 …) that wraps
  into the next power of ten, so every blind is a value you can make with chips, the steps ease off
  within each decade, and the top end is predictable — the sheet states how many levels it takes to
  reach 10×. Slow keeps every step in the 20–33% band recommended for keeping players from lurching
  between deep- and short-stacked.
- Mobile: the generator takes a **smallest chip** (1 / 5 / 25 / 100), and every blind it produces is
  a multiple of it — no more levels like 6/12 that can't be posted at a table whose smallest chip is
  a 5. Where the next step would round back onto the previous level, the schedule advances by exactly
  one chip instead. It's seeded from the structure you're already editing, so it usually needs no
  thought. With 25-chips at slow speed this reproduces the standard casino sheet almost exactly:
  25/50 → 50/100 → 75/150 → 100/200 → 125/250 → 150/300 → 200/400 → 250/500.
- Mobile: tap a level number in the editor to jump the running tournament straight to that level
  (the web app has had this; mobile only had next/previous).
- Mobile: the editor marks which level the tournament is currently on, and the Settings entry point
  shows an "Unapplied changes" badge when the editor holds edits that haven't been applied yet.
- Web: new `/guide` page — "How to Run a Home Poker Tournament" — covering buy-ins, blind
  structures, payouts, and a blind-structure explainer, with `HowTo`/`FAQPage` structured data.
  Cross-linked from `/timer`.
- Mobile: the screen now stays on while a round is counting down, and is released once the timer is
  paused or stopped. A phone left on the table used to lock itself within a minute, which backgrounds
  the app and stops the round advancing on its own — so most tournaments dropped out of the
  foreground during their _first_ level.
- Mobile: the timer notification (Android) and Live Activity (iOS) both carry a standing line —
  "Open the app at the buzzer to start the next level" — replacing the force-quit notes. Nothing
  of the app's runs while it's backgrounded, so the app is what advances the blinds; saying so
  beats a countdown that looks like the tournament is still progressing when it isn't.
- Mobile: the generator and Pro sheets can now be dismissed by **dragging the handle down** or
  tapping the dimmed area outside them. The handle was previously decorative — it looked draggable
  but did nothing — and tapping outside had no effect either, so on iOS the only way out was a
  button.

### Changed

- Round duration can now be as short as **1 second**, down from a 10-second floor that rewrote
  anything shorter without saying so — typing 5 and coming back to 10 reads as a broken field rather
  than a rule.
- Mobile: the dimmed backdrop behind those sheets now **fades in place** instead of sliding up with
  the sheet, and lightens as you drag one down, so the sheet reads as sitting over the screen rather
  than being part of it.
- Mobile: removed the small ✕ from the corner of both sheets. Each already has a labelled way out —
  "Cancel" on the generator, "Maybe later" on the Pro sheet — so it was a second, unlabelled control
  competing with them.
- Mobile: updated RevenueCat (`react-native-purchases` 10.4.0 → 10.4.4, which moves the native SDK
  from 5.78.0 to 5.81.1 via `PurchasesHybridCommon` 18.22.2). Purchase and restore should be
  smoke-tested on a real device before this release is submitted.
- Mobile: applying edited blind levels now **keeps your place in the tournament** instead of
  silently restarting at Level 1 — the current level is clamped into the new schedule, and you're
  only moved (to the new last level) if the level you were on no longer exists, which the Apply
  button warns about before you confirm. Loading a preset or resetting to defaults still restarts
  at Level 1, since those replace the whole tournament setup rather than editing the one you're
  playing.
- Mobile: round duration is now a minutes + seconds pair rather than a raw seconds field, and
  applies as you edit instead of needing a separate "Save Timer Settings" button. Changing it
  mid-round no longer requires a save step and still leaves a running round's remaining time alone.
- Mobile: Settings redesigned — Pro, Tournament (round length + blind structure), Presets and Sound
  Pack sections built on a shared theme and real icons instead of emoji placeholders, with the Pro
  card collapsing to a single line once unlocked.
- Mobile: numeric fields no longer turn into a literal `0` when you clear them — an empty field
  stays empty while you retype, and reverts to its previous value if you leave it blank.
- Mobile: saving a preset now captures the _active_ blind structure rather than the editor's
  working copy, so a preset can't silently record edits you never applied.
- Mobile: recolored the Android foreground-service notification and iOS Live Activity/Dynamic
  Island to match the app's own timer palette (`#10B981` green / `#F59E0B` amber / `#DC2626` red)
  instead of each platform's own approximate shades. Also added two visual states neither platform
  distinguished before: an expired round (red + alarm icon on iOS) and a low-time warning at 60s
  or less remaining (amber, matching Android's existing threshold).
- Mobile: the Android foreground-service notification uses a custom `RemoteViews` layout rather
  than the stock one, so the round's state color reaches the timer text and the blinds get a line
  of their own. The expanded view mirrors the iOS Lock Screen's layout (header, timer + blinds,
  caption).
- Mobile: the paused state's icon/timer-text color on both the Android notification and iOS Live
  Activity changed from gray to amber, simplifying the palette to green (active) / amber (paused
  or low-time) / red (expired).
- Mobile: the blinds are much larger on the iOS Live Activity and the Android notification, now
  matching the countdown's weight rather than sitting a size below it. They're what you actually
  read off a lock screen — the countdown only tells you when to look again — and there's room for
  it since those surfaces no longer carry buttons. Long late-structure numbers shrink to fit
  instead of wrapping.

### Fixed

- Mobile: on Android, focusing the preset-name field on Settings only scrolled "Save Preset"
  about 40% clear of the keyboard instead of fully clear — `useKeyboardNudge.ts` mixed two
  coordinate frames that don't share an origin on Android (`measureInWindow`, excluding the
  status bar, vs. `Dimensions.get("window").height`, including it), a gap the narrower number-pad
  keyboards elsewhere never made large enough to notice. Fixed by threading a `topInset` prop
  through and subtracting it before the comparison, Android-only.
- Mobile: on Android, the generator sheet's footer ("Cancel"/"Replace structure") was unreachable
  behind the keyboard — `Sheet.tsx`'s `KeyboardAvoidingView` silently produced no
  adjustment at all inside this Modal's own separate Android window (same root cause
  `useKeyboardNudge.ts` already documents for Presets: measuring against
  `Dimensions.get('window').height` doesn't account for a Modal's own window). Fixed by tracking
  the keyboard height directly via `Keyboard.addListener` and applying it as `marginBottom` on the
  sheet, bypassing `KeyboardAvoidingView`'s broken Android measurement entirely.
- Mobile: the blind-structure editor list wasn't tablet-capped/centred on iPad at all — genuinely
  full-bleed, despite `BlindStructureScreen.tsx` having the same `isTablet`-based centering logic
  that works correctly on Settings on the same device. A `FlatList`'s `contentContainerStyle`
  combining `width: "100%"` with `alignSelf: "center"` + `maxWidth` resolved differently on iOS
  than the identical pattern on a plain `ScrollView` — dropping the redundant `width: "100%"`
  (`alignSelf: "center"` + `maxWidth` alone already caps and centers) fixed it, verified via
  screenshot on an iPad Pro 11-inch simulator with no regression on Android tablet.
- Mobile: on iOS, `NavRow`'s badge (e.g. the "Unapplied changes" pill on Settings' Blind structure
  row) was invisible to VoiceOver — `NavRow.tsx`'s `TouchableOpacity` sets an explicit
  `accessibilityLabel` that collapses its whole subtree, including the badge, into one opaque
  string. Added a `badgeLabel` prop that folds the badge's text into that same label
  (`"<title>. <summary>. <badgeLabel>"`), so a VoiceOver user now hears about the unapplied draft
  instead of just the title and summary. Found while building iOS Maestro coverage.
- Mobile: a `NumberField` (round duration's seconds, or any numeric field with a
  stricter clamp layered on top by its parent) could keep showing a stale, out-of-range
  digit string after blurring — e.g. typing `99` into the round-duration seconds field
  and tapping away left the box reading "99" even though the round was already
  correctly capped to 59 seconds underneath. `onBlur` was recomputing its own clamp
  from just `min`, overwriting the display with that instead of trusting the already
  fully-clamped `value` it had been passed. Found while building Maestro coverage for
  `RELEASE_TESTING.md`.
- Mobile: the Timer screen card no longer stretches edge-to-edge on tablets — capped it at the
  same tablet-aware `maxWidth` + centered layout `PokerSettings.tsx` already used, so blind values
  and buttons don't end up spread across the full iPad-width card. Found during a cross-device QA
  pass (see `ROADMAP.md`).
- Mobile: the Timer screen now fits on the smallest phones (iPhone SE-class) without feeling
  cramped or overflowing — the whitespace between sections (progress bar, Current Blinds, Next
  Level, etc.) now shrinks faster than text does as the screen gets tighter, instead of both
  shrinking at the same rate down to the same floor.
- Android: fixed tablets being letterboxed into a narrow portrait strip (black bars either side)
  regardless of the device's actual screen size. `MainActivity` locked the whole app to portrait
  via the manifest, but Android 12L+ letterboxes fixed-orientation activities on large screens
  instead of ignoring the restriction (the opposite of what an earlier fix assumed) — moved the
  portrait lock into code (`MainActivity.kt`, based on `smallestScreenWidthDp`) so it still applies
  to phones with no exceptions, while tablets get `SCREEN_ORIENTATION_UNSPECIFIED` and the OS stops
  letterboxing them. Tablets now use the full landscape screen, correctly triggering the existing
  tablet layouts (Settings' side-by-side cards, Timer's centered column).
- Android: app icon now has proper round/squircle corners matching the rest of the launcher —
  added the missing adaptive-icon config (`app.json` had none), so the OS was rendering the flat
  legacy square icon with no mask applied at all.
- Android: edge-to-edge display now survives a clean `expo prebuild` instead of silently
  reverting to the pre-v1.1.3 `Theme.AppCompat` theme. The `android.edgeToEdgeEnabled` app.json
  key stopped being honored by this Expo SDK (Android 16 makes edge-to-edge mandatory, so Expo's
  base prebuild config always resets `AppTheme` to the default theme now) and needed the
  `react-native-edge-to-edge` config plugin registered in `plugins` to reapply `Theme.EdgeToEdge`
  afterward — removed the stale key and added the plugin.
- Mobile: the Android notification/iOS Live Activity Pause/Resume button no longer gets stuck
  offering "Pause" once a round expires — it now correctly switches to "Resume" (Android also
  restores the "Active"/green title once resumed). Resuming an already-expired round no longer
  instantly re-expires it, and now correctly advances to the next blind level and starts a fresh
  round instead of restarting the same (already-finished) one.
- Mobile: the in-app "Time's Up" alert (and its alarm sound) could silently fail to show when a
  round expired while the app was genuinely in the foreground — it would auto-advance the blind
  level with no alert or sound instead, as if the app had been backgrounded the whole time.
- Android: reopening the app after force-quitting (swiping away from Recents) mid-round no longer
  resets the timer to the default 10-minute duration and blind Level 2 — a stale-closure race
  meant a pending notification action could be reconciled against pre-load default values instead
  of what was actually persisted.
- Android: fixed a "Poker Timer keeps stopping" crash (`NullPointerException` in react-native's
  `ReactActivityDelegate`) that could happen whenever the app was paused, resumed, or reconfigured
  before the JS bridge finished attaching — most likely right after a fresh launch. `MainActivity`
  now guards the affected lifecycle callbacks. See CLAUDE.md for the full root-cause writeup.
- Mobile: the Timer card no longer visibly resizes a few times right after a fresh launch. Its
  auto-fit-to-screen pass converges over several measure-and-rescale rounds, and does so
  non-monotonically (measured on a small Android screen: 1.00 → 0.78 → 0.92 → 0.81), so every one
  of those intermediate sizes was being painted. The card now stays hidden behind the native
  splash screen (a dependency that was installed but never actually invoked before now) until that
  fit has genuinely settled _and_ the persisted timer state has loaded, then the splash lifts and
  the card appears in the same frame — so the first thing you see is the final layout. Capped at
  4s so a slow or stuck load can't hold the splash indefinitely.
- Mobile: the card no longer resizes when the ad banner appears, which on iOS happened around half
  a second after the app was already on screen (and on Android could be nearly three seconds in).
  An adaptive banner has no height until it has loaded, so the slot used to jump from nothing to
  full height under an already-visible layout; it now reserves that space up front, so the banner
  arriving changes nothing.
- Mobile: the auto-fit now converges in a couple of steps instead of visibly hunting for the right
  size — its size estimate systematically overshot, so it used to ping-pong around the answer (11
  steps in one measured case) and could come to rest on a size that still overflowed the screen
  slightly.
- iOS: the Pro sheet no longer offers "Unlock Pro · one-time" with no price in it. The price was
  fetched once at launch and every failure discarded silently, so a fetch that lost a race with
  store setup left the sheet price-less for the whole session — even though the same lookup
  succeeds by the time Unlock is tapped, which is why buying still worked. It's re-attempted each
  time the sheet opens, and with no price the button simply reads "Unlock Pro".
- Android: a sheet's footer buttons (the generator's Cancel and Replace structure) are no longer
  covered by the keypad. The sheet cleared the keyboard but not the navigation bar below it.
- iOS: the structure generator's sheet is usable with the keyboard up. It didn't shrink to the
  space left above the keyboard, so it couldn't scroll and its top went off-screen. Scrolling a
  sheet no longer dismisses the keypad either — the fields above and below the one you're typing in
  are the reason to scroll, so throwing the keyboard away mid-gesture cost two moves instead of one.
- iOS: number fields now carry a **Done** button above the keypad, since iOS's number pad has no
  Return key and nothing else dismissed it short of tapping elsewhere. On a full screen it's a
  floating pill that sits with the keyboard's rounded edge instead of squaring off against it; in a
  sheet, the sheet puts Done in its own header instead, so nothing is left hanging in the gap above
  the keypad. The keypad is dark either way, to match the app.
- Android: focusing a field near the bottom of the screen now scrolls it clear of the keypad, in
  Settings and the blind editor as well as the sheets. Android used to do this itself, and stopped
  when edge-to-edge became mandatory — the keyboard no longer resizes the window, so a field low on
  the page simply sat underneath it with no way to scroll to it.
- Both platforms: scrolling the blind editor no longer throws the keypad away mid-edit — the level
  above or below the one you're changing is usually the reason to scroll.
- Mobile: reopening the app after a round ran out while it was closed now always shows the
  end-of-round alert. If the alarm sound hadn't finished loading at that moment — likely on the
  reopen path specifically — the level used to advance silently with no alert and no sound, which
  looks exactly like the app losing your place. When more than one round's worth of time passed,
  the alert now says so, rather than presenting a long absence as an ordinary round change.

## [1.1.3] - 2026-07-21 — iOS & Android

**Release notes (App Store / Play Console "What's New" text) are drafted in
[STORE_LISTING.md](./STORE_LISTING.md#release-notes--v113)** — kept there
alongside the rest of the store copy rather than duplicated here. iOS's notes
cover only what's new since the live v1.1.2; Android's cover two versions'
worth since it's live at v1.1.1 (presets are new to Android users here, not
just Sound Packs).

### Added

- Sound Pack (Pro) — choose the alarm that plays when a round ends. Three bundled alternatives
  (Classic Beep, Bell Chime, Double Buzz) alongside the original Classic Alarm, picked from a new
  "Sound Pack" card in Settings, with a 3-second preview per option.
- A subtle "Share Poker Blinds Buzzer" row below the timer, so players at the table can share the
  app with one tap.
- Dev-only `FORCE_FREE_IN_DEV` toggle in `PremiumContext.tsx` (mirrors the existing
  `FORCE_PRO_IN_DEV`), for testing the free/ad experience on a device whose Apple/Google account
  already owns `pro_lifetime`. Always `false` in release builds; no user-facing effect.

### Changed

- Android: release builds now enable R8 code shrinking/obfuscation and resource shrinking
  (previously shipped unminified) — smaller, faster app for a smoother experience.

### Fixed

- Sound preview in Settings no longer plays the alarm's full length (up to ~11s) — capped at 3
  seconds and stoppable early.
- Selecting a new sound pack now applies immediately instead of only after restarting the app.
- Android: real edge-to-edge display instead of the transparent-status/nav-bar-color trick —
  content now respects safe-area insets and the system bars use `react-native-edge-to-edge`
  instead of deprecated `Window.setStatusBarColor`/`setNavigationBarColor` APIs.
- Android: two components that read window dimensions once at load time
  (`TimerExpirationAlert`, `PokerSettings`' tablet-layout check) now recompute reactively instead
  of staying stale, so tablets/foldables that get resized by Android 16 (which can still happen
  regardless of the app's portrait setting) don't end up with mis-sized layouts.
- Android: settings screen now pads for the left/right safe-area inset (previously only handled
  by the OS-provided header), fixing content clipping under the navigation bar on large-screen
  devices.
- Android: the timer screen now measures its own content and scales font sizes/spacing to fit one
  screen without scrolling — previously the ad banner could push the "Share" row off-screen with
  no way to reach it. The ad banner also moved to sit between the timer card and the share row
  instead of below both, and the screen now pads for all four safe-area insets instead of only
  the top.
- Android: portrait-only lock kept on `MainActivity` deliberately (product decision) —
  Android 16's large-screen orientation override only affects tablets/foldables anyway, so phones
  still honor it.
- iOS: locked iPhone to portrait only (was allowing all four orientations), matching the
  portrait-only decision already made for Android phones. iPad is unaffected — still supports all
  orientations.

## [1.1.2] - 2026-07-17 — iOS only

_Live on the App Store. Not shipped to Android (this version has Android-only bugs); the Android
fixes land in 1.1.3._

### Added

- Saved tournament presets (Pro) — save the current blind structure and round length, then
  load any of them in one tap.
- In-app review prompt, shown after 5 rounds played.

### Fixed

- The "Save current setup" preset field no longer lets the on-screen keyboard cover the Save
  Preset button or the preset list.

## [1.1.1] - 2026-06-19

_Also the version Android first launched with. Reconstructed from build history — approximate._

### Fixed

- Post-launch stability and App Store compliance fixes following the monetization release.

## [1.1.0] - 2026-06-17 — iOS only

_Before Android's launch. Reconstructed from build history — approximate._

### Added

- Monetization: an AdMob banner and a one-time **Pro / Remove Ads** purchase (RevenueCat), plus
  a Ko-fi tip jar on the web timer.
- iPad support — the app now ships universal (iPhone + iPad).

### Changed

- Upgraded to Expo SDK 56 / React Native 0.85.

## [1.0.0] - 2025-07 — iOS only

_Before Android's launch. Reconstructed from build history — approximate._

### Added

- Initial App Store release: a poker tournament timer with configurable blind levels, a
  per-round countdown, background timing, iOS Live Activities, and an Android foreground service.

[Unreleased]: https://github.com/toondeboer/poker/compare/v1.2.3...HEAD
[1.2.3]: https://github.com/toondeboer/poker/compare/v1.2.2...v1.2.3
[1.2.2]: https://github.com/toondeboer/poker/compare/v1.2.1...v1.2.2
[1.2.1]: https://github.com/toondeboer/poker/compare/v1.2.0...v1.2.1
[1.2.0]: https://github.com/toondeboer/poker/compare/v1.1.4...v1.2.0
[1.1.4]: https://github.com/toondeboer/poker/compare/v1.1.3...v1.1.4
[1.1.3]: https://github.com/toondeboer/poker/compare/v1.1.2...v1.1.3
[1.1.2]: https://github.com/toondeboer/poker/compare/v1.1.1...v1.1.2
[1.1.1]: https://github.com/toondeboer/poker/compare/v1.1.0...v1.1.1
[1.1.0]: https://github.com/toondeboer/poker/compare/v1.0.0...v1.1.0
[1.0.0]: https://github.com/toondeboer/poker/releases/tag/v1.0.0
