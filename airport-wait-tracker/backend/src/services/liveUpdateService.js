/**
 * liveUpdateService.js
 *
 * Budget-aware polling strategy:
 *
 *   Wait times (simulation / TSA):  every 2 min, all tracked airports.
 *     → No external API calls unless TSA_API_KEY is set. Safe to run freely.
 *
 *   Flights (AviationStack):        ON-DEMAND only — called when a user
 *     requests the flight board, NOT on a background timer.
 *     With 100 calls/month free, a background loop over 10 airports
 *     every 2 min would burn through the budget in ~8 minutes.
 *     Instead, flights are fetched once per user request and cached for
 *     60 seconds (see CACHE_TTL_FLIGHTS in .env).
 *
 *   Weather (OpenWeather):          every 10 min, only for airports that
 *     currently have at least one WebSocket subscriber.
 *     1000 calls/day free — polling 10 airports every 10 min = 1440/day,
 *     so we restrict to active airports to stay safely under 800.
 */

const { getWaitTimes } = require('./tsaService');
const { getAirportWeather } = require('./weatherService');
const { invalidate } = require('./cacheService');

const TRACKED_AIRPORTS = ['JFK', 'LAX', 'ORD', 'ATL', 'LHR', 'CDG', 'DXB', 'SFO', 'MIA', 'SEA'];

// Wait time poll: 2 minutes. Uses simulation by default — no API cost.
const WAIT_POLL_MS = 2 * 60 * 1000;

// Weather poll: 10 minutes. Only for airports with active WS subscribers.
const WEATHER_POLL_MS = 10 * 60 * 1000;

/**
 * @param {Function} broadcast       - (airportCode, data) from index.js
 * @param {Function} getSubscribers  - () => Set of airport codes with active WS clients
 */
function startLiveUpdates(broadcast, getSubscribers) {
  // ── Wait times loop (no external API cost unless TSA key is set) ──────────
  async function pollWaitTimes() {
    for (const code of TRACKED_AIRPORTS) {
      try {
        invalidate(`wait-times:${code}`);
        const data = await getWaitTimes(code);
        broadcast(code, data);
      } catch (err) {
        console.error(`Wait time update failed for ${code}:`, err.message);
      }
      await sleep(300);
    }
  }

  // ── Weather loop (only airports currently being viewed) ──────────────────
  async function pollWeather() {
    if (!getSubscribers) return;
    const active = getSubscribers();
    if (active.size === 0) return;

    for (const code of active) {
      try {
        invalidate(`weather:${code}`);
        await getAirportWeather(code); // warms the cache; UI fetches via REST
      } catch (err) {
        console.error(`Weather update failed for ${code}:`, err.message);
      }
      await sleep(500);
    }

    console.log(`[liveUpdate] Weather refreshed for active airports: ${[...active].join(', ')}`);
  }

  setTimeout(() => {
    pollWaitTimes();
    setInterval(pollWaitTimes, WAIT_POLL_MS);

    pollWeather();
    setInterval(pollWeather, WEATHER_POLL_MS);
  }, 5000);

  console.log(
    `[liveUpdate] Started — wait times every ${WAIT_POLL_MS / 1000}s, ` +
    `weather every ${WEATHER_POLL_MS / 1000}s (active airports only). ` +
    `Flights are on-demand only (AviationStack: 80 calls/month max).`
  );
}

function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

module.exports = { startLiveUpdates };
