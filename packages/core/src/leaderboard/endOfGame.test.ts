import { describe, it, expect } from "vitest";
import {
  gameHandled,
  newGame,
  shouldAskToRecordGame,
  trackGameLevel,
  type GameProgress,
} from "./endOfGame";

const play = (levels: number[], from: GameProgress = newGame()) =>
  levels.reduce(trackGameLevel, from);

describe("shouldAskToRecordGame", () => {
  it("asks once the blinds have reached the third level", () => {
    expect(shouldAskToRecordGame(newGame())).toBe(false);
    expect(shouldAskToRecordGame(play([1]))).toBe(false);
    expect(shouldAskToRecordGame(play([1, 2]))).toBe(true);
  });

  it("does not need the last level, or the highest one to be showing", () => {
    expect(shouldAskToRecordGame(play([1, 2, 3, 4, 3, 2, 1]))).toBe(true);
  });

  it("asks only once, however many resets follow in the same game", () => {
    const asked = gameHandled(play([1, 2, 3]));
    expect(shouldAskToRecordGame(asked)).toBe(false);
    expect(shouldAskToRecordGame(play([4, 5, 6], asked))).toBe(false);
  });

  it("starts afresh at level 1", () => {
    const nextGame = play([2, 1, 0], gameHandled(play([1, 2, 3])));
    expect(nextGame).toEqual(newGame());
    expect(shouldAskToRecordGame(play([1], nextGame))).toBe(false);
    expect(shouldAskToRecordGame(play([1, 2], nextGame))).toBe(true);
  });

  it("picks up a game already under way when the app opens", () => {
    expect(shouldAskToRecordGame(play([0, 8]))).toBe(true);
  });
});
