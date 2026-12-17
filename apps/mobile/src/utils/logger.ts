// src/utils/logger.ts
//
// Thin wrapper around `console`. React Native's `__DEV__` global is `true` in
// dev builds and `false` in release builds, so gating here keeps diagnostic
// logging out of shipped apps without sprinkling `if (__DEV__)` at every call
// site. Import this instead of using `console` directly in app code.
//
// In a release build `error` sends an error report, and `warn` becomes a step in
// the next one. So `error` is for something wrong in the app; use `warn` for
// what ordinary use causes, such as no network or a permission that was refused.
// Of what is passed, only the first text, numbers and an Error are ever sent.

import { recordWarning, reportError } from "@/src/services/crashReporting";

type LogMethod = (...args: unknown[]) => void;

const noop: LogMethod = () => {};

export const logger: {
  log: LogMethod;
  info: LogMethod;
  warn: LogMethod;
  error: LogMethod;
  debug: LogMethod;
} = __DEV__
  ? {
      log: (...args) => console.log(...args),
      info: (...args) => console.info(...args),
      warn: (...args) => console.warn(...args),
      error: (...args) => console.error(...args),
      debug: (...args) => console.debug(...args),
    }
  : {
      log: noop,
      info: noop,
      warn: (...args) => recordWarning(args),
      error: (...args) => reportError(args),
      debug: noop,
    };
