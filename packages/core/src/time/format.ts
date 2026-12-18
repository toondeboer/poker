/** Format a number of seconds as MM:SS (zero-padded). */
export const formatTime = (seconds: number): string => {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins.toString().padStart(2, "0")}:${secs
    .toString()
    .padStart(2, "0")}`;
};

const MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
] as const;

/**
 * A day on this phone's calendar, as "3 Sep 2026".
 *
 * **Not `toLocaleDateString()`.** The app is in English, and that follows the
 * phone's region instead, so a Dutch phone would say "Joined 3-9-2026" and an
 * American one "Joined 9/3/2026": the same day on two phones, in two
 * orders. Hermes' date formatting on Android also differs from iOS. A spelled
 * month cannot be read the wrong way round.
 */
export const formatDay = (epochMs: number): string => {
  const date = new Date(epochMs);
  return `${date.getDate()} ${MONTHS[date.getMonth()]} ${date.getFullYear()}`;
};
