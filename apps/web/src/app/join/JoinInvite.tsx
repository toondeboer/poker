"use client";

import React, { useState, useSyncExternalStore } from "react";
import { Check, Copy, Trophy } from "lucide-react";
import { INVITE_PATH, isInviteToken } from "@poker/core";

const APP_STORE_LINK =
  "https://apps.apple.com/app/poker-blinds-buzzer/id6749512168";
const PLAY_STORE_LINK =
  "https://play.google.com/store/apps/details?id=com.toondeboer.pokerkit";

/**
 * The code after the `#`, read in the visitor's browser only.
 *
 * The export renders this page once, with no address, so the server snapshot is
 * "no code yet". The browser then reads the real one. Changes to the `#` are
 * followed too, for somebody who pastes a second link into the same tab.
 */
const subscribe = (onChange: () => void) => {
  window.addEventListener("hashchange", onChange);
  return () => window.removeEventListener("hashchange", onChange);
};
const readHash = () => window.location.hash.replace(/^#/, "");
const noHash = () => null;

export default function JoinInvite() {
  const hash = useSyncExternalStore(subscribe, readHash, noHash);
  const [copied, setCopied] = useState(false);

  // Still on the server's render: show nothing that could flash the wrong text.
  if (hash === null) return <Shell />;

  let code = hash;
  try {
    code = decodeURIComponent(hash);
  } catch {
    // A malformed escape is not a code; the check below says so.
  }
  if (!isInviteToken(code)) {
    return (
      <Shell>
        <p className="text-gray-700">
          This link has no invite code in it, or only part of one. Ask whoever
          sent it to share the board again.
        </p>
      </Shell>
    );
  }

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
    } catch {
      // No clipboard (an old browser, or a page not in front): the code is on
      // screen and can still be selected by hand.
    }
  };

  return (
    <Shell>
      <p className="text-gray-700 mb-6">
        Somebody shared their poker leaderboard with you on{" "}
        <strong>Poker Blinds Timer &amp; Buzzer</strong>. Joining is free.
      </p>

      <h2 className="text-lg font-semibold text-gray-900 mb-2">
        Have the app?
      </h2>
      <a
        href={`pokerkit://${INVITE_PATH}/${encodeURIComponent(code)}`}
        className="inline-block rounded-lg bg-blue-600 px-5 py-3 font-semibold text-white hover:bg-blue-700"
      >
        Open the invite in the app
      </a>

      <h2 className="text-lg font-semibold text-gray-900 mt-8 mb-2">
        Not yet?
      </h2>
      <p className="text-gray-700 mb-3">Get it, then come back to this page.</p>
      <div className="flex flex-wrap gap-3">
        <a
          href={APP_STORE_LINK}
          className="rounded-lg border border-gray-300 px-4 py-2 font-medium text-gray-900 hover:bg-gray-50"
        >
          App Store
        </a>
        <a
          href={PLAY_STORE_LINK}
          className="rounded-lg border border-gray-300 px-4 py-2 font-medium text-gray-900 hover:bg-gray-50"
        >
          Google Play
        </a>
      </div>

      <h2 className="text-lg font-semibold text-gray-900 mt-8 mb-2">
        Or paste the code
      </h2>
      <p className="text-gray-700 mb-3">
        In the app, open <strong>Leaderboard → Groups → Join a board</strong>{" "}
        and paste:
      </p>
      <div className="flex items-center gap-3">
        <code className="break-all rounded-lg bg-gray-100 px-3 py-2 text-sm text-gray-900">
          {code}
        </code>
        <button
          type="button"
          onClick={() => void copy()}
          className="flex shrink-0 items-center gap-1 rounded-lg border border-gray-300 px-3 py-2 text-sm font-medium text-gray-900 hover:bg-gray-50"
        >
          {copied ? (
            <Check className="h-4 w-4" />
          ) : (
            <Copy className="h-4 w-4" />
          )}
          {copied ? "Copied" : "Copy"}
        </button>
      </div>
      <p className="mt-6 text-sm text-gray-500">
        Keep the code to yourself: anyone who has it can join the board.
      </p>
    </Shell>
  );
}

function Shell({ children }: { children?: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100">
      <div className="max-w-xl mx-auto px-6 py-12">
        <div className="bg-white rounded-xl shadow-sm p-8">
          <div className="flex items-center space-x-4 mb-6">
            <div className="p-3 bg-blue-600 rounded-xl">
              <Trophy className="w-7 h-7 text-white" />
            </div>
            <h1 className="text-2xl font-bold text-gray-900">
              You&apos;re invited to a board
            </h1>
          </div>
          {children}
        </div>
      </div>
    </div>
  );
}
