import "server-only";
import crypto from "node:crypto";
import { authConfig } from "./config";

// Google sign-in with OpenID Connect (authorization code + PKCE). No SDK needed.
/** Holds state, nonce and the PKCE verifier between the redirect and the callback (10 minutes). */
export const GOOGLE_FLOW_COOKIE = "camper_google";
export const GOOGLE_REDIRECT_PATH = "/api/auth/google/callback";
const redirectUri = () => authConfig.appUrl + GOOGLE_REDIRECT_PATH;

export interface GoogleProfile {
  sub: string;
  email?: string;
  emailVerified: boolean;
  name?: string;
  picture?: string;
}

export interface GoogleFlow {
  state: string;
  nonce: string;
  verifier: string;
}

export function newGoogleFlow(): GoogleFlow {
  const r = () => crypto.randomBytes(32).toString("base64url");
  return { state: r(), nonce: r(), verifier: r() };
}

export function googleAuthUrl(flow: GoogleFlow): string {
  const challenge = crypto.createHash("sha256").update(flow.verifier).digest("base64url");
  const q = new URLSearchParams({
    client_id: authConfig.google.clientId!,
    redirect_uri: redirectUri(),
    response_type: "code",
    scope: "openid email profile",
    state: flow.state,
    nonce: flow.nonce,
    code_challenge: challenge,
    code_challenge_method: "S256",
    prompt: "select_account",
  });
  return `https://accounts.google.com/o/oauth2/v2/auth?${q}`;
}

/**
 * Swaps the code for tokens. The ID token comes straight from Google's token endpoint over TLS,
 * so (per OpenID Connect Core 3.1.3.7) we check its claims without fetching Google's signing keys.
 */
export async function exchangeGoogleCode(code: string, flow: GoogleFlow): Promise<GoogleProfile> {
  const res = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      code,
      client_id: authConfig.google.clientId!,
      client_secret: authConfig.google.clientSecret!,
      redirect_uri: redirectUri(),
      grant_type: "authorization_code",
      code_verifier: flow.verifier,
    }),
  });
  if (!res.ok) throw new Error(`Google token exchange failed (${res.status}): ${await res.text()}`);
  const { id_token } = (await res.json()) as { id_token?: string };
  if (!id_token) throw new Error("Google returned no ID token");

  const claims = JSON.parse(Buffer.from(id_token.split(".")[1], "base64url").toString()) as Record<string, unknown>;
  if (claims.aud !== authConfig.google.clientId) throw new Error("ID token audience mismatch");
  if (claims.iss !== "https://accounts.google.com" && claims.iss !== "accounts.google.com") throw new Error("ID token issuer mismatch");
  if (typeof claims.exp !== "number" || claims.exp * 1000 < Date.now()) throw new Error("ID token expired");
  if (claims.nonce !== flow.nonce) throw new Error("ID token nonce mismatch");

  return {
    sub: String(claims.sub),
    email: typeof claims.email === "string" ? claims.email.toLowerCase() : undefined,
    emailVerified: claims.email_verified === true,
    name: typeof claims.name === "string" ? claims.name : undefined,
    picture: typeof claims.picture === "string" ? claims.picture : undefined,
  };
}
