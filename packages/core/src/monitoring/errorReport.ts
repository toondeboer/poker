/**
 * What an error report may contain when it leaves the phone.
 *
 * The privacy policy promises that a report holds no account, email address,
 * player name or board content, so these are allow-lists: something new is left
 * out until somebody adds it here. Keep the policy's "Crash reports" section in
 * step with this file.
 */

interface Crumb {
  category?: string;
  message?: string;
  data?: Record<string, unknown>;
}

interface Report {
  message?: string;
  transaction?: string;
  exception?: { values?: { value?: string }[] };
  breadcrumbs?: Crumb[];
  contexts?: Record<string, Record<string, unknown> | undefined>;
  tags?: Record<string, unknown>;
  user?: unknown;
  extra?: unknown;
  request?: unknown;
  server_name?: unknown;
}

/**
 * The steps before an error that may be sent: server calls, plus the two kinds
 * the app records itself. Not taps or console lines, which can hold names.
 */
export const LOG_CRUMB = "app.log";
export const SCREEN_CRUMB = "app.screen";
const KEPT_CRUMBS = new Set(["fetch", "xhr", LOG_CRUMB, SCREEN_CRUMB]);
const KEPT_CRUMB_DATA = ["method", "status_code", "url"];

/** Placeholder instead of the phone's address, so no location is derived. */
const NO_ADDRESS = "0.0.0.0";

/**
 * Cuts everything after `?` or `#` in each link: sign-in redirects carry codes
 * there.
 *
 * **A loop over words, not one regular expression.** The pattern this replaced,
 * `scheme://path[?#]rest`, backtracked on a long run of `a://a://…` and could
 * stall the app while it was writing a crash report (CodeQL
 * js/polynomial-redos). Splitting on whitespace and quotes first is linear, and
 * so is everything done to each word.
 */
const withoutLinkQueries = (text: string): string =>
  text
    .split(/(\s+|["'])/)
    .map((word) => {
      const scheme = word.indexOf("://");
      if (scheme < 1 || !/[a-z0-9+.-]/i.test(word[scheme - 1])) return word;
      const query = word.slice(scheme + 3).search(/[?#]/);
      return query === -1 ? word : word.slice(0, scheme + 3 + query);
    })
    .join("");

/**
 * `[id]` for a word that looks like an id or a token: at least 12 characters,
 * with letters and digits both, once the `-` and `_` at its ends are set aside.
 * Those ends are kept, so `-abc…123-` stays recognisably dashed.
 */
const scrubId = (word: string): string => {
  let start = 0;
  let end = word.length;
  while (start < end && "-_".includes(word[start])) start += 1;
  while (end > start && "-_".includes(word[end - 1])) end -= 1;
  const core = word.slice(start, end);
  return core.length >= 12 && /\d/.test(core) && /[a-z]/i.test(core)
    ? `${word.slice(0, start)}[id]${word.slice(end)}`
    : word;
};

/** Removes addresses, codes and ids from a piece of text. */
export const scrubText = (text: string): string =>
  withoutLinkQueries(text)
    // Starts only where a word does: without the look-behind it retried from
    // every character of a long run with no @ in it, which took seconds.
    .replace(
      /(?<![^\s"'<>(),;:/=])[^\s"'<>(),;:/=]+@[^\s"'<>(),;:/]+/g,
      "[email]",
    )
    .replace(/ExponentPushToken\[[^\]]*\]/g, "[token]")
    // Invite links and API paths. An invite code gives access to a whole board.
    .replace(
      /\b(join|invites|groups|members|players|games|sessions)(\/|%2F)[^/?#\s"'%&]+/gi,
      "$1$2[id]",
    )
    // Ids and tokens anywhere else: long, with both letters and digits. One
    // pass over words and a check on each: the single pattern this replaced
    // looked ahead from every word boundary and took seconds on `a-a-a-…`.
    .replace(/[\w-]+/g, scrubId);

/** A recorded step without private data, or null when its kind isn't sent. */
export function scrubCrumb<T extends Crumb>(crumb: T): T | null {
  if (!crumb.category || !KEPT_CRUMBS.has(crumb.category)) return null;
  const clean = { ...crumb };
  if (crumb.message !== undefined) clean.message = scrubText(crumb.message);
  if (crumb.data !== undefined) {
    const data: Record<string, unknown> = {};
    for (const key of KEPT_CRUMB_DATA) {
      const value = crumb.data[key];
      if (typeof value === "string") data[key] = scrubText(value);
      else if (typeof value === "number") data[key] = value;
    }
    clean.data = data;
  }
  return clean;
}

/** A report without private data. Its steps are cleaned again on the way out. */
export function scrubReport<T extends Report>(report: T): T {
  const clean = { ...report };
  delete clean.extra;
  delete clean.request;
  delete clean.server_name;
  clean.user = { ip_address: NO_ADDRESS };
  if (report.message !== undefined) clean.message = scrubText(report.message);
  if (report.transaction !== undefined) {
    clean.transaction = scrubText(report.transaction);
  }
  if (report.exception) {
    clean.exception = {
      ...report.exception,
      values: report.exception.values?.map((value) =>
        value.value === undefined
          ? value
          : { ...value, value: scrubText(value.value) },
      ),
    };
  }
  if (report.breadcrumbs) {
    clean.breadcrumbs = report.breadcrumbs
      .map(scrubCrumb)
      .filter((crumb) => crumb !== null);
  }
  if (report.tags) {
    clean.tags = Object.fromEntries(
      Object.entries(report.tags).map(([key, value]) => [
        key,
        typeof value === "string" ? scrubText(value) : value,
      ]),
    );
  }
  // People name their phone after themselves.
  if (report.contexts?.device) {
    const device = { ...report.contexts.device };
    delete device.name;
    clean.contexts = { ...report.contexts, device };
  }
  return clean;
}

/**
 * Turns the arguments of a log call into something that may be sent.
 *
 * Only the first text (written in the code), numbers, and an error object
 * survive. Other text and objects are dropped, because a later call could pass a
 * player's name or a whole game without anybody thinking of this file.
 */
export function describeLog(args: readonly unknown[]): {
  message: string;
  error?: Error;
} {
  const [first, ...rest] = args;
  const parts = [
    typeof first === "string" ? first.replace(/:\s*$/, "") : "Unnamed log line",
    ...rest
      .filter((arg) => typeof arg === "number" || typeof arg === "boolean")
      .map(String),
  ];
  const error = args.find((arg): arg is Error => arg instanceof Error);
  return {
    message: scrubText(parts.join(" ")),
    ...(error && { error }),
  };
}
