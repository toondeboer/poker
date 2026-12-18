// src/app/_layout.tsx
import { useEffect } from "react";
import { Stack } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { SystemBars } from "react-native-edge-to-edge";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { TimerProvider } from "@/src/contexts/TimerContext";
import { BlindsProvider } from "@/src/contexts/BlindsContext";
import { AppStateProvider } from "@/src/contexts/AppStateContext";
import { PremiumProvider } from "@/src/contexts/PremiumContext";
import { SoundPackProvider } from "@/src/contexts/SoundPackContext";
import { PayoutProvider } from "@/src/contexts/PayoutContext";
import { LeaderboardProvider } from "@/src/contexts/LeaderboardContext";
import { FeaturesProvider } from "@/src/contexts/FeaturesContext";
import { GameProvider } from "@/src/contexts/GameContext";
import { AuthProviderContext } from "@/src/contexts/AuthContext";
import { SharedSessionProvider } from "@/src/contexts/SharedSessionContext";
import AppReadyGate from "@/src/components/AppReadyGate";
import { AppErrorBoundary } from "@/src/components/AppErrorBoundary";
import { ScreenTrail } from "@/src/components/ScreenTrail";
import { startCrashReporting } from "@/src/services/crashReporting";
import { configurePurchases } from "@/src/services/revenueCatProvider";

/**
 * expo-router renders this instead of the layout when anything below it throws
 * — which, from the root layout, means anywhere in the app. Exported rather
 * than rendered: that is the hook expo-router looks for.
 */
export { AppErrorBoundary as ErrorBoundary };

// At import time, so that an error in the first render is reported too.
startCrashReporting();

// Runs at import time, before the first render, so the native splash
// screen stays up while contexts load and PokerTimer's initial
// scale-fit pass converges (see AppReadyGate) instead of resizing in
// the already-visible app.
void SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  useEffect(() => {
    configurePurchases();
    // The ads SDK is not started here: the consent flow starts it, once the
    // user's answer allows an ad request (see `services/adsConsent.ts`).
  }, []);

  return (
    <SafeAreaProvider>
      {/* Every screen is dark or coloured up to the top edge. Here rather than on
          the timer, because a shared link can open another screen first. */}
      <SystemBars style="light" />
      <ScreenTrail />
      <PremiumProvider>
        <AppStateProvider>
          <BlindsProvider>
            <SoundPackProvider>
              <PayoutProvider>
                <FeaturesProvider>
                  <LeaderboardProvider>
                    <AuthProviderContext>
                      <GameProvider>
                        <SharedSessionProvider>
                          <TimerProvider>
                            <AppReadyGate>
                              <Stack
                                screenOptions={{
                                  headerStyle: {
                                    backgroundColor: "#0f172a",
                                  },
                                  headerTintColor: "#fff",
                                  // iOS asks the screen, not SystemBars, and
                                  // a screen without an answer gets black icons.
                                  statusBarStyle: "light",
                                  headerTitleStyle: {
                                    fontWeight: "bold",
                                  },
                                }}
                              >
                                <Stack.Screen
                                  name="index"
                                  options={{
                                    headerShown: false,
                                  }}
                                />
                                <Stack.Screen
                                  name="settings"
                                  options={{
                                    title: "Settings",
                                    headerBackTitle: "Back",
                                  }}
                                />
                                <Stack.Screen
                                  name="blinds"
                                  options={{
                                    title: "Blind structure",
                                    headerBackTitle: "Settings",
                                  }}
                                />
                                <Stack.Screen
                                  name="payouts"
                                  options={{
                                    title: "Payouts",
                                    headerBackTitle: "Settings",
                                  }}
                                />
                                {/* Reached from Settings via `AccountCard`, and
                            still registered unconditionally: the route has to
                            exist for the deep link a confirmation email lands
                            on. Whether it does anything is `features.accounts`.
                            */}
                                <Stack.Screen
                                  name="account"
                                  options={{
                                    title: "Account",
                                    headerBackTitle: "Settings",
                                  }}
                                />
                                {/* Not a screen anybody navigates to: it is
                            where `pokerkit://auth` lands when Cognito redirects
                            out of a provider sign-in, and it redirects straight
                            to `account`. Declared only to keep the header off,
                            so the redirect does not flash a titled bar on its
                            way through. Without the route at all, expo-router
                            answers the redirect with "Unmatched Route". */}
                                <Stack.Screen
                                  name="auth"
                                  options={{ headerShown: false }}
                                />
                                {/* Reached by tapping a shared link, never from
                            inside the app — which is why it has no entry point
                            and a back title pointing at the board. */}
                                <Stack.Screen
                                  name="join/[token]"
                                  options={{
                                    title: "Join a board",
                                    headerBackTitle: "Back",
                                  }}
                                />
                                {/* Reached from Settings via `TournamentCard`.
                            It was linked from nowhere for most of 1.2.0: the
                            route was registered while there was still no
                            transport behind it, and a join code nobody else can
                            join is worse than none. The transport shipped, and
                            the Settings row with it. */}
                                <Stack.Screen
                                  name="session"
                                  options={{
                                    title: "Shared clock",
                                    headerBackTitle: "Settings",
                                  }}
                                />
                                <Stack.Screen
                                  name="game"
                                  options={{
                                    title: "Deal a hand",
                                    headerBackTitle: "Settings",
                                  }}
                                />
                                <Stack.Screen
                                  name="leaderboard"
                                  options={{
                                    title: "Leaderboard",
                                    // Reachable from Settings *and* from the timer's
                                    // end-of-game prompt, so it can't name either one.
                                    headerBackTitle: "Back",
                                  }}
                                />
                              </Stack>
                            </AppReadyGate>
                          </TimerProvider>
                        </SharedSessionProvider>
                      </GameProvider>
                    </AuthProviderContext>
                  </LeaderboardProvider>
                </FeaturesProvider>
              </PayoutProvider>
            </SoundPackProvider>
          </BlindsProvider>
        </AppStateProvider>
      </PremiumProvider>
    </SafeAreaProvider>
  );
}
