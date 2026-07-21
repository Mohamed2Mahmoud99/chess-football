import { hasDb } from "@workspace/db";

import { users } from "@workspace/db";
import { eq, sql } from "drizzle-orm";
import { db } from "@workspace/db";
import { localStorage } from "./local-storage.js";

export class Storage {
  async listProductsWithPrices(active = true) {
    if (!hasDb()) {
      const rows = localStorage.listProductsWithPrices();
      return rows.map((r) => ({
        product_id: r.product_id,
        product_name: r.product_name,
        product_description: r.product_description,
        product_active: r.product_active,
        product_metadata: r.product_metadata,
        price_id: r.price_id,
        unit_amount: r.unit_amount,
        currency: r.currency,
        recurring: r.recurring,
        price_active: r.price_active,
      }));
    }

    const result = await db.execute(
      sql`
        WITH paginated_products AS (
          SELECT id, name, description, metadata, active
          FROM stripe.products
          WHERE active = ${active}
          ORDER BY id
        )
        SELECT
          p.id as product_id,
          p.name as product_name,
          p.description as product_description,
          p.active as product_active,
          p.metadata as product_metadata,
          pr.id as price_id,
          pr.unit_amount,
          pr.currency,
          pr.recurring,
          pr.active as price_active
        FROM paginated_products p
        LEFT JOIN stripe.prices pr ON pr.product = p.id AND pr.active = true
        ORDER BY p.id, pr.unit_amount
      `
    );
    return result.rows;
  }

  async getProduct(productId: string) {
    if (!hasDb()) return null;

    const result = await db.execute(
      sql`SELECT * FROM stripe.products WHERE id = ${productId}`
    );
    return result.rows[0] || null;
  }

  async getPrice(priceId: string) {
    if (!hasDb()) return null;

    const result = await db.execute(
      sql`SELECT * FROM stripe.prices WHERE id = ${priceId}`
    );
    return result.rows[0] || null;
  }

  async getSubscription(subscriptionId: string) {
    if (!hasDb()) {
      return localStorage.getSubscription(subscriptionId) || null;
    }

    const result = await db.execute(
      sql`SELECT * FROM stripe.subscriptions WHERE id = ${subscriptionId}`
    );
    return result.rows[0] || null;
  }

  async getUser(id: string) {
    if (!hasDb()) {
      const u = localStorage.getUser(id);
      return u
        ? {
            id: u.id,
            email: u.email ?? null,
            stripeCustomerId: u.stripeCustomerId ?? null,
            stripeSubscriptionId: u.stripeSubscriptionId ?? null,
            paymobOrderId: u.paymobOrderId ?? null,
            paymobSubscriptionId: u.paymobSubscriptionId ?? null,
            createdAt: u.createdAt ? new Date(u.createdAt) : null,
          }
        : undefined;
    }

    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  }

  async upsertUser(id: string, email?: string) {
    if (!hasDb()) {
      const u = localStorage.upsertUser(id, email);
      return {
        id: u.id,
        email: u.email ?? null,
        stripeCustomerId: u.stripeCustomerId ?? null,
        stripeSubscriptionId: u.stripeSubscriptionId ?? null,
        paymobOrderId: u.paymobOrderId ?? null,
        paymobSubscriptionId: u.paymobSubscriptionId ?? null,
        createdAt: u.createdAt ? new Date(u.createdAt) : null,
      };
    }

    const [user] = await db
      .insert(users)
      .values({ id, email })
      .onConflictDoUpdate({ target: users.id, set: { email } })
      .returning();
    return user;
  }

  async updateUserStripeInfo(
    userId: string,
    stripeInfo: { stripeCustomerId?: string; stripeSubscriptionId?: string },
  ) {
    if (!hasDb()) {
      const u = localStorage.updateUserStripeInfo(userId, stripeInfo);
      return u
        ? {
            id: u.id,
            email: u.email ?? null,
            stripeCustomerId: u.stripeCustomerId ?? null,
            stripeSubscriptionId: u.stripeSubscriptionId ?? null,
            paymobOrderId: u.paymobOrderId ?? null,
            paymobSubscriptionId: u.paymobSubscriptionId ?? null,
            createdAt: u.createdAt ? new Date(u.createdAt) : null,
          }
        : undefined;
    }

    const [user] = await db
      .update(users)
      .set(stripeInfo)
      .where(eq(users.id, userId))
      .returning();
    return user;
  }

  async updateUserPaymobInfo(
    userId: string,
    info: { paymobOrderId?: string; paymobSubscriptionId?: string },
  ) {
    if (!hasDb()) {
      return localStorage.updateUserStripeInfo(userId, info);
    }
    const [user] = await db
      .update(users)
      .set(info)
      .where(eq(users.id, userId))
      .returning();
    return user;
  }

  // ─── Pending payments (Paymob webhook bridge) ───
  savePendingPayment(paymentKey: string, userId: string, priceId: string) {
    return localStorage.savePendingPayment(paymentKey, userId, priceId);
  }

  consumePendingPayment(paymentKey: string) {
    return localStorage.consumePendingPayment(paymentKey);
  }

  // ─── Local-only helpers ───
  getActiveSubscriptionByUser(userId: string) {
    return localStorage.getActiveSubscriptionByUser(userId);
  }

  saveSubscription(sub: {
    id: string;
    user_id: string;
    status: string;
    current_period_start: string;
    current_period_end: string;
    price_id: string;
  }) {
    localStorage.saveSubscription(sub);
  }
}

export const storage = new Storage();
