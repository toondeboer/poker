/**
 * Accounts, and the seam an implementation plugs into.
 *
 * `@poker/core` describes what an account *is* and what can be asked of one; it
 * never talks to a server, exactly as `EntitlementProvider` never talks to a
 * store. The app supplies the implementation — a development stub today, and
 * Cognito once the backend is deployed — so nothing above this layer has to
 * change when that swap happens.
 *
 * **An account is not a player.** A player is a name on somebody's leaderboard
 * and most of them will never sign in; an account is optional identity that
 * *attaches* to one. See `leaderboard/groups.ts`, where that decision is
 * argued in full — this module exists to give the thing being attached a
 * shape.
 */

export type Account = {
  /** Stable id. Whatever the identity provider calls its subject. */
  id: string;
  email: string;
};

/** Why an email or password was refused, before anything is sent anywhere. */
export type CredentialError =
  "email-empty" | "email-malformed" | "password-too-short";

/**
 * The shortest password worth allowing.
 *
 * Ten rather than the more common eight: this is checked locally so the number
 * has to match whatever the identity provider enforces, and a rejection that
 * only arrives from the server after a round trip is a worse experience than a
 * slightly longer minimum.
 */
export const MIN_PASSWORD_LENGTH = 10;

/**
 * Is this an email address?
 *
 * Deliberately permissive. The only address that matters is one that can
 * receive a verification message, and no pattern decides that — so this rules
 * out what is obviously not an address (no `@`, nothing before or after it,
 * whitespace, no dot in the domain) and lets the verification email be the
 * real test. Tightening it further only ever rejects somebody's genuine,
 * unusual address.
 */
export const isValidEmail = (email: string): boolean => {
  const trimmed = email.trim();
  if (trimmed.length === 0 || /\s/.test(trimmed)) return false;
  const at = trimmed.indexOf("@");
  if (at <= 0 || at !== trimmed.lastIndexOf("@")) return false;
  const domain = trimmed.slice(at + 1);
  if (domain.length === 0) return false;
  const dot = domain.indexOf(".");
  return dot > 0 && dot < domain.length - 1;
};

/**
 * Check credentials before they leave the device.
 *
 * `requireStrongPassword` is for **sign-up only**. Applying the length rule to
 * sign-in locks out anybody whose existing password is shorter than whatever
 * the minimum happens to be today — refused locally, with a message about
 * length, and no request ever made. A password policy governs the password
 * being *created*; the one being *presented* is only checked by the server
 * that holds it.
 */
export const validateCredentials = (
  email: string,
  password: string,
  { requireStrongPassword = true }: { requireStrongPassword?: boolean } = {},
): CredentialError | null => {
  if (email.trim().length === 0) return "email-empty";
  if (!isValidEmail(email)) return "email-malformed";
  if (password.length === 0) return "password-too-short";
  if (requireStrongPassword && password.length < MIN_PASSWORD_LENGTH) {
    return "password-too-short";
  }
  return null;
};

/**
 * What an account implementation has to be able to do.
 *
 * `deleteAccount` is not optional and not a convenience: App Store guideline
 * 5.1.1(v) requires an app that lets people create an account to let them
 * delete it from inside the app. An implementation that cannot is not
 * shippable.
 */
export interface AuthProvider {
  /** The account this device is signed in as, or `null`. */
  currentAccount(): Promise<Account | null>;
  /**
   * Create an account. **Does not necessarily sign anybody in** — see
   * {@link SignUpResult}.
   */
  signUp(email: string, password: string): Promise<SignUpResult>;
  signIn(email: string, password: string): Promise<Account>;
  /**
   * Hand back the code that was emailed.
   *
   * Required rather than optional, so that every provider has to answer the
   * question "how does somebody prove they own this address?" — a provider
   * that needs no proof resolves immediately and says so.
   */
  confirmSignUp(email: string, code: string): Promise<void>;
  /** Send the code again, for the one that never arrived. */
  resendCode(email: string): Promise<void>;
  /**
   * Email a code for setting a new password. Resolves the same way whether or
   * not the address has an account, so the screen cannot say which it was.
   */
  requestPasswordReset(email: string): Promise<void>;
  /** Set a new password with the emailed code. Does not sign anybody in. */
  confirmPasswordReset(
    email: string,
    code: string,
    newPassword: string,
  ): Promise<void>;
  /**
   * Sign in through Apple or Google, given a code the hosted UI handed back.
   *
   * **One method on this interface rather than a path beside it.** Everything
   * above `AuthProvider` — the screens, the context, the outbox that waits for
   * a session — asks only whether there is an account. A second seam would
   * make every one of those care *how* somebody signed in, and the answer is
   * that they should not: a federated account and a password account are the
   * same account, by design (see the linking trigger in `apps/infra`).
   *
   * The code, the verifier and the redirect come from the caller because
   * opening a browser is a platform concern; this package has no way to do it
   * and no business knowing it happened.
   */
  signInWithProvider(params: {
    code: string;
    codeVerifier: string;
  }): Promise<Account>;
  signOut(): Promise<void>;
  /** Delete the account and everything the server holds for it. */
  deleteAccount(): Promise<void>;
}

/**
 * What happened when somebody signed up.
 *
 * A union rather than an `Account`, because the two outcomes are genuinely
 * different and collapsing them produces one specific bug: an account is
 * created, the screen says "welcome", and nothing is signed in — because the
 * provider is still waiting for a code from an email. Cognito behaves exactly
 * this way, and a return type of `Account` gives a caller no way to notice.
 */
export type SignUpResult =
  | { status: "signed-in"; account: Account }
  | { status: "needs-confirmation"; email: string };
