/* 7 IN 7 — multi-cycle plans and gifts on register.html */
(function () {
  const root = document.getElementById('plans-section');
  if (!root) return;

  const PRICES = { 1: 25, 3: 75, 6: 150, 9: 200, 12: 240 };
  const LATE_1_PRICE = 35;

  const $ = (sel) => root.querySelector(sel);
  const forWho = () => root.querySelector('input[name="plan-for"]:checked').value; // self | gift
  const startChoice = () => {
    const el = root.querySelector('input[name="plan-start"]:checked');
    return el ? el.value : 'next';
  };

  // Today's date in Eastern time (the cycle cutoffs are ET).
  function etToday() {
    const parts = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/New_York', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(new Date());
    const get = (t) => parts.find((p) => p.type === t).value;
    return { iso: `${get('year')}-${get('month')}-${get('day')}`, day: Number(get('day')) };
  }
  const today = etToday();
  const lateWindow = today.day >= 7 && today.day <= 14;

  function renderOptions() {
    const gift = forWho() === 'gift';
    const select = $('#plan-cycles');
    const options = gift ? [1, 3, 6, 9, 12] : [3, 6, 9, 12];
    const prev = select.value;
    select.innerHTML = options.map((n) => {
      const price = n === 1 && lateWindow && startChoice() === 'current' ? LATE_1_PRICE : PRICES[n];
      const suffix = !gift && n === 12 ? ' (annual subscription)' : '';
      return `<option value="${n}">${n} ${n === 1 ? 'cycle' : 'cycles'} - $${price}${suffix}</option>`;
    }).join('');
    if (options.map(String).includes(prev)) select.value = prev;
    root.querySelectorAll('.plan-gift-only').forEach((el) => { el.hidden = !gift; });
    root.querySelectorAll('.plan-late-only').forEach((el) => { el.hidden = !lateWindow; });
    $('#plan-submit').textContent = gift ? 'Buy gift' : 'Continue to checkout';
  }

  root.addEventListener('change', renderOptions);

  const notify = $('#plan-notify');
  notify.min = today.iso;
  notify.value = today.iso;

  $('#plan-form').addEventListener('submit', async (event) => {
    event.preventDefault();
    const baseUrl = window.W7I7_CONFIG && window.W7I7_CONFIG.affiliateServiceUrl;
    if (!baseUrl) return;

    const gift = forWho() === 'gift';
    const cycles = Number($('#plan-cycles').value);
    // Self-purchase of 12 months is the existing annual subscription.
    const productType = !gift && cycles === 12 ? 'subscription_annual' : `${gift ? 'gift' : 'self'}_${cycles}`;
    const errorEl = $('#plan-error');
    errorEl.textContent = '';

    const body = {
      productType,
      affCode: window.W7I7AffAttribution ? window.W7I7AffAttribution.getStoredAffCode() : '',
      rdtCid: window.W7I7Attribution ? window.W7I7Attribution.getStoredClickId() : '',
      startChoice: startChoice(),
    };
    if (gift) {
      body.recipientName = $('#plan-recipient-name').value;
      body.recipientEmail = $('#plan-recipient-email').value;
      body.message = $('#plan-message').value;
      body.notifyDate = notify.value;
    }

    const button = $('#plan-submit');
    button.disabled = true;
    try {
      const res = await fetch(`${baseUrl}/checkout-sessions`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(body),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        errorEl.textContent = res.status === 400 && data.error ? data.error : 'Something went wrong starting checkout. Please try again in a moment.';
        button.disabled = false;
        return;
      }
      window.location.href = data.url;
    } catch (err) {
      console.error('[plans] failed to start checkout:', err);
      errorEl.textContent = 'Something went wrong starting checkout. Please try again in a moment.';
      button.disabled = false;
    }
  });

  renderOptions();
})();
