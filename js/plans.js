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
  const parts = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/New_York', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', hourCycle: 'h23' }).formatToParts(new Date());
  const get = (t) => parts.find((p) => p.type === t).value;
  const todayIso = `${get('year')}-${get('month')}-${get('day')}`;
  // Late window = prompt drop (7pm ET on the 7th) to deadline (7pm ET on the 14th).
  const dayNum = Number(get('day'));
  const hourNum = Number(get('hour'));
  const lateWindow = (dayNum > 7 || (dayNum === 7 && hourNum >= 19)) &&
                     (dayNum < 14 || (dayNum === 14 && hourNum < 19));

  const lateEls = document.querySelectorAll('.plan-late-only');

  giftNotify.min = todayIso;
  giftNotify.value = todayIso;

  const checked = (name) => {
    const el = document.querySelector(`input[name="${name}"]:checked`);
    return el ? el.value : null;
  };
  const isGift = () => toggle.checked;
  const startChoice = () => checked('plan-start') || 'next';
  const cycles = () => Number(checked('plan-len'));

  const monthName = (y, m) => new Date(Date.UTC(y, m - 1, 1)).toLocaleString('en-US', { month: 'long', year: 'numeric', timeZone: 'UTC' });

  // Where a gift starts: notified today follows the normal rules (incl. the late-window
  // choice); a later notify date starts with the first cycle whose 7th is on/after it.
  // Mirrors resolveGiftStart() in affiliate-service/lib/plans.js.
  function giftStartText() {
    const notify = giftNotify.value;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(notify)) return '';
    const [ny, nm, nd] = notify.split('-').map(Number);
    if (notify === todayIso) {
      if (nd < 7) return `Their first prompt arrives at 7pm ET on the 7th of ${monthName(ny, nm)}.`;
      if (lateWindow && startChoice() === 'current') return `The ${monthName(ny, nm)} prompt is live now, so they get it right away (due 7pm ET on the 14th).`;
      const nx = nm === 12 ? [ny + 1, 1] : [ny, nm + 1];
      return `Their first prompt arrives at 7pm ET on the 7th of ${monthName(nx[0], nx[1])}.`;
    }
    const start = nd <= 7 ? [ny, nm] : (nm === 12 ? [ny + 1, 1] : [ny, nm + 1]);
    return `Their first prompt arrives at 7pm ET on the 7th of ${monthName(start[0], start[1])}.`;
  }

  function render() {
    const gift = isGift();
    // The late-window choice only applies to purchases that start today: always for
    // yourself, and for a gift only when it is notified today.
    const startApplies = lateWindow && (!gift || giftNotify.value === todayIso);
    lateEls.forEach((el) => { el.hidden = !startApplies; });
    const lateCurrent = startApplies && startChoice() === 'current';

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
    document.getElementById('gift-hint').textContent = gift ? giftStartText() : '';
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
    const idleLabel = submit.textContent;
    submit.textContent = 'Starting checkout...';
    const reset = (msg) => {
      errorEl.textContent = msg;
      submit.disabled = false;
      submit.textContent = idleLabel;
    };
    const generic = 'Something went wrong starting checkout. Please try again in a moment.';
    // Abort if the service doesn't answer, so the button never just sits there.
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 20000);
    try {
      const res = await fetch(`${baseUrl}/checkout-sessions`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(body),
        signal: ctrl.signal,
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        reset(res.status === 400 && data.error ? data.error : generic);
        return;
      }
      if (!data.url) { reset(generic); return; }
      window.location.href = data.url;
    } catch (err) {
      console.error('[plans] failed to start checkout:', err);
      reset(err && err.name === 'AbortError'
        ? 'Checkout is taking too long to start. Please check your connection and try again.'
        : generic);
    } finally {
      clearTimeout(timer);
    }
  });

  render();
})();
