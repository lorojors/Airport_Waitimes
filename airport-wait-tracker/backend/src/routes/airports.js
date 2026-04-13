const express = require('express');
const router = express.Router();
const AIRPORTS = require('../data/airports');

router.get('/', (req, res) => {
  const { q } = req.query;
  if (q) {
    const query = q.toLowerCase();
    const results = Object.values(AIRPORTS).filter(a =>
      a.code.toLowerCase().includes(query) ||
      a.name.toLowerCase().includes(query) ||
      a.city.toLowerCase().includes(query)
    );
    return res.json({ airports: results });
  }
  res.json({ airports: Object.values(AIRPORTS) });
});

router.get('/:code', (req, res) => {
  const code = req.params.code.toUpperCase();
  const airport = AIRPORTS[code];
  if (!airport) return res.status(404).json({ error: 'Airport not found' });
  res.json(airport);
});

module.exports = router;
