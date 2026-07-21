const PAYMOB_API = "https://accept.paymob.com/api";

export function isDemoMode(): boolean {
  return !process.env.PAYMOB_API_KEY;
}

export async function getPaymobToken(): Promise<string> {
  const apiKey = process.env.PAYMOB_API_KEY;
  if (!apiKey) throw new Error("PAYMOB_API_KEY not set");
  const res = await fetch(`${PAYMOB_API}/auth/tokens`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ api_key: apiKey }),
  });
  if (!res.ok) throw new Error(`Paymob auth failed: ${res.status}`);
  const data: any = await res.json();
  return data.token as string;
}

export function getPaymobIntegrationId(): number {
  const id = process.env.PAYMOB_INTEGRATION_ID;
  if (!id) throw new Error("PAYMOB_INTEGRATION_ID not set");
  return Number(id);
}

export function getPaymobIframeId(): number {
  const id = process.env.PAYMOB_IFRAME_ID;
  if (!id) throw new Error("PAYMOB_IFRAME_ID not set");
  return Number(id);
}

export function getPaymobHmacSecret(): string {
  return process.env.PAYMOB_HMAC || "";
}

// Demo mode checkout: returns a fake URL simulating Paymob iframe return
export function createDemoCheckoutSession(
  host: string,
  priceId: string,
  userId: string,
): { url: string; paymentKey: string } {
  const paymentKey = "pk_demo_" + Math.random().toString(36).slice(2, 15);
  const url = `${host}/?checkout=success&payment_key=${paymentKey}&user_id=${userId}&price_id=${priceId}`;
  return { url, paymentKey };
}
