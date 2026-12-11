import { shouldShowAds, type AdPolicyInput } from "./adPolicy";

/**
 * When a full-screen (interstitial) ad may appear.
 *
 * **Only at a round change** — the moment the user answers the end-of-round
 * alert. That is a "logical break in between levels", which is the placement
 * AdMob's interstitial policy describes, and it is triggered by the user's own
 * tap rather than appearing unexpectedly. The next round starts as usual and
 * the ad is shown over it; the clock keeps correct time underneath, because it
 * runs from an end time rather than counting ticks.
 *
 * **Every other round change, counted from launch — decided 2026-12-11.** It
 * was every round change, after a 3-minute launch grace, and that was
 * borderline under AdMob's "no more than one interstitial after every two user
 * actions": one tap per round is one action per ad. Counted in round changes
 * rather than minutes, so the rhythm is the same for 5-minute turbo levels and
 * 30-minute deep ones. AdMob's per-unit frequency cap can tighten it further
 * from the console without a release.
 *
 * **The count starting at launch is what replaced the grace period.** The
 * grace existed so that reopening the app onto a round that ended while it was
 * closed would not put an ad on almost the first thing the user touches, which
 * is close to the "app load" placement AdMob forbids. The first round change
 * after launch can never reach the threshold, so it can never show one, and
 * there is no clock to wait out when testing.
 */
export const INTERSTITIAL_EVERY_N_ROUNDS = 2;

/**
 * How many times per launch the "go ad-free" offer (the Pro paywall) comes
 * before the ad. Once: it is a nudge at a poker table, where every extra tap is
 * one the host makes mid-game, so only the first ad of each launch is preceded
 * by it. The later ones follow the round change directly.
 */
export const AD_FREE_OFFERS_PER_LAUNCH = 1;

export type InterstitialPolicyInput = AdPolicyInput & {
  /**
   * Round changes since the last interstitial (or since launch, if none has
   * shown), counting the one happening now.
   */
  roundsSinceLastAd: number;
};

export function shouldShowInterstitial({
  roundsSinceLastAd,
  ...adPolicy
}: InterstitialPolicyInput): boolean {
  if (!shouldShowAds(adPolicy)) return false;
  return roundsSinceLastAd >= INTERSTITIAL_EVERY_N_ROUNDS;
}

/**
 * Whether an ad that is about to show should be preceded by the offer to go
 * ad-free. Only ask this once `shouldShowInterstitial` has said yes and an ad
 * is actually ready: the offer's "Continue to ad" must not be a promise the app
 * then fails to keep.
 */
export function shouldOfferAdFreeFirst({
  offersMadeThisLaunch,
}: {
  offersMadeThisLaunch: number;
}): boolean {
  return offersMadeThisLaunch < AD_FREE_OFFERS_PER_LAUNCH;
}
