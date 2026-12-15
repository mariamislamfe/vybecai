/*
 * Runs once when the server starts. Fail fast with a clear message instead of
 * a 500 on the first sign-in when production config is missing.
 */
export function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs" || process.env.NODE_ENV !== "production") return;
  const secret = process.env.SESSION_SECRET ?? "";
  if (secret.length < 32) {
    throw new Error(
      "SESSION_SECRET is missing or shorter than 32 characters. Set it in the server environment " +
        "(e.g. `openssl rand -base64 48`). See .env.example.",
    );
  }
}
