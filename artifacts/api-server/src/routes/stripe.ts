import { Router, type IRouter } from "express";
import { storage } from "../storage.js";
import { stripeService } from "../stripeService.js";
import { isDemoMode, createDemoCheckoutSession } from "../stripeClient.js";

const router: IRouter = Router();

router.get("/stripe/products", async (_req, res) => {
  try {
    const rows = await storage.listProductsWithPrices();
    if (isDemoMode()) {
      // Local storage returns flat rows, group them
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
      return res.json({ data: Array.from(productsMap.values()) });
    }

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
    res.json({ data: Array.from(productsMap.values()) });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

router.post("/stripe/checkout", async (req, res) => {
  try {
    const { priceId, userId, email } = req.body as {
      priceId: string;
      userId: string;
      email?: string;
    };
    if (!priceId || !userId) {
      return res.status(400).json({ error: "priceId and userId are required" });
    }

    let user = await storage.getUser(userId);
    if (!user) {
      user = await storage.upsertUser(userId, email);
    }

    const forwardedHost = req.headers["x-forwarded-host"] as string | undefined;
    const host = req.headers.origin ?? (forwardedHost ? `${req.protocol}://${forwardedHost}` : `${req.protocol}://${req.get("host")}`);

    // Demo mode: simulate checkout without Stripe
    if (isDemoMode()) {
      const { url } = createDemoCheckoutSession(host, priceId, userId);
      return res.json({ url });
    }

    // Real Stripe mode
    let customerId = user.stripeCustomerId;
    if (!customerId) {
      const customer = await stripeService.createCustomer(email ?? userId, userId);
      await storage.updateUserStripeInfo(userId, { stripeCustomerId: customer.id });
      customerId = customer.id;
    }

    const session = await stripeService.createCheckoutSession(
      customerId,
      priceId,
      `${host}/?checkout=success`,
      `${host}/?checkout=cancel`,
    );

    res.json({ url: session.url });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

router.post("/stripe/portal", async (req, res) => {
  try {
    const { userId } = req.body as { userId: string };
    if (!userId) return res.status(400).json({ error: "userId is required" });

    const user = await storage.getUser(userId);
    if (!user?.stripeCustomerId) {
      return res.status(404).json({ error: "No Stripe customer found" });
    }

    const forwardedHost = req.headers["x-forwarded-host"] as string | undefined;
    const host = req.headers.origin ?? (forwardedHost ? `${req.protocol}://${forwardedHost}` : `${req.protocol}://${req.get("host")}`);
    const portal = await stripeService.createPortalSession(user.stripeCustomerId, host);
    res.json({ url: portal.url });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Check subscription status for a user
router.get("/stripe/subscription-status", async (req, res) => {
  try {
    const userId = req.query.userId as string;
    if (!userId) {
      return res.status(400).json({ error: "userId query parameter is required" });
    }

    const sub = await stripeService.getSubscriptionStatus(userId);

    if (!sub) {
      return res.json({ active: false, subscription: null });
    }

    if (isDemoMode()) {
      return res.json({
        active: sub.status === "active" || sub.status === "trialing",
        subscription: {
          id: sub.id,
          status: sub.status,
          current_period_start: sub.current_period_start,
          current_period_end: sub.current_period_end,
          price_id: sub.price_id,
        },
      });
    }

    // Real Stripe subscription
    return res.json({
      active: sub.status === "active" || sub.status === "trialing" || sub.status === "complete",
      subscription: {
        id: sub.id,
        status: sub.status,
        current_period_start: sub.current_period_start,
        current_period_end: sub.current_period_end,
      },
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Demo: confirm checkout after redirect (called from query params handler)
router.post("/stripe/confirm", async (req, res) => {
  try {
    const { userId, priceId } = req.body as {
      userId: string;
      priceId: string;
    };
    if (!userId || !priceId) {
      return res.status(400).json({ error: "userId and priceId are required" });
    }

    if (!isDemoMode()) {
      return res.status(400).json({ error: "Only available in demo mode" });
    }

    const subId = "sub_demo_" + Math.random().toString(36).slice(2, 15);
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

    await storage.updateUserStripeInfo(userId, { stripeSubscriptionId: subId });

    res.json({ success: true, subscriptionId: subId });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
