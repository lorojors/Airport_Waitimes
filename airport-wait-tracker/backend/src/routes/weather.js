const express = require('express');
const router = express.Router();
const { getAirportWeather } = require('../services/weatherService');
const { getCachedOrFetch } = require('../services/cacheService');

router.get('/:airportCode', async (req, res, next) => {
  try {
    const code = req.params.airportCode.toUpperCase();
    const ttl = parseInt(process.env.CACHE_TTL_WEATHER) || 600;
    const data = await getCachedOrFetch(`weather:${code}`, ttl, () => getAirportWeather(code));
    res.json({ airport: code, ...data });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
