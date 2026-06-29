// src/components/AlertPanel.jsx
import React, { useState } from 'react';

const ALERT_TYPES = {
  LEAKAGE:   { icon: '💧', color: '#ff3860', label: 'Leakage Detected',       severity: 'CRITICAL' },
  THEFT:     { icon: '🚨', color: '#ff3860', label: 'Water Theft Alert',       severity: 'CRITICAL' },
  DRY_RUN:   { icon: '⚠️', color: '#ffb300', label: 'Dry Run Protection',      severity: 'WARNING' },
  VIBRATION: { icon: '📳', color: '#ffb300', label: 'Unusual Vibration',       severity: 'WARNING' },
  LOW_LEVEL: { icon: '📉', color: '#ffb300', label: 'Low Water Level',         severity: 'WARNING' },
  LOW_HEALTH:{ icon: '🔧', color: '#a259ff', label: 'Pump Health Low',         severity: 'MAINTENANCE' },
  NONE:      { icon: '✅', color: '#00ff9d', label: 'All Systems Nominal',     severity: 'OK' },
};

export default function AlertPanel({ alerts = {}, ml = {} }) {
  const [dismissed, setDismissed] = useState([]);
  const activeAlerts = [];

  if (alerts.leakage)           activeAlerts.push('LEAKAGE');
  if (alerts.theft)             activeAlerts.push('THEFT');
  if (alerts.vibration)         activeAlerts.push('VIBRATION');
  if (ml.pumpHealthScore < 30)  activeAlerts.push('LOW_HEALTH');

  const displayAlerts = activeAlerts.length > 0
    ? activeAlerts.filter(a => !dismissed.includes(a))
    : ['NONE'];

  const hasCritical = activeAlerts.some(a => ALERT_TYPES[a]?.severity === 'CRITICAL');

  return (
    <div className="panel" style={{ padding: '16px', height: '100%' }}>
      {/* Header */}
      <div style={{
        display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '14px'
      }}>
        <div style={{
          width: '8px', height: '8px', borderRadius: '50%',
          background: hasCritical ? '#ff3860' : '#00ff9d',
          boxShadow: hasCritical ? '0 0 12px #ff3860' : '0 0 12px #00ff9d',
          animation: hasCritical ? 'blink 1s infinite' : 'none'
        }} />
        <span style={{
          fontFamily: 'Orbitron', fontSize: '12px', letterSpacing: '2px',
          color: '#6ca3bf'
        }}>
          SYSTEM ALERTS
        </span>
        {activeAlerts.length > 0 && (
          <span style={{
            marginLeft: 'auto', background: '#ff386022',
            border: '1px solid #ff386066', borderRadius: '12px',
            padding: '2px 8px', fontSize: '11px', color: '#ff3860'
          }}>
            {activeAlerts.length} ACTIVE
          </span>
        )}
      </div>

      {/* Alerts list */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
        {displayAlerts.map(alertKey => {
          const a = ALERT_TYPES[alertKey] || ALERT_TYPES.NONE;
          return (
            <div key={alertKey} style={{
              display: 'flex', alignItems: 'center', gap: '10px',
              padding: '10px 12px', borderRadius: '10px',
              background: `${a.color}11`,
              border: `1px solid ${a.color}44`,
              position: 'relative', overflow: 'hidden',
            }}>
              {/* Scan line */}
              {alertKey !== 'NONE' && (
                <div style={{
                  position: 'absolute', left: 0, right: 0,
                  height: '1px', background: `${a.color}55`,
                  animation: 'scan-line 2s linear infinite'
                }} />
              )}
              <span style={{ fontSize: '18px' }}>{a.icon}</span>
              <div style={{ flex: 1 }}>
                <div style={{
                  fontSize: '13px', fontWeight: 700, color: a.color,
                  fontFamily: 'Rajdhani'
                }}>
                  {a.label}
                </div>
                <div style={{ fontSize: '10px', color: '#6ca3bf', letterSpacing: '1px' }}>
                  {a.severity} · {new Date().toLocaleTimeString()}
                </div>
              </div>
              {alertKey !== 'NONE' && (
                <button
                  onClick={() => setDismissed(prev => [...prev, alertKey])}
                  style={{
                    background: 'none', border: `1px solid ${a.color}55`,
                    color: a.color, cursor: 'pointer', borderRadius: '6px',
                    padding: '2px 8px', fontSize: '10px', fontFamily: 'Rajdhani'
                  }}
                >
                  ACK
                </button>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
