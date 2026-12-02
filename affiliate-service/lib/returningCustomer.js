const stripe = require('../stripe');

// True if this email has an earlier successful purchase in Stripe, including
// guest checkouts (no Customer record) such as old Buy Button / Payment Link sales.
async function hasPriorStripePurchase(email, currentSession) {
  const variants = [...new Set([email, email.trim().toLowerCase()])];

  // 1. Earlier paid Checkout Sessions by email. Catches guest checkouts.
  for (const v of variants) {
    const sessions = await stripe.checkout.sessions.list({
      customer_details: { email: v },
      limit: 100,
    });
    const found = sessions.data.some(
      s => s.id !== currentSession.id &&
           s.created < currentSession.created &&
           s.status === 'complete' &&
           s.payment_status === 'paid'
    );
    if (found) return true;
  }

  // 2. Earlier successful charges on any Customer with this email.
  for (const v of variants) {
    const customers = await stripe.customers.list({ email: v, limit: 10 });
    for (const customer of customers.data) {
      const charges = await stripe.charges.list({
        customer: customer.id,
        created: { lt: currentSession.created },
        limit: 1,
      });
      if (charges.data.some(c => c.status === 'succeeded')) return true;
    }
  }

  return false;
}

module.exports = { hasPriorStripePurchase };
