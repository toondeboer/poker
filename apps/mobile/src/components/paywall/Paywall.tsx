// src/components/paywall/Paywall.tsx
import { useState } from "react";
import {
  ActivityIndicator,
  Linking,
  Platform,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { annualSavingPercent, PRO_TRIAL_DAYS, SITE_URL } from "@poker/core";
import { colors, radius, space, text } from "@/src/theme";
import { usePremium } from "@/src/contexts/PremiumContext";
import { useFeatures } from "@/src/contexts/FeaturesContext";
import { accountsAreReal } from "@/src/contexts/AuthContext";
import { Sheet } from "@/src/components/ui/Sheet";

/**
 * Which of the two purchases the sheet was opened for.
 *
 * **Emphasis, never exclusion.** The other one is still on screen and still
 * buyable — hiding it would mean somebody who tapped the wrong entry point has
 * to back out and find the right one, and there is no right one to find when
 * the two were never distinguished in the first place. Focus decides which card
 * comes first and which call to action is filled rather than outlined.
 *
 * **The one narrowing: opened for Pro by somebody who has bought nothing, Club
 * starts as a single row** that expands to the full card. It is still on screen
 * and one tap from buyable, so the rule above holds. See `clubCollapsed`.
 */
export type PaywallFocus = "pro" | "club";

/**
 * What Pro actually buys, in the order somebody decides by.
 *
 * **This list has to be checked against the app every release.** It was found
 * selling the previous version's feature set during 1.2.0 — the screen where
 * people decide to pay was describing an app with fewer things in it than the
 * one they had just been using. Dealing a hand is the headline of this release
 * and was missing from here entirely.
 *
 * **Nothing shared belongs in here.** Everything on this list runs on the phone
 * that bought it, which is the whole reason Pro can be a single payment.
 */
const PRO_FEATURES = [
  "Remove all ads — a clean, full-screen timer",
  "Deal the cards when you have chips but nothing to deal",
  "Work out buy-ins, payouts and bounties",
  "Keep a leaderboard for every group you play with",
  "Save & load tournament presets",
  "Choose your alarm sound",
  "Support an indie developer",
];

/**
 * What Club adds, which is the part with a cost that keeps arriving.
 *
 * The last three are each a row on a server other people poll for as long as
 * the table runs — see `clubPolicy.ts`, which is where the line between the two
 * lives.
 *
 * **The first line is there because the sheet never said it.** Club grants Pro
 * (`isPremium` is true for `club`), and it *keeps* granting it after the
 * subscription lapses (`clubEver`) — but a reader of this list had no way to
 * know either. Both omissions made Club look worse than it is: the obvious
 * reading of a subscription is that everything it unlocks stops when it stops,
 * which is the opposite of what happens.
 *
 * **Saying so costs nothing, and that is a pricing decision rather than a kind
 * one.** One month of Club is a permanent Pro, so advertising it invites
 * subscribe-and-cancel — except Pro and the Club monthly are deliberately the
 * same price, so that route costs exactly what buying Pro costs and there is no
 * arbitrage to invite. `ROADMAP.md` carries that reasoning next to the prices.
 *
 * **Worded "stays unlocked even if you cancel", never "Pro for life"** — the
 * second reads as a lifetime-licence claim, which is a different promise and a
 * worse one to make beside an auto-renewing subscription.
 *
 * **"Once you've paid", since the free trial.** A trial that is cancelled
 * before its first charge leaves nothing behind (`clubPeriodKeepsPro`), so the
 * unqualified version of this line would promise permanent Pro for starting a
 * trial. The qualifier is true with or without a trial on offer, so it is not
 * conditional.
 *
 * **Deliberately not in the renewal-terms block.** Guideline 3.1.2 wants the
 * title, period, price and cancellation terms legible and unqualified; this
 * belongs with the features, not among them.
 */
const CLUB_FEATURES = [
  "Everything in Pro — and once you've paid for Club, Pro stays unlocked even if you cancel",
  "Share a leaderboard with the people you play with",
  "Put one clock on every phone at the table",
  "Invite by code — and remove anybody you invited",
];

/**
 * The upgrade sheet: **two purchases, two cards, one sheet.**
 *
 * It used to be one card titled "Poker Blinds Buzzer Pro" with the subscription
 * bolted underneath it, reached from buttons that all said "Unlock Pro". So the
 * only way to find out Club existed was to open a sheet about something else and
 * scroll, and the two were told apart by nothing at all — same colour, same
 * heading, adjacent buttons. Somebody meaning to pay once could start a
 * subscription without ever reading a word that distinguished them.
 *
 * The split it now draws is the one `clubPolicy.ts` already documents and the
 * app never showed: Pro is paid once and everything it unlocks runs here; Club
 * renews, because hosting is the only thing that costs something every month.
 * Joining what somebody else hosts stays free, and that sentence earns its place
 * on screen — it is the difference between an invite people accept and an invite
 * that asks five friends to subscribe to a poker timer.
 *
 * Uses the shared {@link Sheet} so there is one sheet implementation rather than
 * two that drift. Gesture dismissal is deliberately off: the paywall keeps its
 * explicit "Maybe later", since how easily it can be dismissed is a product
 * decision, not a styling one.
 */
export function Paywall({
  visible,
  onClose,
  focus = "pro",
  adNext = false,
  onClosed,
}: {
  visible: boolean;
  onClose: () => void;
  focus?: PaywallFocus;
  /**
   * **Opened in front of a full-screen ad, as the "go ad-free" offer.** The
   * heading says an ad plays next and what removes it, and the way out says
   * where it leads: "Continue to ad". Everything else is the ordinary Pro
   * paywall — the same price, the same trial and its disclosures — so the offer
   * can never say something the paywall does not. See
   * `useRoundChangeInterstitial`.
   */
  adNext?: boolean;
  /** Passed to {@link Sheet}: the sheet has finished closing. */
  onClosed?: () => void;
}) {
  const {
    isPremium,
    hasClub,
    ownsProOutright,
    purchasing,
    proPriceString,
    refreshProPrice,
    purchasePro,
    clubPlans,
    refreshClubPlans,
    purchaseClub,
    restore,
    proTrial,
    proTrialAvailable,
    startProTrial,
  } = usePremium();
  const features = useFeatures();
  const [error, setError] = useState<string | null>(null);

  // Re-attempt the price every time the sheet opens. The launch-time fetch can
  // lose a race with SDK configuration or a cold network, and it used to be the
  // only one — so the sheet stayed price-less for the whole session even though
  // the offering resolves fine by the time anyone taps Unlock. Tracked on the
  // closed→open edge during render (same pattern as GenerateStructureSheet's
  // seeding) so the request is already in flight as the sheet animates in.
  const [wasVisible, setWasVisible] = useState(visible);
  const [clubExpanded, setClubExpanded] = useState(false);
  if (wasVisible !== visible) {
    setWasVisible(visible);
    if (visible) {
      // Every open starts from the entry point's own answer, not from whatever
      // the last visit left expanded.
      setClubExpanded(false);
      refreshProPrice();
      // Same edge, same reason: the plans are wanted before the sheet has
      // finished animating in, not after somebody has looked at an empty space.
      refreshClubPlans();
    }
  }

  // With no price, the button says what it does and the card already says
  // "One-time" — the old fallback rendered "Unlock Pro · one-time", which reads
  // as though "one-time" were the price.
  const buyLabel = proPriceString
    ? `Unlock Pro · ${proPriceString}`
    : "Unlock Pro";

  /**
   * **A trial is not ownership, and the sheet must not say it is.**
   *
   * `isPremium` is true during a trial, and everything here that used to key on
   * it ("Pro unlocked — thank you!", hiding the buy button, "Done") would be
   * wrong for somebody who has bought nothing. Whether Pro is *held* is this.
   */
  const onTrial = proTrial.status === "active";
  const holdsPro = isPremium && !onTrial;
  const canStartTrial =
    !isPremium && proTrial.status === "unused" && proTrialAvailable;

  const run = async (action: () => Promise<void>) => {
    setError(null);
    try {
      await action();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong.");
    }
  };

  /**
   * **Whether Club is mentioned at all.**
   *
   * Absent entirely when there are no plans and none are held, which is the
   * state until the subscriptions are live in both stores. Advertising something
   * nobody can buy is worse than saying nothing — and a subscriber is shown the
   * card even with the fetch empty, because they still need the renewal terms
   * and the links to them.
   *
   * **And absent wherever Club cannot be used**, on the same terms as
   * `ClubCard`: a build with no backend, or the kill switch turned off. Every
   * locked Pro feature opens this sheet, so without that gate it would go on
   * selling a subscription whose only features had just been switched off.
   */
  const showClub =
    hasClub || (accountsAreReal && features.sharing && clubPlans.length > 0);
  const clubFocused = focus === "club" && showClub;

  /**
   * **Whether Club is one row instead of a card.**
   *
   * Somebody who taps "Remove Ads" wants one thing, and 1.2.0 answered with a
   * sheet whose first sentence was about a subscription and whose second card
   * was two subscription buttons. The one-time purchase is the simple offer, so
   * for that person it gets the sheet to itself and Club waits behind "See
   * Club".
   *
   * Only for somebody who has bought nothing. A Pro owner opening this has
   * exactly one thing left to buy, and a subscriber needs the renewal terms and
   * the legal links in front of them, so both get the full card.
   *
   * **Nothing about Club's own presentation changes.** There is no price and no
   * purchase button in the row, so Guideline 3.1.2's terms are not owed there;
   * expanding it shows the same card, with all of them, that a Club entry point
   * opens on.
   */
  const clubCollapsed = showClub && !clubFocused && !holdsPro && !clubExpanded;

  /**
   * What the annual saves against twelve monthlies, or `null`.
   *
   * Needs both plans to say anything, which is the ordinary case — and says
   * nothing rather than guessing when only one came back from the store.
   */
  /**
   * The free trial on offer to this user, in words, or `null`.
   *
   * Read off whichever plan carries one. The stores are configured with the
   * same length on both, and the terms sentence below can only name one.
   */
  const clubFreeTrial =
    clubPlans.find((plan) => plan.freeTrial !== null)?.freeTrial ?? null;

  const annualSaving = (() => {
    const monthly = clubPlans.find((plan) => plan.period === "monthly");
    const annual = clubPlans.find((plan) => plan.period === "annual");
    return monthly && annual
      ? annualSavingPercent(monthly.price, annual.price)
      : null;
  })();

  const proCard = (
    <View key="pro" style={[styles.card, styles.proCard]}>
      <View style={styles.cardHead}>
        <Text style={styles.cardTitle}>Pro</Text>
        <View style={[styles.kind, styles.proKind]}>
          <Text style={[styles.kindText, styles.proKindText]}>ONE-TIME</Text>
        </View>
      </View>
      <Text style={styles.cardBlurb}>
        Everything the app does on this phone. Paid once — no subscription, and
        nothing to cancel.
      </Text>

      <View style={styles.features}>
        {PRO_FEATURES.map((feature) => (
          <View key={feature} style={styles.featureRow}>
            <Text style={[styles.check, styles.proCheck]}>✓</Text>
            <Text style={styles.featureText}>{feature}</Text>
          </View>
        ))}
      </View>

      {onTrial ? (
        <Text style={styles.trialStatus}>
          Free trial — {proTrial.daysLeft}{" "}
          {proTrial.daysLeft === 1 ? "day" : "days"} left. Unlock Pro to keep it
          all when the trial ends.
        </Text>
      ) : null}
      {proTrial.status === "ended" && !isPremium ? (
        <Text style={styles.trialStatus}>
          Your free trial has ended. Everything you made is still here, and
          unlocks again with Pro.
        </Text>
      ) : null}

      {holdsPro ? (
        <View style={styles.ownedBox}>
          <Text style={styles.ownedText}>
            {hasClub && !ownsProOutright
              ? "✓ Pro is included with Club — thank you!"
              : "✓ Pro unlocked — thank you!"}
          </Text>
        </View>
      ) : (
        <TouchableOpacity
          style={[
            styles.cta,
            clubFocused ? styles.proOutlined : styles.proFilled,
            purchasing && styles.disabled,
          ]}
          onPress={() => run(purchasePro)}
          disabled={purchasing}
          activeOpacity={0.85}
        >
          {purchasing ? (
            <ActivityIndicator
              color={clubFocused ? colors.pro : colors.textOnPro}
            />
          ) : (
            <Text
              style={[
                styles.ctaText,
                clubFocused ? styles.proOutlinedText : styles.proFilledText,
              ]}
            >
              {buyLabel}
            </Text>
          )}
        </TouchableOpacity>
      )}

      {/**
       * **The trial, and the three things Apple requires said before it
       * starts** (Guideline 3.1.1): how long it lasts, what stops being
       * available when it ends, and what the full unlock costs. They sit
       * directly above the button so they cannot be scrolled past on the way
       * to it. Shown only while a trial can actually be started; see
       * `isProTrialAvailable`.
       */}
      {canStartTrial ? (
        <>
          <Text style={styles.trialTerms}>
            Or try everything free for {PRO_TRIAL_DAYS} days. No payment, and
            nothing renews. When the trial ends, ads come back and the Pro
            features above lock again — nothing you made is deleted. Keeping
            them is{" "}
            {proPriceString
              ? `a one-time ${proPriceString}`
              : "a one-time purchase"}
            .
          </Text>
          <TouchableOpacity
            style={[
              styles.cta,
              styles.proOutlined,
              purchasing && styles.disabled,
            ]}
            onPress={() => run(startProTrial)}
            disabled={purchasing}
            activeOpacity={0.85}
          >
            <Text style={[styles.ctaText, styles.proOutlinedText]}>
              Start {PRO_TRIAL_DAYS}-day free trial
            </Text>
          </TouchableOpacity>
        </>
      ) : null}
    </View>
  );

  /**
   * **The Club card, and the four things Apple requires on it.**
   *
   * Guideline 3.1.2 wants a subscription's title, the length of its period and
   * its price shown *in the app* — not only in the store — plus working links to
   * the Terms of Use and the Privacy Policy. All of them are here, and the links
   * are the reason `/terms` exists. They stay on screen for a subscriber too:
   * the person most likely to want the cancellation terms is the one already
   * paying.
   */
  const clubCard = showClub ? (
    <View key="club" style={[styles.card, styles.clubCard]}>
      <View style={styles.cardHead}>
        <Text style={styles.cardTitle}>Club</Text>
        <View style={[styles.kind, styles.clubKind]}>
          <Text style={[styles.kindText, styles.clubKindText]}>
            SUBSCRIPTION
          </Text>
        </View>
      </View>
      <Text style={styles.cardBlurb}>
        Everything in Pro, plus the parts that reach other people&apos;s phones.
      </Text>

      <View style={styles.features}>
        {CLUB_FEATURES.map((feature) => (
          <View key={feature} style={styles.featureRow}>
            <Text style={[styles.check, styles.clubCheck]}>✓</Text>
            <Text style={styles.featureText}>{feature}</Text>
          </View>
        ))}
      </View>

      {/* The line that decides whether anybody at the table tries it. */}
      <Text style={styles.cardBlurb}>
        <Text style={styles.clubFree}>
          Joining a board or clock somebody shares is always free
        </Text>{" "}
        — only the person sharing subscribes.
      </Text>

      {hasClub ? (
        <View style={styles.ownedBox}>
          <Text style={styles.ownedText}>✓ Club active — thank you!</Text>
        </View>
      ) : (
        clubPlans.map((plan) => {
          /**
           * **The annual is the plan, and the monthly is the trial.**
           *
           * Both were filled or outlined together, which offered them as equals
           * — and they are not. €2.99 a month is €35.88 a year against a €19.99
           * annual, and one month of Club already grants Pro permanently, so a
           * subscriber who does not stay is worth what Pro is worth. The annual
           * is the one where the difference lives, so it is the filled button
           * and it leads; the monthly is still one tap away, outlined.
           *
           * Deliberately **not** keyed on `clubFocused`: which card was asked
           * for decides the order of the two cards, not which plan inside Club
           * is the better deal. That is a fact about the prices.
           */
          const isAnnual = plan.period === "annual";
          return (
            <TouchableOpacity
              key={plan.id}
              style={[
                styles.cta,
                isAnnual ? styles.clubFilled : styles.clubOutlined,
                purchasing && styles.disabled,
              ]}
              onPress={() => run(() => purchaseClub(plan.id))}
              disabled={purchasing}
              activeOpacity={0.85}
            >
              {/* **The period once, not twice.** "Monthly · €2,99 / month" says
                  it at both ends and reads like a stutter. The label carries the
                  billing period, which is what 3.1.2 asks to be on screen, and
                  the price then only has to be the price. */}
              <Text
                style={[
                  styles.ctaText,
                  isAnnual ? styles.clubFilledText : styles.clubOutlinedText,
                ]}
              >
                {isAnnual ? "Annual" : "Monthly"} ·{" "}
                {plan.freeTrial ? `${plan.freeTrial} free` : plan.priceString}
              </Text>
              {/**
               * **With a trial, the price moves to the line below and gains its
               * period.** Guideline 3.1.2 wants what the subscription costs
               * and how often legible wherever it is sold, and "14 days free"
               * alone is the half of the offer that is not a price. So the
               * button says both, in the order they happen.
               */}
              {plan.freeTrial ? (
                <Text
                  style={[
                    styles.savingText,
                    !isAnnual && styles.savingTextOutlined,
                  ]}
                >
                  then {plan.priceString} {isAnnual ? "a year" : "a month"}
                  {isAnnual && annualSaving !== null
                    ? ` · save ${annualSaving}%`
                    : ""}
                </Text>
              ) : null}
              {/**
               * **Worked out from what the store charges, never hardcoded.**
               *
               * It is a price claim, so it is computed from both plans' numeric
               * prices in `@poker/core` and is simply absent when there is
               * nothing true to claim — a storefront where the rounding lands
               * badly, a promotional monthly, or a missing price. "vs monthly"
               * is on screen because a percentage with nothing to compare
               * against is not a statement.
               */}
              {!plan.freeTrial && isAnnual && annualSaving !== null ? (
                <Text style={styles.savingText}>
                  Save {annualSaving}% vs monthly
                </Text>
              ) : null}
            </TouchableOpacity>
          );
        })
      )}

      {/* Required wording: it renews until cancelled, and where to cancel. */}
      <Text style={styles.clubTerms}>
        {clubFreeTrial && !hasClub
          ? `Free for ${clubFreeTrial}, then it renews automatically at the price shown until cancelled. Cancel at least a day before the trial ends and you are not charged. `
          : "Renews automatically until cancelled. "}
        Manage or cancel it in your{" "}
        {Platform.OS === "ios" ? "App Store" : "Play Store"} account settings.
      </Text>

      {/* **Functional links, not text.** 3.1.2 asks for links that work. */}
      <View style={styles.legalRow}>
        <TouchableOpacity
          onPress={() => void Linking.openURL(`${SITE_URL}/terms`)}
          activeOpacity={0.7}
        >
          <Text style={styles.legalLink}>Terms of Use</Text>
        </TouchableOpacity>
        <Text style={styles.legalDot}>·</Text>
        <TouchableOpacity
          onPress={() => void Linking.openURL(`${SITE_URL}/privacy-policy`)}
          activeOpacity={0.7}
        >
          <Text style={styles.legalLink}>Privacy Policy</Text>
        </TouchableOpacity>
      </View>
    </View>
  ) : null;

  const clubRow = (
    <TouchableOpacity
      key="club-row"
      style={styles.clubRow}
      onPress={() => setClubExpanded(true)}
      activeOpacity={0.7}
      accessibilityRole="button"
      accessibilityLabel="See Club, the subscription for sharing a board or a clock"
    >
      <Text style={styles.clubRowText}>
        <Text style={styles.clubRowName}>Club</Text> — share a board or a clock
        with the table.
      </Text>
      <Text style={styles.clubRowLink}>See Club</Text>
    </TouchableOpacity>
  );

  const closeButton = (
    <TouchableOpacity
      style={[styles.closeButton, adNext && styles.footerButton]}
      onPress={onClose}
    >
      <Text style={styles.closeText}>
        {/* As the ad-free offer, a trial started here counts as done too:
            there is no ad left to continue to. */}
        {holdsPro || (adNext && isPremium)
          ? "Done"
          : adNext
            ? "Continue to ad"
            : "Maybe later"}
      </Text>
    </TouchableOpacity>
  );

  return (
    <Sheet
      visible={visible}
      onClose={onClose}
      onClosed={onClosed}
      gestureDismissible={false}
      // **As the ad-free offer, the way on is pinned below the scroller.** The
      // Pro card alone fills a phone, so at the end of the content "Continue to
      // ad" was below the fold: a host mid-game would have had to scroll to
      // find the way back to their timer, which is an exit hidden on purpose
      // in all but intent.
      footer={adNext ? closeButton : undefined}
      // **As tall as it can safely be**, which is what a number this high means:
      // `Sheet` clamps it to the room left below the status bar, so the height is
      // decided by the device rather than by a ratio tuned against one phone. Two
      // full cards do not fit on a phone at any setting — the second is meant to
      // be scrolled to — but there is no reason to stop short of what fits.
      maxContentHeightRatio={0.95}
    >
      <Text style={styles.title}>
        {adNext && !isPremium ? "An ad plays next" : "Poker Blinds Buzzer"}
      </Text>
      <Text style={styles.subtitle}>
        {adNext && !isPremium
          ? "Go ad-free for good with Pro: paid once, nothing to renew."
          : showClub && !clubCollapsed
            ? "Two separate purchases. Pro is paid once; Club renews and covers the sharing."
            : "One-time unlock. Yours forever."}
      </Text>

      {/* **The one somebody asked for comes first.** Order is the emphasis that
          survives a small screen — whichever card is second is below the fold on
          a phone, and putting the wrong one there is how a person tapping
          "Share this board" lands on a list of things they already own. */}
      {clubFocused
        ? [clubCard, proCard]
        : [proCard, clubCollapsed ? clubRow : clubCard]}

      {/**
       * **Always offered, never hidden behind `isPremium`.**
       *
       * Apple requires a restore path for a non-consumable, and hiding it from
       * anybody the app *believes* is unlocked is precisely backwards: the
       * person who most needs it is the one whose purchase this device has not
       * recognised. Club made that reachable — a subscriber reads as unlocked,
       * so a Pro purchase made on another device had no way back.
       */}
      <TouchableOpacity
        style={styles.restoreButton}
        onPress={() => run(restore)}
        disabled={purchasing}
        activeOpacity={0.7}
      >
        <Text style={styles.restoreText}>Restore purchases</Text>
      </TouchableOpacity>

      {error && <Text style={styles.error}>{error}</Text>}

      {adNext ? null : closeButton}
    </Sheet>
  );
}

// No backdrop, corners, padding or safe-area handling here — Sheet owns all of
// the sheet chrome. Every colour comes from the theme: this file carried about
// twenty hardcoded hex values, which is exactly what `apps/mobile/src/theme`
// exists to stop, and it is why the two purchases were the same colour.
const styles = StyleSheet.create({
  title: {
    ...text.cardTitle,
    fontSize: 24,
    fontWeight: "700",
    textAlign: "center",
  },
  subtitle: {
    ...text.meta,
    fontSize: 14,
    textAlign: "center",
    marginBottom: space.sm,
  },

  /** One purchase, one bordered block. The border is the tier's colour. */
  card: {
    borderWidth: 1,
    borderRadius: radius.lg,
    padding: space.lg,
    gap: space.md,
  },
  proCard: {
    backgroundColor: colors.proSurfaceSoft,
    borderColor: colors.pro,
  },
  clubCard: {
    backgroundColor: colors.clubSurfaceSoft,
    borderColor: colors.club,
  },
  cardHead: { flexDirection: "row", alignItems: "center", gap: space.sm },
  cardTitle: { ...text.cardTitle, flex: 1 },
  cardBlurb: { ...text.body, color: colors.textMuted },

  /**
   * **"ONE-TIME" and "SUBSCRIPTION", said in the same place on both cards.**
   *
   * The shape of the payment is the single thing somebody must not get wrong,
   * so it sits beside the name rather than in the body text where it can be
   * skimmed past.
   */
  kind: {
    borderWidth: 1,
    borderRadius: radius.pill,
    paddingHorizontal: space.md,
    paddingVertical: 3,
  },
  kindText: { fontSize: 11, fontWeight: "700", letterSpacing: 0.5 },
  proKind: { backgroundColor: colors.proSurface, borderColor: colors.pro },
  proKindText: { color: colors.pro },
  clubKind: { backgroundColor: colors.clubSurface, borderColor: colors.club },
  clubKindText: { color: colors.club },

  features: { gap: space.md },
  featureRow: { flexDirection: "row", alignItems: "center", gap: space.md },
  check: { fontSize: 16, fontWeight: "700" },
  proCheck: { color: colors.pro },
  clubCheck: { color: colors.club },
  featureText: { ...text.body, fontSize: 15, color: colors.textLabel, flex: 1 },
  clubFree: { ...text.body, color: colors.text, fontWeight: "600" },

  /**
   * Filled for the card that was asked for, outlined for the other one — so
   * both remain buyable and only one is the obvious next tap.
   */
  cta: {
    borderWidth: 1,
    paddingVertical: space.lg,
    borderRadius: radius.md,
    alignItems: "center",
    justifyContent: "center",
  },
  ctaText: { fontSize: 17, fontWeight: "700" },
  // Sits under the annual's price inside the same button, so the claim and the
  // thing it is about cannot be read apart.
  savingText: {
    ...text.meta,
    color: colors.textOnClub,
    fontWeight: "600",
    marginTop: 2,
  },
  savingTextOutlined: { color: colors.club },
  proFilled: { backgroundColor: colors.pro, borderColor: colors.pro },
  proFilledText: { color: colors.textOnPro },
  proOutlined: { backgroundColor: "transparent", borderColor: colors.pro },
  proOutlinedText: { color: colors.pro },
  clubFilled: { backgroundColor: colors.club, borderColor: colors.club },
  clubFilledText: { color: colors.textOnClub },
  clubOutlined: { backgroundColor: "transparent", borderColor: colors.club },
  clubOutlinedText: { color: colors.club },

  disabled: { opacity: 0.7 },
  ownedBox: {
    backgroundColor: colors.successSurface,
    borderRadius: radius.md,
    paddingVertical: space.lg,
    alignItems: "center",
  },
  ownedText: {
    ...text.body,
    fontSize: 16,
    fontWeight: "600",
    color: colors.successText,
  },

  /**
   * Club as one row. Bordered in Club's colour so it reads as the same thing
   * the full card is, and quiet enough not to compete with the button above.
   */
  clubRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: space.md,
    borderWidth: 1,
    borderColor: colors.club,
    borderRadius: radius.md,
    paddingHorizontal: space.lg,
    paddingVertical: space.md,
  },
  clubRowText: { ...text.meta, fontSize: 14, flex: 1 },
  clubRowName: { color: colors.club, fontWeight: "700" },
  clubRowLink: { ...text.label, color: colors.club },

  trialStatus: { ...text.body, color: colors.pro, fontWeight: "600" },
  trialTerms: { ...text.meta, fontSize: 13 },
  clubTerms: { ...text.meta, textAlign: "center" },
  legalRow: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: space.sm,
  },
  legalLink: {
    ...text.meta,
    color: colors.accent,
    textDecorationLine: "underline",
  },
  legalDot: text.meta,

  restoreButton: { paddingVertical: space.sm, alignItems: "center" },
  restoreText: { ...text.label, color: colors.textMuted },
  error: {
    ...text.meta,
    fontSize: 13,
    color: colors.danger,
    textAlign: "center",
  },
  closeButton: { paddingVertical: space.sm, alignItems: "center" },
  // A sheet's footer is a row, so without this the button is only as wide as
  // its label and hugs the left edge.
  footerButton: { flex: 1 },
  closeText: { ...text.label, fontSize: 16, color: colors.textLabel },
});
