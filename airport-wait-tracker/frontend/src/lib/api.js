const BASE = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3001';

async function apiFetch(path) {
  const res = await fetch(`${BASE}${path}`);
  if (!res.ok) throw new Error(`API error ${res.status}: ${res.statusText}`);
  return res.json();
}

export const api = {
  getWaitTimes: (code) => apiFetch(`/api/wait-times/${code}`),
  getAllWaitTimes: () => apiFetch('/api/wait-times'),
  getDepartures: (code) => apiFetch(`/api/flights/${code}/departures`),
  getArrivals: (code) => apiFetch(`/api/flights/${code}/arrivals`),
  getWeather: (code) => apiFetch(`/api/weather/${code}`),
  getAirports: (q) => apiFetch(`/api/airports${q ? `?q=${encodeURIComponent(q)}` : ''}`),
};

export const WS_URL = import.meta.env.VITE_WS_URL || 'ws://localhost:3001/ws';
