/**
 * An evening of dealt hands, with the button moving round.
 *
 * All this adds to {@link Deal} is what survives between hands: who is at the
 * table, where the button is, and how many have been dealt.
 *
 * **It cannot say who finished where, and must not pretend to.** Busting is a
 * chip event, and there are no chips — the players have those in front of them.
 * So a night is recorded by hand through the record-a-game sheet, the same way
 * it always was for a game the app did not deal. See the Gambling classification
 * section in `ROADMAP.md` for why the chips went.
 */

import type { RandomSource } from "./cards";
import {
  type Deal,
  MAX_SEATS,
  isDealComplete,
  muck as muckDeal,
  nextStreet as nextStreetOfDeal,
  startDeal,
  unmuck as unmuckDeal,
} from "./deal";

/**
 * A seat at the table.
 *
 * **There is no "sitting out".** 1.2.0 to 1.2.2 had a flag for it with no
 * control anywhere in the app, and it was removed in 1.2.3. Games saved by
 * those versions still carry `sittingOut: false` on every seat, which nothing
 * reads. A player who leaves is unseated by starting a new game.
 */
export type DealerSeat = {
  playerId: string;
};

export type DealerSession = {
  seats: DealerSeat[];
  buttonIndex: number;
  /** The hand being dealt, or `null` between hands. */
  deal: Deal | null;
  /**
   * The hand that just finished, kept so the showdown stays on screen.
   *
   * Without this, the action that turns the river returns a table with nothing
   * on it — and the showdown is the one hand everybody wants to look at.
   */
  lastDeal: Deal | null;
  handsPlayed: number;
};

export const createDealerSession = ({
  players,
  buttonIndex = 0,
}: {
  players: readonly string[];
  buttonIndex?: number;
}): DealerSession => {
  if (players.length < 2) {
    throw new Error("a table needs at least 2 players");
  }
  if (players.length > MAX_SEATS) {
    throw new Error(`one deck seats at most ${MAX_SEATS} players`);
  }
  if (new Set(players).size !== players.length) {
    throw new Error("every seat needs its own id");
  }
  if (
    !Number.isInteger(buttonIndex) ||
    buttonIndex < 0 ||
    buttonIndex >= players.length
  ) {
    throw new Error("the button is not a seat");
  }
  return {
    seats: players.map((playerId) => ({ playerId })),
    buttonIndex,
    deal: null,
    lastDeal: null,
    handsPlayed: 0,
  };
};

/**
 * Deal the next hand.
 *
 * The button moves **between** hands rather than before the first, so "this
 * seat deals first" is expressible rather than only sayable as the seat before
 * it.
 */
export const dealNextHand = (
  session: DealerSession,
  { random }: { random: RandomSource },
): DealerSession => {
  if (session.deal && !isDealComplete(session.deal)) {
    throw new Error("finish the current hand first");
  }
  const { seats } = session;
  if (seats.length < 2) {
    throw new Error("not enough players are in to deal");
  }
  const buttonIndex =
    session.handsPlayed === 0
      ? session.buttonIndex
      : (session.buttonIndex + 1) % seats.length;

  return {
    ...session,
    buttonIndex,
    deal: startDeal({
      seats: seats.map((seat) => seat.playerId),
      buttonIndex,
      random,
    }),
    handsPlayed: session.handsPlayed + 1,
  };
};

/** Turn the next street of the hand in progress. */
export const nextStreet = (session: DealerSession): DealerSession => {
  if (!session.deal) throw new Error("no hand in progress");
  const deal = nextStreetOfDeal(session.deal);
  return isDealComplete(deal)
    ? { ...session, deal: null, lastDeal: deal }
    : { ...session, deal };
};

export const muck = (
  session: DealerSession,
  playerId: string,
): DealerSession =>
  session.deal
    ? { ...session, deal: muckDeal(session.deal, playerId) }
    : session;

export const unmuck = (
  session: DealerSession,
  playerId: string,
): DealerSession =>
  session.deal
    ? { ...session, deal: unmuckDeal(session.deal, playerId) }
    : session;

/** Whether there are still enough players to deal another hand. */
export const canDeal = (session: DealerSession): boolean =>
  session.seats.length >= 2 &&
  (session.deal === null || isDealComplete(session.deal));
