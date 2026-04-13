/**
 * apiBudget.js
 *
 * Tracks outbound calls to paid/limited external APIs and enforces
 * monthly caps so you never accidentally exceed the free tier.
 *
 * Limits (conservative — set well below the free tier ceiling):
 *   AviationStack  free = 100/month  → hard cap at 80
 *   OpenWeather    free = 1000/day   → hard cap at 800/day
 *
 * Counts reset automatically (monthly / daily).
 * All counts are in-process — they reset on server restart.
 * For multi-instance deployments swap the Map for Redis counters.
 */

const BUDGETS = {
  aviationstack: {
    limit: parseInt(process.env.BUDGET_AVIATIONSTACK) || 80,
    period: 'month',   // resets on the 1st of each month
    description: 'AviationStack free tier (100/month) — capped at 80',
  },
  openweather: {
    limit: parseInt(process.env.BUDGET_OPENWEATHER) || 800,
    period: 'day',     // resets at midnight UTC
    description: 'OpenWeatherMap free tier (1000/day) — capped at 800',
  },
  flightaware: {
    limit: parseInt(process.env.BUDGET_FLIGHTAWARE) || 1000,
    period: 'month',
    description: 'FlightAware AeroAPI — capped at 1000/month',
  },
  tsa: {
    limit: parseInt(process.env.BUDGET_TSA) || 5000,
    period: 'month',
    description: 'TSA API — capped at 5000/month',
  },
};

// { provider -> { count, periodKey } }
const counters = new Map();

/**
 * Returns a string key for the current period (day or month).
 */
function periodKey(period) {
  const now = new Date();
  if (period === 'day') {
    return `${now.getUTCFullYear()}-${now.getUTCMonth()}-${now.getUTCDate()}`;
  }
  // month
  return `${now.getUTCFullYear()}-${now.getUTCMonth()}`;
}

/**
 * Check whether a provider has budget remaining.
 * Returns { allowed: bool, used: number, limit: number, provider }
 */
function checkBudget(provider) {
  const budget = BUDGETS[provider];
  if (!budget) return { allowed: true, used: 0, limit: Infinity, provider };

  const key = periodKey(budget.period);
  const entry = counters.get(provider);

  // Reset counter if we're in a new period
  if (!entry || entry.periodKey !== key) {
    counters.set(provider, { count: 0, periodKey: key });
    return { allowed: true, used: 0, limit: budget.limit, provider };
  }

  const used = entry.count;
  const allowed = used < budget.limit;

  if (!allowed) {
    console.warn(
      `[apiBudget] BLOCKED ${provider} — ${used}/${budget.limit} calls used this ${budget.period}. ` +
      `Falling back to simulation.`
    );
  }

  return { allowed, used, limit: budget.limit, provider };
}

/**
 * Increment the counter for a provider after a successful call.
 */
function recordCall(provider) {
  const budget = BUDGETS[provider];
  if (!budget) return;

  const key = periodKey(budget.period);
  const entry = counters.get(provider);

  if (!entry || entry.periodKey !== key) {
    counters.set(provider, { count: 1, periodKey: key });
  } else {
    entry.count += 1;
  }
}

/**
 * Wrap an async API call with budget enforcement.
 * If the budget is exhausted, throws a BudgetExceededError
 * so the caller can fall back to simulation.
 *
 * Usage:
 *   const data = await withBudget('aviationstack', () => fetchFlights(...));
 */
async function withBudget(provider, apiFn) {
  const { allowed, used, limit } = checkBudget(provider);
  if (!allowed) {
    const err = new Error(
      `${provider} API budget exhausted (${used}/${limit}). Using simulation.`
    );
    err.code = 'BUDGET_EXCEEDED';
    throw err;
  }

  const result = await apiFn();
  recordCall(provider);
  return result;
}

/**
 * Returns a snapshot of all current counters — useful for /health endpoint.
 */
function getBudgetStatus() {
  const status = {};
  for (const [provider, budget] of Object.entries(BUDGETS)) {
    const key = periodKey(budget.period);
    const entry = counters.get(provider);
    const used = (entry?.periodKey === key) ? entry.count : 0;
    status[provider] = {
      used,
      limit: budget.limit,
      remaining: budget.limit - used,
      period: budget.period,
      percentUsed: Math.round((used / budget.limit) * 100),
      description: budget.description,
    };
  }
  return status;
}

module.exports = { withBudget, checkBudget, recordCall, getBudgetStatus };
