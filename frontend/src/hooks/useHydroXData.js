// src/hooks/useHydroXData.js
import { useState, useEffect, useCallback } from 'react';
import { db, ref, onValue, set } from '../utils/firebase';

// Demo data when Firebase not configured
const DEMO_DATA = {
  sensors: {
    waterLevel: 67, waterLevelCm: 100, tds: 284, temperature: 26.3,
    flowRate: 2.1, totalFlow: 1245, pumpCurrent: 2.8, vibration: false,
    floatLow: false, floatHigh: false,
  },
  pump:    { running: true },
  ml: {
    pumpHealthScore: 82, waterQualityScore: 78, predictedRUL: 299,
    predictedDemand: 340, leakage: false, theft: false,
  },
  alerts:  { latest: 'NONE', leakage: false, theft: false, vibration: false },
};

export function useHydroXData() {
  const [data,       setData]       = useState(DEMO_DATA);
  const [history,    setHistory]    = useState([]);
  const [connected,  setConnected]  = useState(false);
  const [lastUpdate, setLastUpdate] = useState(Date.now());

  // Firebase real-time listener
  useEffect(() => {
    const dbRef = ref(db, '/hydrox');
    const unsubscribe = onValue(dbRef, (snap) => {
      const val = snap.val();
      if (val) {
        setData(val);
        setConnected(true);
        setLastUpdate(Date.now());
        // Append to history (keep last 100 points)
        setHistory(prev => {
          const entry = { ...val.sensors, timestamp: Date.now() };
          return [...prev.slice(-99), entry];
        });
      }
    }, () => {
      // Firebase error – use demo mode with simulated updates
      setConnected(false);
    });
    return () => unsubscribe();
  }, []);

  // Simulate data changes in demo mode
  useEffect(() => {
    if (connected) return;
    const id = setInterval(() => {
      setData(prev => {
        const level = Math.max(5, Math.min(99, (prev.sensors?.waterLevel || 67) +
          (Math.random() - 0.48) * 2));
        const tds   = Math.max(50, Math.min(800, (prev.sensors?.tds || 284) +
          (Math.random() - 0.5) * 10));
        const temp  = 24 + Math.sin(Date.now() / 100000) * 4 + Math.random() * 0.5;
        const flow  = Math.max(0, 2 + Math.random() * 2 - 0.5);
        const curr  = 2.5 + Math.random() * 0.8;
        const health= Math.max(20, Math.min(100, (prev.ml?.pumpHealthScore || 82) + (Math.random() - 0.5)));
        return {
          ...prev,
          sensors: { ...prev.sensors, waterLevel: level, tds, temperature: temp, flowRate: flow, pumpCurrent: curr },
          ml: { ...prev.ml, pumpHealthScore: health, predictedDemand: 300 + Math.random() * 100 },
        };
      });
      setLastUpdate(Date.now());
      setHistory(prev => {
        const s = data.sensors;
        return [...prev.slice(-99), { ...s, timestamp: Date.now() }];
      });
    }, 3000);
    return () => clearInterval(id);
  }, [connected]);

  const togglePump = useCallback(async () => {
    const isOn = data.pump?.running;
    if (connected) {
      await set(ref(db, '/hydrox/commands/pump'), isOn ? 'off' : 'on');
    } else {
      setData(prev => ({ ...prev, pump: { running: !prev.pump?.running } }));
    }
  }, [connected, data.pump]);

  return { data, history, connected, lastUpdate, togglePump };
}
