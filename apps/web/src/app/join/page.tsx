import React from "react";
import type { Metadata } from "next";
import JoinInvite from "./JoinInvite";

export const metadata: Metadata = {
  title: "Join a board — Poker Blinds Timer & Buzzer",
  description: "Somebody invited you to their poker leaderboard.",
  // An invite page is only ever reached through somebody's link. Nothing on it
  // is worth a search result, and it must not become one.
  robots: { index: false, follow: false },
};

/**
 * Where a board invite lands when the app does not open it.
 *
 * The link is `/join#<code>`. With the app installed (1.2.3 or later), the
 * phone opens the app instead and this page is never shown. Everybody else
 * gets the code to paste, and the way to the stores.
 */
export default function JoinPage() {
  return <JoinInvite />;
}
