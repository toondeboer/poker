// src/services/gameProgress.ts
import {
  gameHandled,
  newGame,
  shouldAskToRecordGame,
  trackGameLevel,
} from "@poker/core";

/**
 * The game being played, for deciding when to ask "Record this game?". The rule
 * is in @poker/core's `endOfGame`.
 *
 * Module scope, so leaving the timer screen doesn't lose it. Not saved: after a
 * relaunch the level showing is picked up again, and the worst case is being
 * asked about the same game a second time.
 */
let game = newGame();

export function noteLevel(levelIndex: number) {
  game = trackGameLevel(game, levelIndex);
}

/** A result was saved, so there is nothing left to ask about this game. */
export function noteGameRecorded() {
  game = gameHandled(game);
}

/** True at most once per game; saying yes uses it up. */
export function takeRecordPrompt(): boolean {
  if (!shouldAskToRecordGame(game)) return false;
  game = gameHandled(game);
  return true;
}
