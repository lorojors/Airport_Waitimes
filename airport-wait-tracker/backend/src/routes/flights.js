const express = require('express');
const router = express.Router();
const { getDepartures, getArrivals } = require('../services/flightService');
const { getCachedOrFetch } = require('../services/cacheService');

/**
 * GET /api/flights/:airportCode/departures
 */
router.get('/:airportCode/departures', async (req, res, next) => {
  try {
    const code = req.params.airportCode.toUpperCase();
    const ttl = parseInt(process.env.CACHE_TTL_FLIGHTS) || 60;
    const data = await getCachedOrFetch(`departures:${code}`, ttl, () => getDepartures(code));
    res.json({ airport: code, type: 'departures', ...data });
  } catch (err) {
    next(err);
  }
});

/**
 * GET /api/flights/:airportCode/arrivals
 */
router.get('/:airportCode/arrivals', async (req, res, next) => {
  try {
    const code = req.params.airportCode.toUpperCase();
    const ttl = parseInt(process.env.CACHE_TTL_FLIGHTS) || 60;
    const data = await getCachedOrFetch(`arrivals:${code}`, ttl, () => getArrivals(code));
    res.json({ airport: code, type: 'arrivals', ...data });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
