const express = require('express');
const router = express.Router();
const { getWaitTimes } = require('../services/tsaService');
const { getCachedOrFetch } = require('../services/cacheService');

/**
 * GET /api/wait-times/:airportCode
 * Returns real-time security checkpoint wait times for an airport.
 * Falls back to simulated data if TSA API is unavailable.
 */
router.get('/:airportCode', async (req, res, next) => {
  try {
    const { airportCode } = req.params;
    const code = airportCode.toUpperCase();

    if (!/^[A-Z]{3}$/.test(code)) {
      return res.status(400).json({ error: 'Invalid airport code. Must be 3 uppercase letters.' });
    }

    const cacheKey = `wait-times:${code}`;
    const ttl = parseInt(process.env.CACHE_TTL_WAIT_TIMES) || 120;

    const data = await getCachedOrFetch(cacheKey, ttl, () => getWaitTimes(code));

    res.json({ airport: code, ...data, cached: true, cacheKey });
  } catch (err) {
    next(err);
  }
});

/**
 * GET /api/wait-times
 * Returns wait times for all tracked airports (used by overview dashboard).
 */
router.get('/', async (req, res, next) => {
  try {
    const airports = ['JFK', 'LAX', 'ORD', 'ATL', 'LHR', 'CDG', 'DXB', 'SFO', 'MIA', 'SEA'];
    const ttl = parseInt(process.env.CACHE_TTL_WAIT_TIMES) || 120;

    const results = await Promise.allSettled(
      airports.map(code =>
        getCachedOrFetch(`wait-times:${code}`, ttl, () => getWaitTimes(code))
          .then(data => ({ airport: code, ...data }))
      )
    );

    const data = results.map((r, i) =>
      r.status === 'fulfilled' ? r.value : { airport: airports[i], error: r.reason?.message }
    );

    res.json({ airports: data, timestamp: new Date().toISOString() });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
