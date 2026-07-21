import { mkdirSync, readFileSync, writeFileSync, existsSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";

const DATA_DIR = join(tmpdir(), "chess-football-data");
const USERS_FILE = join(DATA_DIR, "users.json");
const PRODUCTS_FILE = join(DATA_DIR, "products.json");
const SUBSCRIPTIONS_FILE = join(DATA_DIR, "subscriptions.json");
const PENDING_PAYMENTS_FILE = join(DATA_DIR, "pending-payments.json");

interface LocalUser {
  id: string;
  email?: string;
  stripeCustomerId?: string;
  stripeSubscriptionId?: string;
  paymobOrderId?: string;
  paymobSubscriptionId?: string;
  createdAt: string;
}

interface PendingPayment {
  paymentKey: string;
  userId: string;
  priceId: string;
  createdAt: string;
}

interface LocalProduct {
  product_id: string;
  product_name: string;
  product_description: string;
  product_active: boolean;
  product_metadata: Record<string, string>;
  price_id: string;
  unit_amount: number;
  currency: string;
  recurring: { interval: string } | null;
  price_active: boolean;
}

interface LocalSubscription {
  id: string;
  user_id: string;
  status: string;
  current_period_start: string;
  current_period_end: string;
  price_id: string;
}

function ensureDir() {
  if (!existsSync(DATA_DIR)) {
    mkdirSync(DATA_DIR, { recursive: true });
  }
}

function readJSON<T>(file: string, fallback: T): T {
  try {
    if (existsSync(file)) {
      return JSON.parse(readFileSync(file, "utf-8"));
    }
  } catch {}
  return fallback;
}

function writeJSON<T>(file: string, data: T) {
  ensureDir();
  writeFileSync(file, JSON.stringify(data, null, 2));
}

export class LocalStorage {
  // ─── Users ───
  getUser(id: string): LocalUser | undefined {
    const users = readJSON<LocalUser[]>(USERS_FILE, []);
    return users.find((u) => u.id === id);
  }

  upsertUser(id: string, email?: string): LocalUser {
    const users = readJSON<LocalUser[]>(USERS_FILE, []);
    const idx = users.findIndex((u) => u.id === id);
    if (idx >= 0) {
      if (email) users[idx].email = email;
      writeJSON(USERS_FILE, users);
      return users[idx];
    }
    const user: LocalUser = {
      id,
      email,
      createdAt: new Date().toISOString(),
    };
    users.push(user);
    writeJSON(USERS_FILE, users);
    return user;
  }

  updateUserStripeInfo(
    userId: string,
    info: Record<string, string>,
  ): LocalUser | undefined {
    const users = readJSON<LocalUser[]>(USERS_FILE, []);
    const idx = users.findIndex((u) => u.id === userId);
    if (idx < 0) return undefined;
    if (info.stripeCustomerId) users[idx].stripeCustomerId = info.stripeCustomerId;
    if (info.stripeSubscriptionId) users[idx].stripeSubscriptionId = info.stripeSubscriptionId;
    if (info.paymobOrderId) users[idx].paymobOrderId = info.paymobOrderId;
    if (info.paymobSubscriptionId) users[idx].paymobSubscriptionId = info.paymobSubscriptionId;
    writeJSON(USERS_FILE, users);
    return users[idx];
  }

  // ─── Products ───
  listProductsWithPrices(): LocalProduct[] {
    return readJSON<LocalProduct[]>(PRODUCTS_FILE, []);
  }

  saveProduct(product: LocalProduct) {
    const products = readJSON<LocalProduct[]>(PRODUCTS_FILE, []);
    const idx = products.findIndex((p) => p.price_id === product.price_id);
    if (idx >= 0) {
      products[idx] = product;
    } else {
      products.push(product);
    }
    writeJSON(PRODUCTS_FILE, products);
  }

  // ─── Subscriptions ───
  getSubscription(subscriptionId: string): LocalSubscription | undefined {
    const subs = readJSON<LocalSubscription[]>(SUBSCRIPTIONS_FILE, []);
    return subs.find((s) => s.id === subscriptionId);
  }

  getActiveSubscriptionByUser(userId: string): LocalSubscription | undefined {
    const subs = readJSON<LocalSubscription[]>(SUBSCRIPTIONS_FILE, []);
    return subs.find(
      (s) => s.user_id === userId && (s.status === "active" || s.status === "trialing"),
    );
  }

  saveSubscription(sub: LocalSubscription) {
    const subs = readJSON<LocalSubscription[]>(SUBSCRIPTIONS_FILE, []);
    const idx = subs.findIndex((s) => s.id === sub.id);
    if (idx >= 0) {
      subs[idx] = sub;
    } else {
      subs.push(sub);
    }
    writeJSON(SUBSCRIPTIONS_FILE, subs);
  }

  deleteSubscription(subscriptionId: string) {
    const subs = readJSON<LocalSubscription[]>(SUBSCRIPTIONS_FILE, []);
    writeJSON(
      SUBSCRIPTIONS_FILE,
      subs.filter((s) => s.id !== subscriptionId),
    );
  }

  // ─── Pending Payments (Paymob) ───
  savePendingPayment(paymentKey: string, userId: string, priceId: string) {
    const payments = readJSON<PendingPayment[]>(PENDING_PAYMENTS_FILE, []);
    payments.push({ paymentKey, userId, priceId, createdAt: new Date().toISOString() });
    writeJSON(PENDING_PAYMENTS_FILE, payments);
  }

  consumePendingPayment(paymentKey: string): PendingPayment | undefined {
    const payments = readJSON<PendingPayment[]>(PENDING_PAYMENTS_FILE, []);
    const idx = payments.findIndex((p) => p.paymentKey === paymentKey);
    if (idx < 0) return undefined;
    const [payment] = payments.splice(idx, 1);
    writeJSON(PENDING_PAYMENTS_FILE, payments);
    return payment;
  }

  // ─── Seed demo data ───
  seedDemoProducts() {
    const products = readJSON<LocalProduct[]>(PRODUCTS_FILE, []);
    if (products.length > 0) return;

    this.saveProduct({
      product_id: "prod_demo_monthly",
      product_name: "Chess Football Pro",
      product_description:
        "Unlock unlimited online matches, advanced AI difficulty, match analysis, and exclusive pro features.",
      product_active: true,
      product_metadata: {},
      price_id: "price_demo_monthly",
      unit_amount: 1000,
      currency: "usd",
      recurring: { interval: "month" },
      price_active: true,
    });

    this.saveProduct({
      product_id: "prod_demo_yearly",
      product_name: "Chess Football Pro",
      product_description:
        "Unlock unlimited online matches, advanced AI difficulty, match analysis, and exclusive pro features.",
      product_active: true,
      product_metadata: {},
      price_id: "price_demo_yearly",
      unit_amount: 8000,
      currency: "usd",
      recurring: { interval: "year" },
      price_active: true,
    });
  }
}

export const localStorage = new LocalStorage();

// Seed demo products on import
localStorage.seedDemoProducts();