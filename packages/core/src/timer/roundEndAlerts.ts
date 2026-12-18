/**
 * iOS cannot ring for as long as it likes, so the end of a round is scheduled
 * ahead of time as a series of notifications, a few seconds apart. The first is
 * due the moment the round ends, the rest repeat it.
 */
export interface ScheduledRoundEndAlert {
  id: string;
  /** Place in the series, counting from 1. Undefined for any other notification. */
  sequenceNumber?: number;
}

/**
 * Which scheduled alerts to cancel when the player opens the app: none while the
 * round is still running, and every one that is left once it has ended.
 *
 * Read from the series itself rather than from the timer, because a cold launch
 * asks before the timer has been loaded. The first alert still waiting means the
 * round has not ended. Once that one has gone off, the rest are only repeating
 * it to somebody who is now looking at the app.
 */
export function alertsToCancelOnReturn(
  scheduled: readonly ScheduledRoundEndAlert[],
): string[] {
  const series = scheduled.filter(
    (alert) => alert.sequenceNumber !== undefined,
  );
  const roundStillRunning = series.some((alert) => alert.sequenceNumber === 1);
  return roundStillRunning ? [] : series.map((alert) => alert.id);
}
