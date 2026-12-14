// src/hooks/useEndOfGamePrompt.ts
import { useCallback, useEffect } from "react";
import { Alert } from "react-native";
import { useRouter } from "expo-router";
import { useBlinds } from "@/src/contexts/BlindsContext";
import { usePremium } from "@/src/contexts/PremiumContext";
import { useLeaderboard } from "@/src/contexts/LeaderboardContext";
import { noteLevel, takeRecordPrompt } from "@/src/services/gameProgress";

/**
 * Offers to record a result when a game looks like it just ended, **once per
 * game**.
 *
 * There is no real "tournament ended" signal in this app, so this is a
 * heuristic, and the rule is `endOfGame` in @poker/core. The callback is for the
 * two moments that suggest it:
 * - `"reset"`: the clock was reset. Reset leaves the blind level alone, and
 *   saving the record is what returns the blinds to level 1 (see
 *   `LeaderboardScreen`). The message says so, so it isn't a surprise.
 * - `"startedOver"`: the host is taking the blinds back to level 1 by hand.
 *   **Call it before the level changes**, because level 1 starts a new game.
 *
 * It stays quiet when Pro is locked (the leaderboard is a Pro feature, and
 * advertising it here would be a prompt with nowhere to go), and when the roster
 * is empty, where the sheet it opens can only say "add some players first".
 * Neither uses up the one time a game is asked about.
 */
export function useEndOfGamePrompt() {
  const router = useRouter();
  const { currentBlindIndex } = useBlinds();
  const { isPremium } = usePremium();
  const { players } = useLeaderboard();

  useEffect(() => noteLevel(currentBlindIndex), [currentBlindIndex]);

  return useCallback(
    (moment: "reset" | "startedOver") => {
      if (!isPremium || players.length === 0) return;
      if (!takeRecordPrompt()) return;
      const [title, message] =
        moment === "reset"
          ? [
              "Record this game?",
              "Add the result to your leaderboard while everyone is still at the table. Once it's saved, the blinds go back to level 1 for the next game.",
            ]
          : [
              "Record the last game?",
              "The blinds are back at level 1. Add the last game's result to your leaderboard before you start the next one.",
            ];
      Alert.alert(title, message, [
        { text: "Not now", style: "cancel" },
        {
          text: "Record",
          onPress: () => router.navigate("/leaderboard?record=1"),
        },
      ]);
    },
    [isPremium, players.length, router],
  );
}
