import { storage } from "./storage.js";
import { getUncachableStripeClient, isDemoMode, createDemoCheckoutSession } from "./stripeClient.js";

export class StripeService {
  async createCustomer(email: string, userId: string) {
    const stripe = await getUncachableStripeClient();
    return await stripe.customers.create({ email, metadata: { userId } });
  }

  async createCheckoutSession(
    customerId: string,
    priceId: string,
    successUrl: string,
    cancelUrl: string,
  ) {
    const stripe = await getUncachableStripeClient();
    return await stripe.checkout.sessions.create({
      customer: customerId,
      payment_method_types: ["card"],
      line_items: [{ price: priceId, quantity: 1 }],
      mode: "subscription",
      success_url: successUrl,
      cancel_url: cancelUrl,
    });
  }

  async createPortalSession(customerId: string, returnUrl: string) {
    const stripe = await getUncachableStripeClient();
    return await stripe.billingPortal.sessions.create({
      customer: customerId,
      return_url: returnUrl,
    });
  }

  async getSubscriptionStatus(userId: string) {
    if (isDemoMode()) {
      const sub = storage.getActiveSubscriptionByUser(userId);
      return sub || null;
    }
    // In real mode, check via Stripe API
    const user = await storage.getUser(userId);
    if (!user?.stripeSubscriptionId) return null;
    try {
      const stripe = await getUncachableStripeClient();
      const sub = await stripe.subscriptions.retrieve(user.stripeSubscriptionId);
      return sub;
    } catch {
      return null;
    }
  }
}

export const stripeService = new StripeService();
