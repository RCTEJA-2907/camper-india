import "server-only";

// Everything sign-in needs from the environment. Missing provider keys switch that provider to a
// mock in development; in production they are required (see .env.example).
const env = (k: string) => process.env[k]?.trim() || undefined;

export const isProd = process.env.NODE_ENV === "production";

export const authConfig = {
  /** Public URL of the app, used to build the Google redirect URI. */
  appUrl: (env("APP_URL") ?? "http://localhost:3000").replace(/\/$/, ""),
  /** Signs the short-lived sign-up and OAuth cookies and peppers OTP hashes. */
  secret: env("AUTH_SECRET") ?? (isProd ? "" : "dev-only-secret-change-me"),
  google: {
    clientId: env("GOOGLE_CLIENT_ID"),
    clientSecret: env("GOOGLE_CLIENT_SECRET"),
  },
  whatsapp: {
    accessToken: env("WHATSAPP_ACCESS_TOKEN"),
    phoneNumberId: env("WHATSAPP_PHONE_NUMBER_ID"),
    template: env("WHATSAPP_OTP_TEMPLATE") ?? "login_otp",
    language: env("WHATSAPP_TEMPLATE_LANG") ?? "en",
    apiVersion: env("WHATSAPP_API_VERSION") ?? "v21.0",
  },
  /** One-click demo accounts on /login. On by default in development, off in production. */
  demoLogin: env("DEMO_LOGIN") ? env("DEMO_LOGIN") === "1" : !isProd,
};

export const googleMode = (): "live" | "mock" | "off" =>
  authConfig.google.clientId && authConfig.google.clientSecret ? "live" : isProd ? "off" : "mock";

export const whatsappMode = (): "live" | "mock" | "off" =>
  authConfig.whatsapp.accessToken && authConfig.whatsapp.phoneNumberId ? "live" : isProd ? "off" : "mock";

export function requireSecret(): string {
  if (!authConfig.secret) throw new Error("AUTH_SECRET is not set. Generate one with: openssl rand -base64 32");
  return authConfig.secret;
}
