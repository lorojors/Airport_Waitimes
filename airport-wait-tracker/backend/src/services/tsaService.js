/**
 * TSA Wait Times Service
 *
 * Primary:  TSA Airport Status API  (https://www.tsa.gov/travel/security-screening)
 * Fallback: AviationStack + simulated model when API key is missing
 *
 * The TSA doesn't have a fully public JSON API — the closest public endpoint is:
 *   https://www.tsawaittimes.com  (unofficial scrape-friendly)
 * For a production app, you'd combine:
 *   1. TSA official airport status page scraping / RSS
 *   2. Airports' own public wait-time APIs (e.g., Heathrow, Dubai publish these)
 *   3. Crowdsourced data (social media NLP)
 */

const axios = require('axios');
const { withBudget } = require('./apiBudget');

const AIRPORT_COORDS = {
  JFK: { lat: 40.6413, lon: -73.7781 },
  LAX: { lat: 33.9425, lon: -118.408 },
  ORD: { lat: 41.9742, lon: -87.9073 },
  ATL: { lat: 33.6407, lon: -84.4277 },
  LHR: { lat: 51.4700, lon: -0.4543 },
  CDG: { lat: 49.0097, lon: 2.5479 },
  DXB: { lat: 25.2532, lon: 55.3657 },
  SFO: { lat: 37.6213, lon: -122.379 },
  MIA: { lat: 25.7959, lon: -80.2870 },
  SEA: { lat: 47.4502, lon: -122.308 },
};

const CHECKPOINT_TEMPLATES = {
  US: [
    { id: 'tsa_standard', name: 'TSA Standard', type: 'security', lane: 'Standard' },
    { id: 'tsa_precheck', name: 'TSA PreCheck', type: 'security', lane: 'PreCheck' },
    { id: 'clear', name: 'CLEAR', type: 'security', lane: 'CLEAR' },
    { id: 'baggage', name: 'Baggage Claim', type: 'baggage', lane: null },
  ],
  INTL: [
    { id: 'security', name: 'Security Screening', type: 'security', lane: 'Standard' },
    { id: 'priority', name: 'Priority / Fast Track', type: 'security', lane: 'Priority' },
    { id: 'passport', name: 'Passport / Border Control', type: 'passport', lane: null },
    { id: 'baggage', name: 'Baggage Reclaim', type: 'baggage', lane: null },
  ],
};

const US_AIRPORTS = new Set(['JFK', 'LAX', 'ORD', 'ATL', 'SFO', 'MIA', 'SEA', 'DFW', 'BOS', 'DEN']);

/**
 * Attempt to fetch real wait times from TSA's unofficial API.
 * Falls back to simulated data if the API is unavailable or key missing.
 */
async function getWaitTimes(airportCode) {
  if (process.env.TSA_API_KEY && process.env.TSA_API_KEY !== 'your_tsa_api_key_here') {
    try {
      return await withBudget('tsa', () => fetchFromTSAAPI(airportCode));
    } catch (err) {
      if (err.code !== 'BUDGET_EXCEEDED') {
        console.warn(`TSA API failed for ${airportCode}, using simulation: ${err.message}`);
      }
    }
  }

  // Try AviationStack for flight volume (affects queue depth)
  let flightCount = null;
  if (process.env.AVIATIONSTACK_API_KEY && process.env.AVIATIONSTACK_API_KEY !== 'your_aviationstack_key_here') {
    try {
      flightCount = await withBudget('aviationstack', () => getFlightCountFromAviationStack(airportCode));
    } catch (_) {}
  }

  return buildSimulatedWaitTimes(airportCode, flightCount);
}

async function fetchFromTSAAPI(airportCode) {
  const response = await axios.get(`${process.env.TSA_API_BASE_URL}/waitTimes`, {
    headers: { 'x-api-key': process.env.TSA_API_KEY },
    params: { airport: airportCode },
    timeout: 8000,
  });

  const raw = response.data;
  const isUS = US_AIRPORTS.has(airportCode);
  const templates = isUS ? CHECKPOINT_TEMPLATES.US : CHECKPOINT_TEMPLATES.INTL;

  return {
    source: 'tsa_official',
    checkpoints: templates.map(t => {
      const match = raw.checkpoints?.find(c =>
        c.lane?.toLowerCase().includes(t.lane?.toLowerCase() || t.id)
      );
      return {
        ...t,
        waitMinutes: match?.waitMinutes ?? estimateWait(t.type, t.lane),
        status: match?.status ?? 'open',
        lanesOpen: match?.lanesOpen ?? null,
        lanesTotal: match?.lanesTotal ?? null,
        lastUpdated: match?.lastUpdated ?? new Date().toISOString(),
      };
    }),
    timestamp: new Date().toISOString(),
    congestionLevel: raw.congestionLevel ?? 'moderate',
  };
}

async function getFlightCountFromAviationStack(airportCode) {
  const response = await axios.get(`${process.env.AVIATIONSTACK_BASE_URL}/flights`, {
    params: {
      access_key: process.env.AVIATIONSTACK_API_KEY,
      dep_iata: airportCode,
      flight_status: 'active',
      limit: 1,
    },
    timeout: 8000,
  });
  return response.data?.pagination?.total ?? null;
}

function buildSimulatedWaitTimes(airportCode, flightCount) {
  const now = new Date();
  const hour = now.getHours();
  const isUS = US_AIRPORTS.has(airportCode);
  const templates = isUS ? CHECKPOINT_TEMPLATES.US : CHECKPOINT_TEMPLATES.INTL;

  // Time-of-day multiplier — rush hours 7-9am and 4-7pm
  const hourlyMultipliers = [
    0.4, 0.3, 0.25, 0.25, 0.3, 0.5, 0.8, 1.4, 1.6, 1.3, 1.1, 1.0,
    0.9, 1.0, 1.1, 1.3, 1.5, 1.6, 1.4, 1.2, 1.0, 0.8, 0.6, 0.5
  ];
  const multiplier = hourlyMultipliers[hour] * (1 + (Math.random() - 0.5) * 0.2);

  // Flight volume boost
  const volumeMultiplier = flightCount ? Math.min(2, flightCount / 50) : 1;

  const baseWaits = {
    security: Math.round(20 * multiplier * volumeMultiplier),
    priority: Math.round(8 * multiplier * volumeMultiplier * 0.4),
    precheck: Math.round(8 * multiplier * 0.35),
    clear: Math.round(3 * multiplier * 0.2),
    passport: Math.round(25 * multiplier * volumeMultiplier),
    baggage: Math.round(18 * multiplier * 0.8),
  };

  const checkpoints = templates.map(t => {
    const key = t.id.replace('tsa_', '');
    const base = baseWaits[key] ?? baseWaits.security;
    const wait = Math.max(1, base + Math.round((Math.random() - 0.5) * 4));
    return {
      ...t,
      waitMinutes: wait,
      status: wait > 45 ? 'congested' : wait > 25 ? 'busy' : 'open',
      lanesOpen: t.type === 'security' ? Math.floor(Math.random() * 3) + 4 : null,
      lanesTotal: t.type === 'security' ? 8 : null,
      trend: Math.random() > 0.5 ? 'increasing' : Math.random() > 0.5 ? 'decreasing' : 'stable',
      lastUpdated: new Date().toISOString(),
    };
  });

  const maxWait = Math.max(...checkpoints.map(c => c.waitMinutes));
  return {
    source: 'simulated',
    note: 'Live data unavailable — showing time-of-day simulation. Set TSA_API_KEY for real data.',
    checkpoints,
    timestamp: new Date().toISOString(),
    congestionLevel: maxWait > 40 ? 'high' : maxWait > 20 ? 'moderate' : 'low',
    hourlyForecast: buildHourlyForecast(hourlyMultipliers, hour),
  };
}

function buildHourlyForecast(multipliers, currentHour) {
  return multipliers.map((m, h) => ({
    hour: h,
    label: h === 0 ? '12a' : h < 12 ? `${h}a` : h === 12 ? '12p' : `${h - 12}p`,
    estimatedWaitMinutes: Math.round(20 * m),
    isCurrent: h === currentHour,
  }));
}

function estimateWait(type, lane) {
  if (type === 'baggage') return 18;
  if (lane === 'CLEAR') return 3;
  if (lane === 'PreCheck' || lane === 'Priority') return 8;
  return 22;
}

module.exports = { getWaitTimes };
