/**
 * When to ask "Record this game?" — **at most once per game.**
 *
 * The app has no "game over" signal: most games end well before the last blind
 * level, and nothing is pressed when they do. Two things suggest one ended:
 * resetting the clock after the blinds have climbed, and going back to level 1.
 * Asking at every such Reset, as it did until 1.2.2, nagged a host through the
 * whole of the next game. So a game is asked about at whichever comes first, and
 * then left alone until the blinds have been back at level 1.
 */
export type GameProgress = {
  /** Highest level index reached since the game was last at level 1. */
  highestLevel: number;
  /** Already asked about, or already recorded some other way. */
  handled: boolean;
};

/**
 * A game counts as played from the third level on. Below that a Reset is
 * usually a false start, and a return to level 1 a correction of one tap too
 * many on Next.
 */
export const GAME_PLAYED_FROM_LEVEL_INDEX = 2;

export const newGame = (): GameProgress => ({
  highestLevel: 0,
  handled: false,
});

/** Follow the level as it changes. Level 1 is where a new game begins. */
export function trackGameLevel(
  game: GameProgress,
  levelIndex: number,
): GameProgress {
  if (levelIndex <= 0) return newGame();
  if (levelIndex <= game.highestLevel) return game;
  return { ...game, highestLevel: levelIndex };
}

/** Mark the current game as asked about or recorded. */
export const gameHandled = (game: GameProgress): GameProgress => ({
  ...game,
  handled: true,
});

/** Ask this on a Reset, and just before the blinds go back to level 1. */
export const shouldAskToRecordGame = (game: GameProgress): boolean =>
  !game.handled && game.highestLevel >= GAME_PLAYED_FROM_LEVEL_INDEX;
