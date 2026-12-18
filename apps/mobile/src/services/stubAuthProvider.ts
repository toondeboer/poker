// src/services/stubAuthProvider.ts
import type { Account, AuthProvider, SignUpResult } from "@poker/core";
import { asyncStorageAdapter } from "@/src/services/storageAdapter";
import { generateId } from "@/src/utils/id";

const STORAGE_KEY = "stub_account";

/**
 * App-owned keys a recovery reset clears, beside the ones `@poker/core` names.
 *
 * Storage this app writes itself does not appear in core's accounting, and a
 * key left out of both is a key a recovery cannot recover — so anything added
 * here goes in this list at the same time.
 */
export const RECOVERABLE_APP_KEYS: readonly string[] = [STORAGE_KEY];

/**
 * A stand-in for a real identity provider, for developing the screens against.
 *
 * **This signs nobody up.** It records an email on this device and hands back
 * an id; there is no server, no verification, no password stored and nothing
 * checked. Any password of a legal length signs any address in, and the same
 * address on another phone is a different person entirely.
 *
 * **Only used by a build with no backend** (`backendConfig === null`); every
 * build with one talks to Cognito through `cognitoAuthProvider`, behind the
 * same {@link AuthProvider} seam. In such a build `accountsAreReal` is false,
 * so Settings shows no Account row at all (`AccountCard`) — a sign-up form that
 * signs nobody up is worse than none — and the screen is reachable only by
 * deep link.
 */
export const stubAuthProvider: AuthProvider = {
  async currentAccount(): Promise<Account | null> {
    const raw = await asyncStorageAdapter.getItem(STORAGE_KEY);
    if (!raw) return null;
    try {
      const parsed: unknown = JSON.parse(raw);
      if (
        typeof parsed === "object" &&
        parsed !== null &&
        typeof (parsed as Account).id === "string" &&
        typeof (parsed as Account).email === "string"
      ) {
        return parsed as Account;
      }
      return null;
    } catch {
      return null;
    }
  },

  async signUp(email: string): Promise<SignUpResult> {
    const account: Account = { id: generateId(), email: email.trim() };
    await asyncStorageAdapter.setItem(STORAGE_KEY, JSON.stringify(account));
    // No address is verified here because none is sent anywhere, so the stub
    // answers the confirmation question with "already done". A real provider
    // says `needs-confirmation`, and the screen handles both.
    return { status: "signed-in", account };
  },

  async confirmSignUp(): Promise<void> {
    // Nothing to confirm: nothing was ever emailed.
  },

  async resendCode(): Promise<void> {
    // As above. Silently doing nothing is right here and would be a bug in a
    // real provider, which is why the interface makes every provider answer.
  },

  async requestPasswordReset(): Promise<void> {
    // No password is kept here, so there is none to reset and no code to send.
  },

  async confirmPasswordReset(): Promise<void> {
    // As above: `signIn` accepts any password, so any new one "works".
  },

  /**
   * There is no provider to federate with, and pretending otherwise would make
   * the account screen look tested when it is not.
   *
   * The real one exchanges a code the hosted UI handed back; a stub with no
   * hosted UI has no code and cannot invent one that would mean anything. So
   * it refuses, the same way it refuses anything else it cannot honestly do.
   */
  async signInWithProvider(): Promise<Account> {
    throw new Error("signing in with a provider needs a real backend");
  },

  async signIn(email: string): Promise<Account> {
    // No password check, because there is nothing to check it against. A real
    // provider rejects here; this one cannot, and pretending otherwise would
    // make the screens look tested when they are not.
    const existing = await stubAuthProvider.currentAccount();
    if (existing && existing.email === email.trim()) return existing;
    const created = await stubAuthProvider.signUp(email, "");
    if (created.status !== "signed-in") throw new Error("unreachable");
    return created.account;
  },

  async signOut(): Promise<void> {
    await asyncStorageAdapter.multiRemove([STORAGE_KEY]);
  },

  async deleteAccount(): Promise<void> {
    await asyncStorageAdapter.multiRemove([STORAGE_KEY]);
  },
};
