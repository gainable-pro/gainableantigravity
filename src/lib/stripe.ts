import Stripe from 'stripe';

if (typeof window !== 'undefined') {
    throw new Error('SECURITY: src/lib/stripe.ts cannot be imported in client-side code.');
}

export const stripe = new Stripe(process.env.STRIPE_SECRET_KEY ?? 'sk_test_placeholder', {
    apiVersion: '2024-11-20.acacia' as any,
    typescript: true,
});
