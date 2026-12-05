const express = require('express');
const cors = require('cors');
const stripe = require('../stripe');
const { getProductConfig, planPriceId, SITE_URL } = require('../config');
const { buildPlan } = require('../lib/plans');

const router = express.Router();

router.use(cors({ origin: process.env.ALLOWED_ORIGIN }));

router.post('/', express.json(), async (req, res) => {
  const { productType, affCode, rdtCid, startChoice, buyerName, recipientName, recipientEmail, message, notifyDate } = req.body || {};

  const product = getProductConfig(productType);
  if (!product) {
    res.status(400).json({ error: 'invalid productType' });
    return;
  }

  // Multi-cycle plans (self_N / gift_N): work out the start/end cycles and price server-side.
  let plan = null;
  let priceId = product.priceId;
  try {
    plan = buildPlan({ productType, startChoice, buyerName, recipientName, recipientEmail, message, notifyDate });
  } catch (err) {
    res.status(400).json({ error: err.message });
    return;
  }
  if (plan) {
    priceId = planPriceId(plan.priceKey);
    if (!priceId) {
      console.error(`[checkout-sessions] STRIPE_PRICE_${plan.priceKey} is not set`);
      res.status(500).json({ error: 'failed to create checkout session' });
      return;
    }
  }

  try {
    const session = await stripe.checkout.sessions.create({
      mode: product.mode,
      ...(product.mode === 'payment' ? { customer_creation: 'always' } : {}),
      line_items: [{ price: priceId, quantity: 1 }],
      client_reference_id: rdtCid || undefined,
      metadata: {
        aff_code: affCode || '',
        product_type: productType,
        ...(plan ? plan.metadata : {}),
      },
      allow_promotion_codes: true,
      consent_collection: { terms_of_service: 'required' },
      custom_text: {
        terms_of_service_acceptance: {
          message:
            'I have read and agree to the Write 7 in 7 ' +
            `[Terms & Conditions](${SITE_URL}/terms.html) and [Privacy Policy](${SITE_URL}/privacy.html).`,
        },
      },
      success_url: product.successUrl,
      cancel_url: product.cancelUrl,
    });

    res.json({ url: session.url });
  } catch (err) {
    console.error(`[checkout-sessions] failed to create session for ${productType}: ${err.message}`);
    res.status(500).json({ error: 'failed to create checkout session' });
  }
});

module.exports = router;
