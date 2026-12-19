// src/app/+native-intent.tsx
import { INVITE_PATH, tokenFromUrl } from "@poker/core";

/**
 * Turns a board invite into the join screen, whatever shape it arrived in.
 *
 * **Invites are `https://poker-timer.toondeboer.com/join#<code>`**, and the
 * phone opens the app for them (universal links on iOS, App Links on Android).
 * expo-router would route that to `/join`, which has no screen: the code is
 * after the `#`, where routing does not look. So it is rewritten here to
 * `/join/<code>`, the route `pokerkit://join/<code>` always used.
 *
 * Everything that is not an invite passes through untouched, including
 * `pokerkit://auth`, where the sign-in page sends the browser back.
 */
export function redirectSystemPath({
  path,
}: {
  path: string | null;
  initial: boolean;
}): string | null {
  if (!path) return path;
  const token = tokenFromUrl(path);
  return token ? `/${INVITE_PATH}/${token}` : path;
}
