// src/hooks/useRoundChangeInterstitial.ts
import { useEffect, useRef, useState } from "react";
import { Platform } from "react-native";
import { shouldShowAds } from "@poker/core";
import { usePremium } from "@/src/contexts/PremiumContext";
import { useAdsConsent } from "@/src/hooks/useAdsConsent";
import {
  onRoundChanged,
  onRoundRanOut,
  onRoundReset,
  onRoundStarted,
  type RoundChangeOutcome,
  preloadInterstitial,
  showOfferedAd,
} from "@/src/services/interstitial";

/**
 * Android only. An ad there is its own activity, so it opens over the fading
 * alert without trouble; the pause just lets the new round visibly start first.
 */
const ANDROID_AFTER_TAP_MS = 500;

/**
 * Full-screen ads at round changes. Wrap the end-of-round alert's buttons with
 * `withRoundChangeAd`: the button's own action runs first and unchanged (so
 * "next round" starts the clock before any ad), then an ad may follow over it.
 * Whether one does is `shouldShowInterstitial` in @poker/core.
 *
 * **Rounds ended by hand count too.** Resetting after moving up a level
 * (`roundReset`) can show an ad the same way; `freshRoundStarted` only counts.
 * See `wasRoundSkipped` in @poker/core.
 *
 * **On iOS the ad waits for `onAlertClosed`**, which the alert calls from its
 * modal's `onDismiss`. iOS can only present one view controller at a time, and
 * the alert is one until its fade-out finishes. Candidate 1 of 1.2.2 used a
 * fixed 500 ms here instead, and that was not long enough: every ad was refused
 * with "The provided view controller is already presenting another view
 * controller", so iOS showed none at all. A 2-second wait worked, but any fixed
 * wait is a guess about animation speed; the dismiss callback is not.
 *
 * **The first ad of each launch is preceded by the "go ad-free" offer** — the
 * Pro paywall with `adNext`, rendered by the caller from `adFreeOffer`. Its
 * "Continue to ad" closes it, and the ad opens once it has *finished* closing
 * (`onClosed`), for the same iOS reason as above. Buying Pro or starting the
 * trial in it means no ad: `showOfferedAd` checks again.
 *
 * **A round that runs out while the offer is open wins.** The round keeps
 * running under the offer, and on iOS the round-end alert cannot present over
 * an open sheet: on the simulator it simply never appeared, and after the ad
 * the timer sat paused on the level that had already ended. So the offer closes
 * itself, its ad is dropped (the count stays due, so the next round change
 * shows one), and `alertBlocked` holds the alert back until the sheet has
 * fully gone.
 */
export function useRoundChangeInterstitial({
  alertShowing,
}: {
  /** Whether the round-end alert wants to be on screen. */
  alertShowing: boolean;
}) {
  const { isPremium } = usePremium();
  const { consentResolved } = useAdsConsent();
  const adsAllowed = shouldShowAds({ isPremium, consentResolved });
  // Set by a button tap, consumed when the alert has finished closing. Only
  // touched from event handlers, never during render.
  const pendingRoundChange = useRef(false);

  useEffect(() => {
    if (adsAllowed) preloadInterstitial();
  }, [adsAllowed]);

  const [offerVisible, setOfferVisible] = useState(false);
  // From the moment the offer is asked to close until its sheet has gone. The
  // alert waits out both, or iOS would refuse to present it.
  const [offerClosing, setOfferClosing] = useState(false);
  // Whether the offer still has an ad waiting behind it. State rather than a
  // ref because the render below clears it.
  const [adBehindOffer, setAdBehindOffer] = useState(false);

  // A round ran out under the offer: close it, and drop its ad. Adjusted during
  // render rather than in an effect (the repo's rule; see `DurationField`), and
  // self-limiting, since `offerVisible` is false on the re-render.
  if (alertShowing && offerVisible) {
    setOfferVisible(false);
    setOfferClosing(true);
    setAdBehindOffer(false);
  }

  const offerIfAsked = (outcome: RoundChangeOutcome) => {
    if (outcome !== "offer") return;
    setAdBehindOffer(true);
    setOfferVisible(true);
  };

  const roundChanged = () =>
    offerIfAsked(onRoundChanged({ isPremium, consentResolved }));

  /**
   * Call when the host resets a round that had begun. Unlike the alert's
   * buttons there is no modal to wait for, so an ad opens straight away, before
   * the host's next tap can land on it.
   */
  const roundReset = (level: number) =>
    offerIfAsked(onRoundReset(level, { isPremium, consentResolved }));

  /**
   * `nextRoundLevel`: the level of the round this button starts, or null if it
   * leaves the clock paused.
   */
  const withRoundChangeAd =
    (action: () => void | Promise<void>, nextRoundLevel: number | null) =>
    () => {
      void action();
      onRoundRanOut(nextRoundLevel);
      if (Platform.OS === "ios") {
        pendingRoundChange.current = true;
        return;
      }
      setTimeout(roundChanged, ANDROID_AFTER_TAP_MS);
    };

  const onAlertClosed = () => {
    if (!pendingRoundChange.current) return;
    pendingRoundChange.current = false;
    roundChanged();
  };

  /** Call when the host starts a full clock from the timer screen. */
  const freshRoundStarted = (level: number) =>
    onRoundStarted(level, { isPremium, consentResolved });

  const adFreeOffer = {
    visible: offerVisible,
    onClose: () => {
      setOfferVisible(false);
      setOfferClosing(true);
    },
    onClosed: () => {
      setOfferClosing(false);
      if (!adBehindOffer) return;
      setAdBehindOffer(false);
      // A round that ran out during the closing animation itself: the alert
      // is about to present, and the ad would collide with it.
      if (alertShowing) return;
      // This render's answer: a purchase or trial made in the offer has
      // re-rendered the caller by the time the sheet finishes closing.
      showOfferedAd({ isPremium, consentResolved });
    },
  };

  /** Pass to the alert as `visible={showTimerAlert && !alertBlocked}`. */
  const alertBlocked = offerVisible || offerClosing;

  return {
    withRoundChangeAd,
    roundReset,
    freshRoundStarted,
    onAlertClosed,
    adFreeOffer,
    alertBlocked,
  };
}
