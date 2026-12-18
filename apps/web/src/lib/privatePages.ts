/**
 * Pages that load no third-party script at all: no analytics, no AdSense, no
 * Ko-fi, and so no consent banner either.
 *
 * **`/join` carries a board's invite code after the `#`.** The browser never
 * sends that part to this server, but any script on the page can read it from
 * `location.hash`, and an invite code never expires: whoever has it can join
 * the board for good. So the page that reads it runs nothing it did not ship.
 */
export const PRIVATE_PAGES: readonly string[] = ["/join"];

export const isPrivatePage = (pathname: string | null): boolean =>
  pathname !== null && PRIVATE_PAGES.includes(pathname.replace(/\/+$/, ""));
