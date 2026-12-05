/* 7 IN 7 — register page: one compact picker for single, multi-cycle plans and gifts. */
(function () {
  const toggle = document.getElementById('gift-toggle');
  if (!toggle) return;

  const giftFields = document.getElementById('gift-fields');
  const giftNotify = document.getElementById('gift-notify');
  const submit = document.getElementById('plan-submit');
  const errorEl = document.getElementById('plan-error');

  const PRICES = { 1: 25, 3: 75, 6: 150, 9: 200, 12: 240 };
  const LATE_1_PRICE = 35;

  // Today in Eastern time; the cycle cutoffs (7th-14th late window) are ET.
  const parts = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/New_York', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(new Date());
  const get = (t) => parts.find((p) => p.type === t).value;
  const todayIso = `${get('year')}-${get('month')}-${get('day')}`;
  const lateWindow = Number(get('day')) >= 7 && Number(get('day')) <= 14;

  document.querySelectorAll('.plan-late-only').forEach((el) => { el.hidden = !lateWindow; });

  giftNotify.min = todayIso;
  giftNotify.value = todayIso;

  const checked = (name) => {
    const el = document.querySelector(`input[name="${name}"]:checked`);
    return el ? el.value : null;
  };
  const isGift = () => toggle.checked;
  const startChoice = () => checked('plan-start') || 'next';
  const cycles = () => Number(checked('plan-len'));

  function render() {
    const gift = isGift();
    const lateCurrent = lateWindow && startChoice() === 'current';

    // 1 cycle costs $35 when it joins the live cycle (late entry).
    document.querySelector('.js-price-1').textContent = `$${lateCurrent ? LATE_1_PRICE : PRICES[1]}`;
    [3, 6, 9, 12].forEach((n) => { document.querySelector(`.js-price-${n}`).textContent = `$${PRICES[n]}`; });

    const note = (n, text) => {
      const el = document.querySelector(`.js-note-${n}`);
      const tag = el.querySelector('.plan-tag');
      el.textContent = text;
      if (tag) el.appendChild(tag);
    };
    note(1, !gift && lateCurrent ? 'Late entry' : '');
    note(3, '');
    note(6, '');
    note(9, '');
    note(12, '');
    document.querySelector('.js-name-12').textContent = gift ? '12 cycles' : 'Annual Subscription';

    giftFields.hidden = !gift;
    submit.textContent = gift ? 'Buy gift' : 'Register';
    errorEl.textContent = '';
  }

  document.querySelector('.plan-panel').addEventListener('change', render);

  function productType() {
    const n = cycles();
    if (isGift()) return `gift_${n}`;
    if (n === 1) return lateWindow && startChoice() === 'current' ? 'late_entry' : 'register_single';
    if (n === 12) return 'subscription_annual';
    return `self_${n}`;
  }

  submit.addEventListener('click', async () => {
    const baseUrl = window.W7I7_CONFIG && window.W7I7_CONFIG.affiliateServiceUrl;
    if (!baseUrl) return;

    const body = {
      productType: productType(),
      startChoice: startChoice(),
      affCode: window.W7I7AffAttribution ? window.W7I7AffAttribution.getStoredAffCode() : '',
      rdtCid: window.W7I7Attribution ? window.W7I7Attribution.getStoredClickId() : '',
    };
    if (isGift()) {
      body.buyerName = document.getElementById('gift-buyer-name').value;
      body.recipientName = document.getElementById('gift-recipient-name').value;
      body.recipientEmail = document.getElementById('gift-recipient-email').value;
      body.message = document.getElementById('gift-message').value;
      body.notifyDate = giftNotify.value;
      if (!body.buyerName.trim()) {
        errorEl.textContent = 'Please enter your name so the recipient knows who the gift is from.';
        return;
      }
      if (!body.recipientEmail.trim()) {
        errorEl.textContent = "Please enter the recipient's email.";
        return;
      }
    }

    errorEl.textContent = '';
    submit.disabled = true;
    try {
      const res = await fetch(`${baseUrl}/checkout-sessions`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(body),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        errorEl.textContent = res.status === 400 && data.error ? data.error : 'Something went wrong starting checkout. Please try again in a moment.';
        submit.disabled = false;
        return;
      }
      window.location.href = data.url;
    } catch (err) {
      console.error('[plans] failed to start checkout:', err);
      errorEl.textContent = 'Something went wrong starting checkout. Please try again in a moment.';
      submit.disabled = false;
    }
  });

  render();
})();
