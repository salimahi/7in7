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
    timeZone: TZ, year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', hourCycle: 'h23',
  }).formatToParts(now);
  const get = (t) => Number(parts.find((p) => p.type === t).value);
  return { year: get('year'), month: get('month'), day: get('day'), hour: get('hour') };
}

const pad = (n) => String(n).padStart(2, '0');
const cycleLabel = ({ year, month }) => `${pad(month)}-${year}`;
const isoDate = ({ year, month, day }) => `${year}-${pad(month)}-${pad(day)}`;

function addMonths({ year, month }, n) {
  const idx = year * 12 + (month - 1) + n;
  return { year: Math.floor(idx / 12), month: (idx % 12) + 1 };
}

function addDays({ year, month, day }, n) {
  const d = new Date(Date.UTC(year, month - 1, day + n));
  return { year: d.getUTCFullYear(), month: d.getUTCMonth() + 1, day: d.getUTCDate() };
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
  const { year, month, day, hour } = etParts(now);
  const current = { year, month };
  const next = addMonths(current, 1);
  // The prompt drops at 7pm ET on the 7th and the cycle closes at 7pm ET on the 14th,
  // so those are the late-window edges (not midnight).
  const beforeDrop = day < 7 || (day === 7 && hour < 19);
  const afterClose = day > 14 || (day === 14 && hour >= 19);
  const lateWindow = !beforeDrop && !afterClose;
  let start;
  if (beforeDrop) start = current;
  else if (lateWindow) start = startChoice === 'current' ? current : next;
  else start = next;
  const lateCurrent = lateWindow && start === current; // joining the live cycle late
  return { start, lateWindow, lateCurrent, today: { year, month, day } };
}

// Gifts start with the first cycle whose prompt has not gone out by the notify date:
// a notify date on or before the 7th starts that month; after the 7th it starts next
// month (e.g. notify Dec 25 -> first prompt Jan 7). A gift notified today follows the
// normal purchase rules, including the late-window choice.
function resolveGiftStart(now, startChoice, notifyDate, today) {
  if (notifyDate === isoDate(today)) return resolveStart(now, startChoice);
  const [y, m, d] = notifyDate.split('-').map(Number);
  const start = d <= 7 ? { year: y, month: m } : addMonths({ year: y, month: m }, 1);
  return { start, lateCurrent: false, today };
}

// Builds everything the checkout/webhook needs, or throws {message} on bad input.
function buildPlan({ productType, startChoice, buyerName, recipientName, recipientEmail, message, notifyDate }, now = new Date()) {
  const parsed = parsePlanType(productType);
  if (!parsed) return null;
  const { kind, cycles } = parsed;

  let resolved = resolveStart(now, startChoice);
  const todayIso = isoDate(resolved.today);
  let giftMeta = {};
  if (kind === 'gift') {
    const email = String(recipientEmail || '').trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error('A valid recipient email is required.');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(String(notifyDate || ''))) throw new Error('Choose the date the recipient should be notified.');
    if (notifyDate < todayIso) throw new Error('The notify date cannot be in the past.');
    const limit = isoDate(addDays(resolved.today, 366));
    if (notifyDate > limit) throw new Error('Please choose a notify date within the next year.');
    resolved = resolveGiftStart(now, startChoice, notifyDate, resolved.today);
    giftMeta = {
      recipient_email: email,
      buyer_name: String(buyerName || '').trim().slice(0, 100),
      recipient_name: String(recipientName || '').trim().slice(0, 100),
      gift_message: String(message || '').trim().slice(0, 400),
      notify_date: notifyDate,
    };
  }

  const { start, lateCurrent } = resolved;
  const end = addMonths(start, cycles - 1);
  const startCycle = cycleLabel(start);
  const endCycle = cycleLabel(end);

  return {
    kind,
    cycles,
    startCycle,
    endCycle,
    lateCurrent,
    // 1-cycle purchase joining the live cycle is the late entry price ($35).
    priceKey: cycles === 1 && lateCurrent ? 'PLAN_1_LATE' : `PLAN_${cycles}`,
    metadata: {
      ...giftMeta,
      plan_kind: kind,
      plan_cycles: String(cycles),
      start_cycle: startCycle,
      end_cycle: endCycle,
    },
  };
}

module.exports = { buildPlan, parsePlanType, resolveStart, etParts, cycleLabel, SELF_CYCLES, GIFT_CYCLES };
