import { describe, it, expect } from "vitest";
import {
  AD_FREE_OFFERS_PER_LAUNCH,
  INTERSTITIAL_EVERY_N_ROUNDS,
  shouldOfferAdFreeFirst,
  shouldShowInterstitial,
  wasRoundSkipped,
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

describe("wasRoundSkipped", () => {
  it("is a skip when a fresh round starts at a higher level", () => {
    expect(wasRoundSkipped({ lastRoundLevel: 2, startingLevel: 3 })).toBe(true);
    expect(wasRoundSkipped({ lastRoundLevel: 2, startingLevel: 5 })).toBe(true);
  });

  it("is not a skip to re-clock the same level", () => {
    expect(wasRoundSkipped({ lastRoundLevel: 2, startingLevel: 2 })).toBe(
      false,
    );
  });

  it("is not a skip to go back down, as a new game does", () => {
    expect(wasRoundSkipped({ lastRoundLevel: 8, startingLevel: 0 })).toBe(
      false,
    );
  });

  it("is not a skip after a round that ran out, or the first since launch", () => {
    expect(wasRoundSkipped({ lastRoundLevel: null, startingLevel: 4 })).toBe(
      false,
    );
  });
});

describe("shouldOfferAdFreeFirst", () => {
  it("offers before the first ad of a launch only", () => {
    expect(AD_FREE_OFFERS_PER_LAUNCH).toBe(1);
    expect(shouldOfferAdFreeFirst({ offersMadeThisLaunch: 0 })).toBe(true);
    expect(shouldOfferAdFreeFirst({ offersMadeThisLaunch: 1 })).toBe(false);
  });
});
