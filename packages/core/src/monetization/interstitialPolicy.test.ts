import { describe, it, expect } from "vitest";
import {
  AD_FREE_OFFERS_PER_LAUNCH,
  INTERSTITIAL_EVERY_N_ROUNDS,
  shouldOfferAdFreeFirst,
  shouldShowInterstitial,
  type InterstitialPolicyInput,
} from "./interstitialPolicy";

const eligible: InterstitialPolicyInput = {
  isPremium: false,
  consentResolved: true,
  roundsSinceLastAd: INTERSTITIAL_EVERY_N_ROUNDS,
};

describe("shouldShowInterstitial", () => {
  it("shows on every other round change", () => {
    expect(INTERSTITIAL_EVERY_N_ROUNDS).toBe(2);
    expect(shouldShowInterstitial(eligible)).toBe(true);
    expect(shouldShowInterstitial({ ...eligible, roundsSinceLastAd: 1 })).toBe(
      false,
    );
  });

  it("never shows on the first round change after launch", () => {
    // The count starts at zero on launch, so reopening onto a round that ended
    // while the app was closed is round change 1: no ad on the first tap.
    expect(shouldShowInterstitial({ ...eligible, roundsSinceLastAd: 1 })).toBe(
      false,
    );
  });

  it("still shows when an earlier round's ad could not load", () => {
    expect(
      shouldShowInterstitial({
        ...eligible,
        roundsSinceLastAd: INTERSTITIAL_EVERY_N_ROUNDS + 1,
      }),
    ).toBe(true);
  });

  it("never shows to premium users", () => {
    expect(shouldShowInterstitial({ ...eligible, isPremium: true })).toBe(
      false,
    );
  });

  it("waits for the consent gate", () => {
    expect(
      shouldShowInterstitial({ ...eligible, consentResolved: false }),
    ).toBe(false);
  });
});

describe("shouldOfferAdFreeFirst", () => {
  it("offers before the first ad of a launch only", () => {
    expect(AD_FREE_OFFERS_PER_LAUNCH).toBe(1);
    expect(shouldOfferAdFreeFirst({ offersMadeThisLaunch: 0 })).toBe(true);
    expect(shouldOfferAdFreeFirst({ offersMadeThisLaunch: 1 })).toBe(false);
  });
});
