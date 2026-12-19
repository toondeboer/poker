// src/app/join/[token].tsx
import { JoinBoardScreen } from "@/src/components/leaderboard/JoinBoardScreen";

/**
 * Where a board invite lands.
 *
 * Shared links are `https://…/join#<token>`; `+native-intent.tsx` rewrites them
 * to this route. `pokerkit://join/<token>`, which the website's "open in the
 * app" button uses, arrives here as it is.
 */
export default function JoinRoute() {
  return <JoinBoardScreen />;
}
