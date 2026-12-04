const SITE_URL = 'https://write7in7.com';

const PRODUCT_CONFIG = {
  register_single: {
    priceId: process.env.STRIPE_PRICE_REGISTER_SINGLE,
    mode: 'payment',
    commissionCents: parseInt(process.env.COMMISSION_CENTS_REGISTER_SINGLE, 10),
    successUrl: `${SITE_URL}/register.html?checkout=success`,
    cancelUrl: `${SITE_URL}/register.html?checkout=cancelled`,
  },
  late_entry: {
    priceId: process.env.STRIPE_PRICE_LATE_ENTRY,
    mode: 'payment',
    commissionCents: parseInt(process.env.COMMISSION_CENTS_LATE_ENTRY, 10),
    successUrl: `${SITE_URL}/prompts.html?checkout=success`,
    cancelUrl: `${SITE_URL}/prompts.html?checkout=cancelled`,
  },
  subscription_annual: {
    priceId: process.env.STRIPE_PRICE_SUBSCRIPTION_ANNUAL,
    mode: 'subscription',
    commissionCents: parseInt(process.env.COMMISSION_CENTS_SUBSCRIPTION_ANNUAL, 10),
    successUrl: `${SITE_URL}/register.html?checkout=success`,
    cancelUrl: `${SITE_URL}/register.html?checkout=cancelled`,
  },
};

// Multi-cycle plans (self_3/6/9 and gift_1/3/6/9/12). Self and gift share the
// same Stripe Prices: STRIPE_PRICE_PLAN_1 ($25), STRIPE_PRICE_PLAN_1_LATE ($35,
// 1 cycle joining the live cycle), STRIPE_PRICE_PLAN_3 ($75), _6 ($150), _9 ($200), _12 ($240).
// Commission is a flat $5 (COMMISSION_CENTS_PLAN) when the participant is new.
const PLAN_COMMISSION_CENTS = parseInt(process.env.COMMISSION_CENTS_PLAN || '500', 10);

function planPriceId(priceKey) {
  return process.env[`STRIPE_PRICE_${priceKey}`];
}

// Returns the product config for any product type, including plan types.
function getProductConfig(productType) {
  if (PRODUCT_CONFIG[productType]) return PRODUCT_CONFIG[productType];
  const { parsePlanType } = require('./lib/plans');
  if (!parsePlanType(productType)) return null;
  return {
    mode: 'payment',
    commissionCents: PLAN_COMMISSION_CENTS,
    successUrl: `${SITE_URL}/register.html?checkout=success&plan=${productType.split('_')[0]}`,
    cancelUrl: `${SITE_URL}/register.html?checkout=cancelled`,
  };
}

module.exports = { PRODUCT_CONFIG, SITE_URL, getProductConfig, planPriceId };
