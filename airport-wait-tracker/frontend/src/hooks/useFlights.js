import { useState, useEffect, useCallback } from 'react';
import { api } from '../lib/api';

export function useFlights(airportCode, type = 'departures') {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetch = useCallback(async () => {
    setLoading(true);
    try {
      const result = type === 'departures'
        ? await api.getDepartures(airportCode)
        : await api.getArrivals(airportCode);
      setData(result);
      setError(null);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [airportCode, type]);

  useEffect(() => { fetch(); }, [fetch]);

  return { data, loading, error, refresh: fetch };
}
