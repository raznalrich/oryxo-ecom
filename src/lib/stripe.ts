import 'server-only';
import Stripe from 'stripe';

let stripe: Stripe | null = null;

export function getStripe(): Stripe | null {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) return null;
  if (!stripe) stripe = new Stripe(key);
  return stripe;
}

/** Countries offered at checkout. Adjust to the markets you actually ship to. */
export const SHIP_TO = ['AE', 'SA', 'KW', 'QA', 'BH', 'OM', 'GB', 'US'] as const;
