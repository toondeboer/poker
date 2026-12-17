// src/components/ScreenTrail.tsx
import { useEffect } from "react";
import { useSegments } from "expo-router";
import { recordScreen } from "@/src/services/crashReporting";

/**
 * Remembers which screens were opened, for the steps in an error report.
 *
 * A component of its own, so that only this re-renders on navigation and not the
 * root layout with every provider in it.
 */
export function ScreenTrail() {
  const route = useSegments().join("/") || "index";
  useEffect(() => recordScreen(route), [route]);
  return null;
}
