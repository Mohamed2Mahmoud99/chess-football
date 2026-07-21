import Stripe from "stripe";
import { StripeSync } from "stripe-replit-sync";
import { hasDb } from "@workspace/db";

// Whether we're in demo mode (no Postgres, no Stripe)
export function isDemoMode(): boolean {
  return !hasDb();
}

export async function getUncachableStripeClient(): Promise<Stripe> {
  const secretKey = process.env.STRIPE_SECRET_KEY;
  if (secretKey) {
    return new Stripe(secretKey);
  }
  throw new Error(
    "No Stripe credentials available. Set STRIPE_SECRET_KEY env var or use demo mode (no DATABASE_URL).",
  );
}

let _stripeSyncInstance: StripeSync | null = null;

export async function getStripeSync(): Promise<StripeSync> {
  if (_stripeSyncInstance) return _stripeSyncInstance;

  const databaseUrl = process.env.DATABASE_URL;
  const stripeSecretKey = process.env.STRIPE_SECRET_KEY;
  const stripeWebhookSecret = process.env.STRIPE_WEBHOOK_SECRET;

  if (!databaseUrl) {
    throw new Error(
      "StripeSync requires Postgres. Set DATABASE_URL or use demo mode.",
    );
  }
  if (!stripeSecretKey) {
    throw new Error(
      "StripeSync requires Stripe credentials. Set STRIPE_SECRET_KEY.",
    );
  }

  _stripeSyncInstance = new StripeSync({
    poolConfig: { connectionString: databaseUrl },
    stripeSecretKey,
    ...(stripeWebhookSecret ? { stripeWebhookSecret } : {}),
  });

  return _stripeSyncInstance;
}

// Demo mode checkout: simulates creating a checkout session
// Returns a fake URL that redirects back with ?checkout=success
export function createDemoCheckoutSession(
  host: string,
  priceId: string,
  userId: string,
): { url: string } {
  // Generate a fake session ID
  const sessionId = "cs_demo_" + Math.random().toString(36).slice(2, 15);
  // The redirect URL includes the session and userId so the success page can verify
  const successUrl = `${host}/?checkout=success&session_id=${sessionId}&user_id=${userId}&price_id=${priceId}`;
  return { url: successUrl };
}
