// src/hooks/useUnsavedChangesGuard.ts
import { Alert } from "react-native";
import { usePreventRemove } from "expo-router";

/**
 * Intercept leaving a screen while an edit is unapplied, and ask what to do.
 *
 * `usePreventRemove` covers every way off the screen: the header back button,
 * Android's hardware back, and iOS's swipe back. It tells the native side before
 * anything moves, so the screen stays where it is until there is an answer. The
 * `beforeRemove` listener this replaced heard about it too late on iOS: the
 * editor had already closed behind the dialog, and "Keep editing" left the
 * player on another screen.
 *
 * Asking (rather than silently keeping the draft) is what makes the draft model
 * comprehensible: the draft is persisted, so an abandoned one would otherwise
 * leave an "Unapplied changes" badge sitting on Settings indefinitely with no
 * record of what was changed.
 *
 * `onApply` and `onDiscard` must both make `enabled` false. Leaving switches the
 * guard off, and it only comes back on once `enabled` has changed.
 */
export function useUnsavedChangesGuard({
  enabled,
  onApply,
  onDiscard,
}: {
  enabled: boolean;
  onApply: () => void;
  onDiscard: () => void;
}) {
  usePreventRemove(enabled, ({ repeat }) => {
    Alert.alert(
      "Unapplied changes",
      "Apply your blind structure changes before leaving?",
      [
        {
          text: "Apply",
          onPress: () => {
            onApply();
            repeat();
          },
        },
        {
          text: "Discard",
          style: "destructive",
          onPress: () => {
            onDiscard();
            repeat();
          },
        },
        { text: "Keep editing", style: "cancel" },
      ],
    );
  });
}
