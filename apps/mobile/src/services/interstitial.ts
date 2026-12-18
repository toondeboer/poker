// src/services/interstitial.ts
import { Platform } from "react-native";
import { AdEventType, InterstitialAd } from "react-native-google-mobile-ads";
import {
  shouldOfferAdFreeFirst,
  shouldShowAds,
  shouldShowInterstitial,
  wasRoundSkipped,
  type AdPolicyInput,
} from "@poker/core";
import { ForegroundService } from "@/src/modules/LiveActivityModule";
import { INTERSTITIAL_AD_UNIT_ID } from "@/src/services/ads";

/**
 * One preloaded full-screen ad, shown at a round change when
 * `shouldShowInterstitial` in @poker/core allows it.
 *
 * Preloaded so that showing it is instant: an ad that has to load first would
 * arrive seconds into the new round, unconnected to the tap that started it.
 * If none is loaded at a round change, that round simply gets no ad, and the
 * count carries over so the next round change gets one.
 *
 * Non-personalized, like the banner: the privacy policy and both store privacy
 * declarations promise exactly that.
 */

// Module scope is evaluated once per JS launch, so both counts start at zero on
// every launch — which is what keeps the first round change after a launch
// ad-free (see `INTERSTITIAL_EVERY_N_ROUNDS`).
let roundsSinceLastAd = 0;
let offersMadeThisLaunch = 0;
/**
 * The level the round now on the clock started at, or null when the last one
 * has been counted or none has started since launch. See `wasRoundSkipped`.
 * Module scope like the counts, so leaving the timer screen mid-round doesn't
 * lose it.
 */
let lastRoundLevel: number | null = null;
/**
 * The count an ad was shown against, held until the SDK says it opened. A
 * failed presentation does not reject `show()` (it resolves as soon as the
 * request is handed over) but arrives as an ERROR event, so this is how the
 * count gets back to the next round instead of being lost with the ad.
 */
let countBeingShown: number | null = null;
let ad: InterstitialAd | null = null;

/**
 * Tells Android's timer service whether an ad is open. A round that runs out
 * meanwhile would otherwise put its alert as a heads-up over the ad's close
 * button, because an open ad counts as the app being in the background.
 */
function setAdShowing(showing: boolean) {
  if (Platform.OS === "android") ForegroundService?.setAdShowing?.(showing);
}

function getAd() {
  if (ad) return ad;
  ad = InterstitialAd.createForAdRequest(INTERSTITIAL_AD_UNIT_ID, {
    requestNonPersonalizedAdsOnly: true,
  });
  // Have the next one ready for the next round. A failed load is not retried
  // here: the next `preloadInterstitial` call (at the next round change) tries
  // again, which is retry enough for an ad.
  ad.addAdEventListener(AdEventType.CLOSED, () => {
    setAdShowing(false);
    ad?.load();
  });
  ad.addAdEventListener(AdEventType.OPENED, () => {
    setAdShowing(true);
    countBeingShown = null;
  });
  ad.addAdEventListener(AdEventType.ERROR, () => {
    setAdShowing(false);
    // A failed load is retried at the next round change (`onRoundChanged`). A failed
    // presentation also drops the loaded ad, so load the next one now and keep
    // the count: the next round change is still due one.
    if (countBeingShown === null) return;
    roundsSinceLastAd = countBeingShown;
    countBeingShown = null;
    ad?.load();
  });
  return ad;
}

/**
 * Starts loading an ad if none is loaded or loading. Safe to call repeatedly;
 * the SDK ignores `load()` while one is in flight or ready. Only call it once
 * `shouldShowAds` is true — before the consent gate the SDK isn't initialized.
 */
export function preloadInterstitial() {
  getAd().load();
}

/**
 * What a round change led to. `"offer"` means an ad is due and ready, but the
 * "go ad-free" offer comes first: the caller shows it, and calls
 * {@link showOfferedAd} once it has closed.
 */
export type RoundChangeOutcome = "none" | "ad" | "offer";

/**
 * Call once per round change the user confirmed (the end-of-round alert).
 * Counts it, and shows the preloaded ad if the policy allows one now — or asks
 * for the ad-free offer first. Never throws: a missed ad is not worth an error
 * anywhere.
 */
export function onRoundChanged(adPolicy: AdPolicyInput): RoundChangeOutcome {
  // Pro and Club, or no consent answer yet: not only no ad, no ad request
  // either. Before this check the `load()` below ran for Pro users too, and
  // without a consent decision, fetching ads nobody would ever see.
  if (!shouldShowAds(adPolicy)) return "none";
  roundsSinceLastAd += 1;
  return showIfDue(adPolicy);
}

/** Shows the ad if one is due and loaded, or asks for the offer first. */
function showIfDue(adPolicy: AdPolicyInput): RoundChangeOutcome {
  const current = getAd();
  if (!current.loaded) {
    // An earlier load failed, or this one is still in flight: try again so the
    // next round change has one. Checked before the offer too, so that its
    // "Continue to ad" is never a promise with no ad behind it.
    current.load();
    return "none";
  }
  if (!shouldShowInterstitial({ ...adPolicy, roundsSinceLastAd })) {
    return "none";
  }
  if (shouldOfferAdFreeFirst({ offersMadeThisLaunch })) {
    offersMadeThisLaunch += 1;
    return "offer";
  }
  show(current);
  return "ad";
}

/**
 * Call when the host answers the end-of-round alert. `nextRoundLevel` is the
 * level of the round that starts right away, or null if the clock stays paused.
 */
export function onRoundRanOut(nextRoundLevel: number | null) {
  lastRoundLevel = nextRoundLevel;
}

/**
 * Call when the host resets a round that had begun. If they had moved on to a
 * higher level, they skipped the rest of it: that counts as a round change, and
 * may show an ad just like the alert does.
 *
 * An ad already due shows here too, whether or not this round was skipped.
 * Rounds skipped in the other order (Reset, then Next) are only counted at the
 * Start, so without this that order would still avoid every ad.
 */
export function onRoundReset(
  level: number,
  adPolicy: AdPolicyInput,
): RoundChangeOutcome {
  const skipped = wasRoundSkipped({ lastRoundLevel, level });
  // Counted now, so the Start that follows must not count it again.
  if (skipped) lastRoundLevel = null;
  if (!shouldShowAds(adPolicy)) return "none";
  if (skipped) roundsSinceLastAd += 1;
  return showIfDue(adPolicy);
}

/**
 * Call when the host starts a fresh round (a full clock) from the timer screen.
 * Catches a round skipped by resetting first and moving up afterwards. No ad is
 * shown here, over a clock that just started; it only brings the next one
 * closer.
 */
export function onRoundStarted(level: number, adPolicy: AdPolicyInput) {
  const skipped = wasRoundSkipped({ lastRoundLevel, level });
  lastRoundLevel = level;
  if (!skipped || !shouldShowAds(adPolicy)) return;
  roundsSinceLastAd += 1;
}

/**
 * The ad the offer stood in front of, once the offer has fully closed. Checks
 * the policy again with the caller's current answer, because the offer is the
 * Pro paywall: somebody who bought Pro or started the trial there gets no ad.
 */
export function showOfferedAd(adPolicy: AdPolicyInput) {
  if (!shouldShowAds(adPolicy)) return;
  const current = getAd();
  // Expired or dropped while the offer was open: the count stands, so the next
  // round change is due one.
  if (!current.loaded) {
    current.load();
    return;
  }
  show(current);
}

function show(current: InterstitialAd) {
  countBeingShown = roundsSinceLastAd;
  roundsSinceLastAd = 0;
  current.show().catch(() => {
    // Nothing was shown after all; keep the count so the next round is due.
    if (countBeingShown === null) return;
    roundsSinceLastAd = countBeingShown;
    countBeingShown = null;
  });
}
