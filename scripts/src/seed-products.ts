import { getUncachableStripeClient } from './stripeClient.js';

async function createProducts() {
  try {
    const stripe = await getUncachableStripeClient();

    console.log('Checking for existing Chess Football Pro products...');

    const existing = await stripe.products.search({
      query: "name:'Chess Football Pro' AND active:'true'",
    });

    if (existing.data.length > 0) {
      console.log('Chess Football Pro already exists. Listing current prices:');
      const prices = await stripe.prices.list({ product: existing.data[0].id, active: true });
      prices.data.forEach(p => {
        console.log(`  ${p.id} — $${(p.unit_amount! / 100).toFixed(2)} / ${(p.recurring as any)?.interval}`);
      });
      return;
    }

    console.log('Creating Chess Football Pro product...');
    const product = await stripe.products.create({
      name: 'Chess Football Pro',
      description: 'Unlock unlimited online matches, advanced AI difficulty, match analysis, and exclusive pro features.',
    });
    console.log(`Created product: ${product.name} (${product.id})`);

    const monthly = await stripe.prices.create({
      product: product.id,
      unit_amount: 1000,
      currency: 'usd',
      recurring: { interval: 'month' },
    });
    console.log(`Created monthly price: $10.00/month (${monthly.id})`);

    const yearly = await stripe.prices.create({
      product: product.id,
      unit_amount: 8000,
      currency: 'usd',
      recurring: { interval: 'year' },
    });
    console.log(`Created yearly price: $80.00/year (${yearly.id})`);

    console.log('\n✓ Products and prices created successfully!');
  } catch (error: any) {
    console.error('Error creating products:', error.message);
    process.exit(1);
  }
}

createProducts();
