// src/components/TimerExpirationAlert.tsx
import React, { useEffect, useState } from "react";
import {
  Animated,
  Modal,
  StyleSheet,
  Text,
  TouchableOpacity,
  Vibration,
  useWindowDimensions,
  View,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";

interface TimerExpirationAlertProps {
  visible: boolean;
  currentLevel: number;
  nextBlindLevel?: {
    small: number;
    big: number;
  };
  /**
   * Rounds' worth of time that passed beyond the one that ran out, before the
   * timer was back on screen. Only ever non-zero when the app was away — closed,
   * in the background, or covered by a full-screen ad that was left open (on
   * Android an ad is its own activity, so the app counts as away). The wording
   * says "wasn't on screen" rather than "was closed" for that reason. Nothing counts
   * rounds while it isn't running, so the level still advances by exactly one and
   * this is what stops a 40-minute absence from looking like a normal round
   * change.
   */
  missedRounds?: number;
  onDismiss: () => void;
  onNextBlinds: () => void;
  /**
   * iOS only: called once the alert has finished closing, which is the
   * earliest a full-screen ad can be presented (see
   * `useRoundChangeInterstitial`). This is why the modal stays mounted while
   * hidden: an unmounted modal never reports its dismissal.
   */
  onClosed?: () => void;
}

export function TimerExpirationAlert({
  visible,
  currentLevel,
  nextBlindLevel,
  missedRounds = 0,
  onDismiss,
  onNextBlinds,
  onClosed,
}: TimerExpirationAlertProps) {
  const { width, height } = useWindowDimensions();

  // Lazily-initialized state holds a stable Animated.Value without reading a
  // ref during render (which the React Compiler lint rules disallow).
  const [pulse1] = useState(() => new Animated.Value(0.8));
  const [pulse2] = useState(() => new Animated.Value(1.2));

  // Vibrate and start pulse animation when alert becomes visible
  useEffect(() => {
    if (visible) {
      // Create a vibration pattern for attention
      const pattern = [0, 500, 200, 500, 200, 500];
      Vibration.vibrate(pattern);

      // Start pulsing animations
      const pulse1Animation = Animated.loop(
        Animated.sequence([
          Animated.timing(pulse1, {
            toValue: 1.0,
            duration: 1000,
            useNativeDriver: true,
          }),
          Animated.timing(pulse1, {
            toValue: 0.8,
            duration: 1000,
            useNativeDriver: true,
          }),
        ]),
      );

      const pulse2Animation = Animated.loop(
        Animated.sequence([
          Animated.timing(pulse2, {
            toValue: 1.4,
            duration: 1000,
            useNativeDriver: true,
          }),
          Animated.timing(pulse2, {
            toValue: 1.2,
            duration: 1000,
            useNativeDriver: true,
          }),
        ]),
      );

      pulse1Animation.start();
      pulse2Animation.start();

      return () => {
        pulse1Animation.stop();
        pulse2Animation.stop();
      };
    }
  }, [visible, pulse1, pulse2]);

  return (
    <Modal
      visible={visible}
      animationType="fade"
      transparent={true}
      statusBarTranslucent={true}
      onDismiss={onClosed}
    >
      {/* Backdrop */}
      <View style={styles.backdrop}>
        {/* Pulsing Background Effect */}
        <View style={[styles.pulseContainer, { width, height }]}>
          <Animated.View
            style={[
              styles.pulseBackground,
              {
                borderRadius: width / 2,
                width: width * 0.8,
                height: width * 0.8,
              },
              { transform: [{ scale: pulse1 }] },
            ]}
          >
            <LinearGradient
              colors={["rgba(239, 68, 68, 0.8)", "rgba(220, 38, 38, 0.9)"]}
              style={[styles.pulseGradient, { borderRadius: width / 2 }]}
            />
          </Animated.View>
          <Animated.View
            style={[
              styles.pulseBackground,
              {
                borderRadius: width / 2,
                width: width * 1.2,
                height: width * 1.2,
              },
              { transform: [{ scale: pulse2 }] },
            ]}
          >
            <LinearGradient
              colors={["rgba(239, 68, 68, 0.6)", "rgba(220, 38, 38, 0.7)"]}
              style={[styles.pulseGradient, { borderRadius: width / 2 }]}
            />
          </Animated.View>
        </View>

        {/* Main Alert Card */}
        <View style={[styles.alertCard, { maxWidth: width * 0.9 }]}>
          {/* Alert Icon */}
          <View style={styles.iconContainer}>
            <LinearGradient
              colors={["#EF4444", "#DC2626"]}
              style={styles.iconGradient}
            >
              <Ionicons name="alarm" size={48} color="white" />
            </LinearGradient>
          </View>

          {/* Alert Content */}
          <View style={styles.content}>
            <Text style={styles.title}>Time&apos;s Up!</Text>
            <Text style={styles.subtitle}>Level {currentLevel} Complete</Text>

            {missedRounds > 0 && (
              <View style={styles.missedRoundsBox}>
                <Text style={styles.missedRoundsText}>
                  This level ran out about {missedRounds + 1}{" "}
                  {missedRounds + 1 === 1 ? "round" : "rounds"} ago, while the
                  timer wasn&apos;t on screen. Blinds only go up here, so the
                  tournament picks up from the next level.
                </Text>
              </View>
            )}

            {nextBlindLevel && (
              <View style={styles.nextLevelContainer}>
                <Text style={styles.nextLevelTitle}>Next Level Blinds:</Text>
                <View style={styles.nextLevelBlinds}>
                  <Text style={styles.nextLevelText}>
                    SB: {nextBlindLevel.small}
                  </Text>
                  <View style={styles.blindDivider} />
                  <Text style={styles.nextLevelText}>
                    BB: {nextBlindLevel.big}
                  </Text>
                </View>
              </View>
            )}
          </View>

          {/* Action Buttons */}
          <View style={styles.buttonContainer}>
            {/* Dismiss Button */}
            <TouchableOpacity
              style={[styles.button, styles.dismissButton]}
              onPress={onDismiss}
              activeOpacity={0.8}
            >
              <Ionicons name="close-circle" size={20} color="white" />
              <Text style={styles.dismissButtonText}>Dismiss</Text>
            </TouchableOpacity>

            {/* Next Blinds Button */}
            <TouchableOpacity
              style={[styles.button, styles.nextButton]}
              onPress={onNextBlinds}
              activeOpacity={0.8}
            >
              <Ionicons name="play-circle" size={20} color="white" />
              <Text style={styles.nextButtonText}>Next Blinds</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.7)",
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 24,
  },
  pulseContainer: {
    position: "absolute",
    justifyContent: "center",
    alignItems: "center",
  },
  pulseBackground: {
    position: "absolute",
  },
  pulseGradient: {
    width: "100%",
    height: "100%",
  },
  alertCard: {
    backgroundColor: "white",
    borderRadius: 24,
    padding: 32,
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 20 },
    shadowOpacity: 0.3,
    shadowRadius: 20,
    elevation: 20,
    width: "100%",
  },
  iconContainer: {
    marginBottom: 24,
  },
  iconGradient: {
    width: 80,
    height: 80,
    borderRadius: 40,
    justifyContent: "center",
    alignItems: "center",
    shadowColor: "#EF4444",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: 8,
  },
  content: {
    alignItems: "center",
    marginBottom: 32,
  },
  title: {
    fontSize: 28,
    fontWeight: "bold",
    color: "#1F2937",
    marginBottom: 8,
    textAlign: "center",
  },
  subtitle: {
    fontSize: 16,
    color: "#6B7280",
    marginBottom: 24,
    textAlign: "center",
  },
  missedRoundsBox: {
    backgroundColor: "#FEF3C7",
    borderRadius: 12,
    padding: 14,
    marginBottom: 16,
    width: "100%",
  },
  missedRoundsText: {
    fontSize: 13,
    lineHeight: 18,
    color: "#92400E",
    textAlign: "center",
  },
  nextLevelContainer: {
    backgroundColor: "#F3F4F6",
    borderRadius: 16,
    padding: 20,
    alignItems: "center",
    width: "100%",
  },
  nextLevelTitle: {
    fontSize: 14,
    fontWeight: "600",
    color: "#374151",
    marginBottom: 12,
  },
  nextLevelBlinds: {
    flexDirection: "row",
    alignItems: "center",
    gap: 16,
  },
  nextLevelText: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#2563EB",
  },
  blindDivider: {
    width: 1,
    height: 24,
    backgroundColor: "#D1D5DB",
  },
  buttonContainer: {
    flexDirection: "row",
    gap: 12,
    width: "100%",
  },
  button: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 14,
    paddingHorizontal: 20,
    borderRadius: 12,
    gap: 8,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 4,
  },
  dismissButton: {
    backgroundColor: "#6B7280",
  },
  dismissButtonText: {
    color: "white",
    fontSize: 16,
    fontWeight: "600",
  },
  nextButton: {
    backgroundColor: "#10B981",
  },
  nextButtonText: {
    color: "white",
    fontSize: 16,
    fontWeight: "600",
  },
});

export default TimerExpirationAlert;
