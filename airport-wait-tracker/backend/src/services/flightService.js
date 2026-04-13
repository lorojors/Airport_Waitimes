const axios = require('axios');
const { withBudget } = require('./apiBudget');

async function getDepartures(airportCode) {
  const code = airportCode;
  if (process.env.AVIATIONSTACK_API_KEY && process.env.AVIATIONSTACK_API_KEY !== 'your_aviationstack_key_here') {
    try {
      const response = await withBudget('aviationstack', () =>
        axios.get(`${process.env.AVIATIONSTACK_BASE_URL}/flights`, {
          params: { access_key: process.env.AVIATIONSTACK_API_KEY, dep_iata: code, limit: 20 },
          timeout: 10000,
        })
      );
      return normalizeAviationStackFlights(response.data?.data ?? [], 'departure');
    } catch (err) {
      if (err.code !== 'BUDGET_EXCEEDED') console.warn(`AviationStack departures failed for ${code}: ${err.message}`);
    }
  }

  if (process.env.FLIGHTAWARE_API_KEY && process.env.FLIGHTAWARE_API_KEY !== 'your_flightaware_key_here') {
    try {
      const response = await withBudget('flightaware', () =>
        axios.get(`${process.env.FLIGHTAWARE_BASE_URL}/airports/${code}/flights/departures`, {
          headers: { 'x-apikey': process.env.FLIGHTAWARE_API_KEY },
          timeout: 10000,
        })
      );
      return normalizeFlightAwareFlights(response.data?.departures ?? [], 'departure');
    } catch (err) {
      if (err.code !== 'BUDGET_EXCEEDED') console.warn(`FlightAware departures failed for ${code}: ${err.message}`);
    }
  }

  return { flights: generateMockFlights(airportCode, 'departure'), source: 'simulated' };
}

async function getArrivals(airportCode) {
  const code = airportCode;
  if (process.env.AVIATIONSTACK_API_KEY && process.env.AVIATIONSTACK_API_KEY !== 'your_aviationstack_key_here') {
    try {
      const response = await withBudget('aviationstack', () =>
        axios.get(`${process.env.AVIATIONSTACK_BASE_URL}/flights`, {
          params: { access_key: process.env.AVIATIONSTACK_API_KEY, arr_iata: code, limit: 20 },
          timeout: 10000,
        })
      );
      return normalizeAviationStackFlights(response.data?.data ?? [], 'arrival');
    } catch (err) {
      if (err.code !== 'BUDGET_EXCEEDED') console.warn(`AviationStack arrivals failed for ${code}: ${err.message}`);
    }
  }

  return { flights: generateMockFlights(airportCode, 'arrival'), source: 'simulated' };
}

function normalizeAviationStackFlights(flights, type) {
  return {
    source: 'aviationstack',
    flights: flights.map(f => ({
      flightNumber: f.flight?.iata ?? f.flight?.icao,
      airline: f.airline?.name,
      origin: type === 'arrival' ? f.departure?.iata : null,
      destination: type === 'departure' ? f.arrival?.iata : null,
      scheduled: type === 'departure' ? f.departure?.scheduled : f.arrival?.scheduled,
      estimated: type === 'departure' ? f.departure?.estimated : f.arrival?.estimated,
      actual: type === 'departure' ? f.departure?.actual : f.arrival?.actual,
      status: f.flight_status,
      terminal: type === 'departure' ? f.departure?.terminal : f.arrival?.terminal,
      gate: type === 'departure' ? f.departure?.gate : f.arrival?.gate,
      delay: type === 'departure' ? f.departure?.delay : f.arrival?.delay,
    })),
  };
}

function normalizeFlightAwareFlights(flights, type) {
  return {
    source: 'flightaware',
    flights: flights.map(f => ({
      flightNumber: f.ident,
      airline: f.operator,
      origin: f.origin?.code_iata,
      destination: f.destination?.code_iata,
      scheduled: type === 'departure' ? f.scheduled_off : f.scheduled_on,
      estimated: type === 'departure' ? f.estimated_off : f.estimated_on,
      actual: type === 'departure' ? f.actual_off : f.actual_on,
      status: f.status,
      terminal: null,
      gate: f.gate_origin ?? f.gate_destination,
      delay: f.departure_delay ?? f.arrival_delay,
    })),
  };
}

const AIRLINES = ['American', 'Delta', 'United', 'Southwest', 'JetBlue', 'Alaska', 'Spirit', 'Frontier', 'British Airways', 'Lufthansa', 'Air France', 'Emirates'];
const DESTINATIONS = ['LAX', 'JFK', 'ORD', 'ATL', 'LHR', 'CDG', 'MIA', 'SFO', 'BOS', 'DFW', 'SEA', 'DEN', 'DXB', 'AMS', 'FRA'];
const STATUSES = ['scheduled', 'active', 'landed', 'delayed', 'cancelled'];

function generateMockFlights(airportCode, type) {
  const now = new Date();
  return Array.from({ length: 15 }, (_, i) => {
    const airline = AIRLINES[Math.floor(Math.random() * AIRLINES.length)];
    const dest = DESTINATIONS.filter(d => d !== airportCode)[Math.floor(Math.random() * (DESTINATIONS.length - 1))];
    const scheduledTime = new Date(now.getTime() + (i - 5) * 45 * 60000);
    const delay = Math.random() > 0.7 ? Math.floor(Math.random() * 90) : 0;
    return {
      flightNumber: `${airline.slice(0,2).toUpperCase()}${Math.floor(100 + Math.random() * 9900)}`,
      airline,
      origin: type === 'arrival' ? dest : airportCode,
      destination: type === 'departure' ? dest : airportCode,
      scheduled: scheduledTime.toISOString(),
      estimated: delay ? new Date(scheduledTime.getTime() + delay * 60000).toISOString() : null,
      actual: scheduledTime < now ? scheduledTime.toISOString() : null,
      status: delay > 0 ? 'delayed' : STATUSES[Math.floor(Math.random() * 3)],
      terminal: `T${Math.floor(1 + Math.random() * 4)}`,
      gate: `${String.fromCharCode(65 + Math.floor(Math.random() * 6))}${Math.floor(1 + Math.random() * 30)}`,
      delay: delay || null,
    };
  }).sort((a, b) => new Date(a.scheduled) - new Date(b.scheduled));
}

module.exports = { getDepartures, getArrivals };
