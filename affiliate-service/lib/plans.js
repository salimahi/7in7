// Multi-cycle plans (self-purchased 3/6/9 cycles and gifts of 1/3/6/9/12).
// A plan is a run of consecutive calendar-month cycles (MM-YYYY) starting at
// `startCycle`. Unused cycles expire.

const TZ = process.env.CYCLE_TIMEZONE || 'America/New_York';

// Self 12 months is the existing subscription_annual product, so it is not a plan type.
const SELF_CYCLES = [3, 6, 9];
const GIFT_CYCLES = [1, 3, 6, 9, 12];

// Eastern-time calendar parts for `now`.
function etParts(now = new Date()) {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: TZ, year: 'numeric', month: 'numeric', day: 'numeric',
  }).formatToParts(now);
  const get = (t) => Number(parts.find((p) => p.type === t).value);
  return { year: get('year'), month: get('month'), day: get('day') };
}

const pad = (n) => String(n).padStart(2, '0');
const cycleLabel = ({ year, month }) => `${pad(month)}-${year}`;
const isoDate = ({ year, month, day }) => `${year}-${pad(month)}-${pad(day)}`;

function addMonths({ year, month }, n) {
  const idx = year * 12 + (month - 1) + n;
  return { year: Math.floor(idx / 12), month: (idx % 12) + 1 };
}

// Parses "plan_kind_cycles" product types, e.g. gift_3, self_12.
function parsePlanType(productType) {
  const m = /^(self|gift)_(\d+)$/.exec(productType || '');
  if (!m) return null;
  const kind = m[1];
  const cycles = Number(m[2]);
  if (!(kind === 'self' ? SELF_CYCLES : GIFT_CYCLES).includes(cycles)) return null;
  return { kind, cycles };
}

// Same cutoffs as the webhook service's getCycle(): before the 7th the current
// month is the start; the 7th-14th is the late window where the buyer chooses;
// after the 14th the start is next month.
function resolveStart(now, startChoice) {
  const { year, month, day } = etParts(now);
  const current = { year, month };
  const next = addMonths(current, 1);
  const lateWindow = day >= 7 && day <= 14;
  let start;
  if (day < 7) start = current;
  else if (lateWindow) start = startChoice === 'current' ? current : next;
  else start = next;
  const lateCurrent = lateWindow && start === current; // joining the live cycle late
  return { start, lateWindow, lateCurrent, today: { year, month, day } };
}

// Builds everything the checkout/webhook needs, or throws {message} on bad input.
function buildPlan({ productType, startChoice, buyerName, recipientName, recipientEmail, message, notifyDate }, now = new Date()) {
  const parsed = parsePlanType(productType);
  if (!parsed) return null;
  const { kind, cycles } = parsed;
  const { start, lateCurrent, today } = resolveStart(now, startChoice);
  const end = addMonths(start, cycles - 1);

  const plan = {
    kind,
    cycles,
    startCycle: cycleLabel(start),
    endCycle: cycleLabel(end),
    lateCurrent,
    // 1-cycle purchase joining the live cycle is the late entry price ($35).
    priceKey: cycles === 1 && lateCurrent ? 'PLAN_1_LATE' : `PLAN_${cycles}`,
    metadata: {},
  };

  const todayIso = isoDate(today);
  if (kind === 'gift') {
    const email = String(recipientEmail || '').trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error('A valid recipient email is required.');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(String(notifyDate || ''))) throw new Error('Choose the date the recipient should be notified.');
    // Latest useful notify date is the 7th of the start cycle (when its prompt goes out);
    // if that has passed (late entry), it must be today.
    const start7th = isoDate({ ...start, day: 7 });
    const latest = start7th > todayIso ? start7th : todayIso;
    if (notifyDate < todayIso) throw new Error('The notify date cannot be in the past.');
    if (notifyDate > latest) throw new Error(`The notify date must be on or before ${latest} so the recipient is notified before the first prompt.`);
    plan.metadata = {
      recipient_email: email,
      buyer_name: String(buyerName || '').trim().slice(0, 100),
      recipient_name: String(recipientName || '').trim().slice(0, 100),
      gift_message: String(message || '').trim().slice(0, 400),
      notify_date: notifyDate,
    };
  }

  plan.metadata = {
    ...plan.metadata,
    plan_kind: kind,
    plan_cycles: String(cycles),
    start_cycle: plan.startCycle,
    end_cycle: plan.endCycle,
  };
  return plan;
}

module.exports = { buildPlan, parsePlanType, resolveStart, etParts, cycleLabel, SELF_CYCLES, GIFT_CYCLES };
