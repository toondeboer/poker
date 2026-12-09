// src/hooks/useRoundChangeInterstitial.ts
import { useEffect, useRef } from "react";
import { Platform } from "react-native";
import { shouldShowAds } from "@poker/core";
import { usePremium } from "@/src/contexts/PremiumContext";
import { useAdsConsent } from "@/src/hooks/useAdsConsent";
import {
  onRoundChanged,
  preloadInterstitial,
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
 * **On iOS the ad waits for `onAlertClosed`**, which the alert calls from its
 * modal's `onDismiss`. iOS can only present one view controller at a time, and
 * the alert is one until its fade-out finishes. Candidate 1 of 1.2.2 used a
 * fixed 500 ms here instead, and that was not long enough: every ad was refused
 * with "The provided view controller is already presenting another view
 * controller", so iOS showed none at all. A 2-second wait worked, but any fixed
 * wait is a guess about animation speed; the dismiss callback is not.
 */
export function useRoundChangeInterstitial() {
  const { isPremium } = usePremium();
  const { consentResolved } = useAdsConsent();
  const adsAllowed = shouldShowAds({ isPremium, consentResolved });
  // Set by a button tap, consumed when the alert has finished closing. Only
  // touched from event handlers, never during render.
  const pendingRoundChange = useRef(false);

  useEffect(() => {
    if (adsAllowed) preloadInterstitial();
  }, [adsAllowed]);

  const withRoundChangeAd = (action: () => void | Promise<void>) => () => {
    void action();
    if (Platform.OS === "ios") {
      pendingRoundChange.current = true;
      return;
    }
    setTimeout(
      () => onRoundChanged({ isPremium, consentResolved }),
      ANDROID_AFTER_TAP_MS,
    );
  };

  const onAlertClosed = () => {
    if (!pendingRoundChange.current) return;
    pendingRoundChange.current = false;
    onRoundChanged({ isPremium, consentResolved });
  };

  return { withRoundChangeAd, onAlertClosed };
}
