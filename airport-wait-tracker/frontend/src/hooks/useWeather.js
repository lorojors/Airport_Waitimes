import { useState, useEffect } from 'react';
import { api } from '../lib/api';

export function useWeather(airportCode) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    api.getWeather(airportCode)
      .then(d => { setData(d); setLoading(false); })
      .catch(() => setLoading(false));
  }, [airportCode]);

  return { data, loading };
}
