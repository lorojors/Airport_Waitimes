import { useState, useEffect, useRef, useCallback } from 'react';
import { api, WS_URL } from '../lib/api';

export function useWaitTimes(airportCode) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [lastUpdated, setLastUpdated] = useState(null);
  const [isLive, setIsLive] = useState(false);
  const wsRef = useRef(null);
  const reconnectTimer = useRef(null);

  const fetchData = useCallback(async () => {
    try {
      const result = await api.getWaitTimes(airportCode);
      setData(result);
      setLastUpdated(new Date());
      setError(null);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [airportCode]);

  const connectWS = useCallback(() => {
    if (wsRef.current?.readyState === WebSocket.OPEN) return;

    try {
      const ws = new WebSocket(`${WS_URL}?airport=${airportCode}`);
      wsRef.current = ws;

      ws.onopen = () => setIsLive(true);

      ws.onmessage = (evt) => {
        try {
          const msg = JSON.parse(evt.data);
          if (msg.type === 'waitTimeUpdate' && msg.airport === airportCode) {
            setData(msg.data);
            setLastUpdated(new Date());
          }
        } catch (_) {}
      };

      ws.onclose = () => {
        setIsLive(false);
        // Reconnect after 5s
        reconnectTimer.current = setTimeout(connectWS, 5000);
      };

      ws.onerror = () => ws.close();
    } catch (_) {
      setIsLive(false);
    }
  }, [airportCode]);

  useEffect(() => {
    setLoading(true);
    setData(null);
    fetchData();
    connectWS();

    // Subscribe to new airport if WS already open
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ type: 'subscribe', airport: airportCode }));
    }

    return () => {
      clearTimeout(reconnectTimer.current);
      wsRef.current?.close();
    };
  }, [airportCode]);

  const refresh = useCallback(() => {
    setLoading(true);
    fetchData();
  }, [fetchData]);

  return { data, loading, error, lastUpdated, isLive, refresh };
}
