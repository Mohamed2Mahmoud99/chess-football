import { Router, type IRouter, type Request, type Response } from "express";
import crypto from "node:crypto";
import { storage } from "../storage.js";
import {
  isDemoMode,
  getPaymobToken,
  getPaymobIntegrationId,
  getPaymobIframeId,
  getPaymobHmacSecret,
  createDemoCheckoutSession,
} from "../paymobClient.js";

const router: IRouter = Router();

const PAYMOB_API = "https://accept.paymob.com/api";

function h(res: Response, code: number, data: any) {
  res.status(code).json(data);
}

/* ── Products ── */
router.get("/paymob/products", async (_req, res) => {
  try {
    const rows = await storage.listProductsWithPrices();
    const productsMap = new Map<string, any>();
    for (const row of rows as any[]) {
      if (!productsMap.has(row.product_id)) {
        productsMap.set(row.product_id, {
          id: row.product_id,
          name: row.product_name,
          description: row.product_description,
          prices: [],
        });
      }
      if (row.price_id) {
        productsMap.get(row.product_id).prices.push({
          id: row.price_id,
          unit_amount: row.unit_amount,
          currency: row.currency,
          recurring: row.recurring,
        });
      }
    }
    h(res, 200, { data: Array.from(productsMap.values()) });
  } catch (err: any) {
    h(res, 500, { error: err.message });
  }
});

/* ── Checkout ── */
router.post("/paymob/checkout", async (req, res) => {
  try {
    const { priceId, userId, email } = req.body as {
      priceId: string;
      userId: string;
      email?: string;
    };
    if (!priceId || !userId) {
      h(res, 400, { error: "priceId and userId are required" });
      return;
    }

    const forwardedHost = req.headers["x-forwarded-host"] as string | undefined;
    const host = req.headers.origin ?? (forwardedHost ? `${req.protocol}://${forwardedHost}` : `${req.protocol}://${req.get("host")}`);

    if (isDemoMode()) {
      const { url } = createDemoCheckoutSession(host, priceId, userId);
      h(res, 200, { url });
      return;
    }

    let user = await storage.getUser(userId);
    if (!user) {
      user = await storage.upsertUser(userId, email);
    }

    const token = await getPaymobToken();

    const price = await storage.getPrice(priceId);
    const amountCents = price?.unit_amount ?? 1000;

    const orderRes = await fetch(`${PAYMOB_API}/ecommerce/orders`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        auth_token: token,
        delivery_needed: "false",
        amount_cents: String(amountCents),
        currency: price?.currency ?? "EGP",
        items: [],
      }),
    });
    if (!orderRes.ok) {
      const errText = await orderRes.text();
      h(res, 500, { error: `Paymob order failed: ${orderRes.status} ${errText}` });
      return;
    }
    const orderData: any = await orderRes.json();

    const integrationId = getPaymobIntegrationId();
    const billingData = {
      apartment: "N/A",
      email: email ?? "player@chessfootball.app",
      floor: "N/A",
      first_name: "Chess",
      street: "N/A",
      building: "N/A",
      phone_number: "0000000000",
      shipping_method: "PKG",
      postal_code: "00000",
      city: "N/A",
      country: "EG",
      last_name: "Football Player",
      state: "N/A",
    };
    const pkRes = await fetch(`${PAYMOB_API}/acceptance/payment_keys`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        auth_token: token,
        amount_cents: String(amountCents),
        expiration: 36000,
        order_id: orderData.id,
        billing_data: billingData,
        currency: price?.currency ?? "EGP",
        integration_id: integrationId,
        lock_order_when_paid: "false",
      }),
    });
    if (!pkRes.ok) {
      const errText = await pkRes.text();
      h(res, 500, { error: `Paymob payment key failed: ${pkRes.status} ${errText}` });
      return;
    }
    const pkData: any = await pkRes.json();
    const paymentKey = pkData.token as string;

    const iframeId = getPaymobIframeId();
    const iframeUrl = `https://accept.paymob.com/api/acceptance/iframes/${iframeId}?payment_token=${paymentKey}`;

    await storage.savePendingPayment(paymentKey, userId, priceId);

    h(res, 200, { url: iframeUrl, paymentKey });
  } catch (err: any) {
    h(res, 500, { error: err.message });
  }
});

/* ── Transaction processed callback (webhook) ── */
router.post("/paymob/webhook", async (req, res) => {
  try {
    const hmacSecret = getPaymobHmacSecret();
    if (hmacSecret) {
      const receivedHmac = req.headers["hmac-signature"] as string;
      if (receivedHmac) {
        const calculated = crypto
          .createHmac("sha512", hmacSecret)
          .update(JSON.stringify(req.body))
          .digest("hex");
        if (calculated !== receivedHmac) {
          h(res, 400, { error: "Invalid HMAC" });
          return;
        }
      }
    }

    const body = req.body as any;
    const obj = body.obj;
    if (!obj) {
      h(res, 200, { received: true });
      return;
    }

    const success = obj.success === true;
    const paymentKey = obj.payment_key_claims?.payment_key || "";
    const orderId = obj.order_id;

    if (success && paymentKey) {
      const pending = await storage.consumePendingPayment(paymentKey);
      if (pending) {
        const subId = "paymob_sub_" + Math.random().toString(36).slice(2, 15);
        const now = new Date();
        const end = new Date(now);
        end.setMonth(end.getMonth() + 1);

        storage.saveSubscription({
          id: subId,
          user_id: pending.userId,
          status: "active",
          current_period_start: now.toISOString(),
          current_period_end: end.toISOString(),
          price_id: pending.priceId,
        });

        await storage.updateUserPaymobInfo(pending.userId, {
          paymobOrderId: String(orderId),
          paymobSubscriptionId: subId,
        });
      }
    }

    h(res, 200, { received: true });
  } catch (err: any) {
    h(res, 200, { received: true });
  }
});

/* ── Confirm demo checkout (called from redirect handler) ── */
router.post("/paymob/confirm", async (req, res) => {
  try {
    const { userId, priceId } = req.body as { userId: string; priceId: string };
    if (!userId || !priceId) {
      h(res, 400, { error: "userId and priceId are required" });
      return;
    }
    if (!isDemoMode()) {
      h(res, 400, { error: "Only available in demo mode" });
      return;
    }

    const subId = "paymob_sub_demo_" + Math.random().toString(36).slice(2, 15);
    const now = new Date();
    const end = new Date(now);
    end.setMonth(end.getMonth() + 1);

    storage.saveSubscription({
      id: subId,
      user_id: userId,
      status: "active",
      current_period_start: now.toISOString(),
      current_period_end: end.toISOString(),
      price_id: priceId,
    });

    await storage.updateUserPaymobInfo(userId, { paymobSubscriptionId: subId });
    h(res, 200, { success: true, subscriptionId: subId });
  } catch (err: any) {
    h(res, 500, { error: err.message });
  }
});

/* ── Subscription status ── */
router.get("/paymob/subscription-status", async (req, res) => {
  try {
    const userId = req.query.userId as string;
    if (!userId) {
      h(res, 400, { error: "userId query parameter is required" });
      return;
    }

    const sub = await storage.getActiveSubscriptionByUser(userId);
    if (!sub) {
      h(res, 200, { active: false, subscription: null });
      return;
    }

    h(res, 200, {
      active: sub.status === "active" || sub.status === "trialing",
      subscription: {
        id: sub.id,
        status: sub.status,
        current_period_start: sub.current_period_start,
        current_period_end: sub.current_period_end,
        price_id: sub.price_id,
      },
    });
  } catch (err: any) {
    h(res, 500, { error: err.message });
  }
});

export default router;
