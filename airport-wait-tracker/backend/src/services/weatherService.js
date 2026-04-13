const axios = require('axios');
const { withBudget } = require('./apiBudget');

const AIRPORT_COORDS = {
  JFK: { lat: 40.6413, lon: -73.7781, city: 'New York' },
  LAX: { lat: 33.9425, lon: -118.408, city: 'Los Angeles' },
  ORD: { lat: 41.9742, lon: -87.9073, city: 'Chicago' },
  ATL: { lat: 33.6407, lon: -84.4277, city: 'Atlanta' },
  LHR: { lat: 51.4700, lon: -0.4543, city: 'London' },
  CDG: { lat: 49.0097, lon: 2.5479, city: 'Paris' },
  DXB: { lat: 25.2532, lon: 55.3657, city: 'Dubai' },
  SFO: { lat: 37.6213, lon: -122.379, city: 'San Francisco' },
  MIA: { lat: 25.7959, lon: -80.2870, city: 'Miami' },
  SEA: { lat: 47.4502, lon: -122.308, city: 'Seattle' },
};

async function getAirportWeather(airportCode) {
  const coords = AIRPORT_COORDS[airportCode];
  if (!coords) return { error: 'Unknown airport' };

  if (process.env.OPENWEATHER_API_KEY && process.env.OPENWEATHER_API_KEY !== 'your_openweather_key_here') {
    try {
      const response = await withBudget('openweather', () =>
        axios.get('https://api.openweathermap.org/data/2.5/weather', {
          params: { lat: coords.lat, lon: coords.lon, appid: process.env.OPENWEATHER_API_KEY, units: 'metric' },
          timeout: 8000,
        })
      );
      const d = response.data;
      return {
        source: 'openweather',
        city: coords.city,
        description: d.weather?.[0]?.description,
        icon: d.weather?.[0]?.icon,
        tempC: Math.round(d.main?.temp),
        tempF: Math.round(d.main?.temp * 9 / 5 + 32),
        humidity: d.main?.humidity,
        windKph: Math.round((d.wind?.speed ?? 0) * 3.6),
        visibility: d.visibility,
        delayRisk: assessDelayRisk(d),
      };
    } catch (err) {
      if (err.code !== 'BUDGET_EXCEEDED') console.warn(`OpenWeather failed for ${airportCode}: ${err.message}`);
    }
  }

  return simulateWeather(airportCode, coords);
}

function assessDelayRisk(weather) {
  const conditions = weather.weather?.[0]?.main?.toLowerCase() ?? '';
  const windSpeed = weather.wind?.speed ?? 0;
  const visibility = weather.visibility ?? 10000;

  if (['thunderstorm', 'tornado'].some(c => conditions.includes(c))) return 'high';
  if (['snow', 'blizzard', 'ice'].some(c => conditions.includes(c))) return 'high';
  if (windSpeed > 15 || visibility < 1000) return 'high';
  if (['rain', 'drizzle', 'fog', 'mist'].some(c => conditions.includes(c))) return 'moderate';
  if (windSpeed > 10) return 'moderate';
  return 'low';
}

function simulateWeather(airportCode, coords) {
  const conditions = ['Clear', 'Partly Cloudy', 'Overcast', 'Light Rain', 'Foggy'];
  const cond = conditions[Math.floor(Math.random() * conditions.length)];
  const tempC = Math.round(15 + Math.random() * 15);
  return {
    source: 'simulated',
    city: coords.city,
    description: cond,
    tempC,
    tempF: Math.round(tempC * 9 / 5 + 32),
    humidity: Math.round(40 + Math.random() * 40),
    windKph: Math.round(5 + Math.random() * 20),
    visibility: 10000,
    delayRisk: cond.includes('Rain') || cond.includes('Fog') ? 'moderate' : 'low',
  };
}

module.exports = { getAirportWeather };
