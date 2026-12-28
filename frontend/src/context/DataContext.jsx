import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { API_STREAM_URL, apiRequest } from '../services/api';

const DataContext = createContext(null);

export function DataProvider({ children }) {
  const [restaurants, setRestaurants] = useState([]);
  const [loading, setLoading] = useState(true);
  const [lastEvent, setLastEvent] = useState(null);
  const [liveConnected, setLiveConnected] = useState(false);

  const fetchRestaurants = useCallback(async (params = {}) => {
    const query = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== '' && v !== false) {
        query.set(k, String(v));
      }
    });
    const qs = query.toString();
    const res = await apiRequest(`/api/restaurants${qs ? `?${qs}` : ''}`);
    if (!qs) {
      setRestaurants(res.restaurants || []);
    }
    return res.restaurants || [];
  }, []);

  useEffect(() => {
    fetchRestaurants()
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [fetchRestaurants]);

  // Real-time SSE listener for instant price & availability updates across all open tabs
  useEffect(() => {
    let es;
    try {
      es = new EventSource(API_STREAM_URL);
      es.onopen = () => setLiveConnected(true);
      es.onmessage = (event) => {
        try {
          const parsed = JSON.parse(event.data);
          if (parsed.type === 'connected') {
            setLiveConnected(true);
            return;
          }
          setLastEvent(parsed);
          if (['menu_updated', 'restaurant_created'].includes(parsed.type)) {
            fetchRestaurants().catch(() => {});
          }
        } catch {
          // ignore keep-alive parsing
        }
      };
      es.onerror = () => setLiveConnected(false);
    } catch {
      setLiveConnected(false);
    }
    return () => {
      if (es) es.close();
    };
  }, [fetchRestaurants]);

  return (
    <DataContext.Provider
      value={{
        restaurants,
        loading,
        liveConnected,
        lastEvent,
        fetchRestaurants,
      }}
    >
      {children}
    </DataContext.Provider>
  );
}

export function useData() {
  const ctx = useContext(DataContext);
  if (!ctx) throw new Error('useData must be used inside DataProvider');
  return ctx;
}
