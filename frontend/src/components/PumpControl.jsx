// src/components/PumpControl.jsx
import React, { useState } from 'react';

export default function PumpControl({
  running = false, current = 2.5, healthScore = 82,
  rul = 299, onToggle
}) {
  const [loading, setLoading] = useState(false);

  const handleToggle = async () => {
    setLoading(true);
    await onToggle?.();
    setTimeout(() => setLoading(false), 800);
  };

  const healthColor = healthScore > 70 ? '#00ff9d' : healthScore > 40 ? '#ffb300' : '#ff3860';
  const statusColor = running ? '#00ff9d' : '#6ca3bf';

  return (
    <div className="panel" style={{ padding: '20px', height: '100%' }}>
      <div style={{
        fontFamily: 'Orbitron', fontSize: '12px', letterSpacing: '2px',
        color: '#6ca3bf', marginBottom: '16px'
      }}>
        PUMP CONTROL
      </div>

      {/* Status indicator */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '16px', marginBottom: '20px' }}>
        {/* Animated pump icon */}
        <div style={{ position: 'relative', width: '64px', height: '64px' }}>
          <svg viewBox="0 0 64 64" width="64" height="64">
            <defs>
              <radialGradient id="pumpGrad">
                <stop offset="0%" stopColor={statusColor} stopOpacity="0.3" />
                <stop offset="100%" stopColor={statusColor} stopOpacity="0" />
              </radialGradient>
            </defs>
            {/* Glow rings */}
            {running && [1, 2, 3].map(r => (
              <circle key={r} cx="32" cy="32" r={14 + r * 8}
                fill="none" stroke={statusColor} strokeWidth="1" opacity={0.3 / r}>
                <animate attributeName="r" values={`${14 + r * 8};${18 + r * 8};${14 + r * 8}`}
                  dur={`${1.5 + r * 0.5}s`} repeatCount="indefinite" />
                <animate attributeName="opacity" values={`${0.3/r};${0.1/r};${0.3/r}`}
                  dur={`${1.5 + r * 0.5}s`} repeatCount="indefinite" />
              </circle>
            ))}
            {/* Pump body */}
            <circle cx="32" cy="32" r="14" fill={`${statusColor}22`}
              stroke={statusColor} strokeWidth="2" />
            {/* Pump blades */}
            <g style={{
              transformOrigin: '32px 32px',
              animation: running ? 'spin-slow 2s linear infinite' : 'none'
            }}>
              {[0, 60, 120, 180, 240, 300].map((angle, i) => (
                <line key={i}
                  x1="32" y1="32"
                  x2={32 + 11 * Math.cos(angle * Math.PI / 180)}
                  y2={32 + 11 * Math.sin(angle * Math.PI / 180)}
                  stroke={statusColor} strokeWidth="2.5" strokeLinecap="round"
                />
              ))}
            </g>
            <circle cx="32" cy="32" r="4" fill={statusColor}
              style={{ filter: `drop-shadow(0 0 6px ${statusColor})` }} />
          </svg>
        </div>

        <div>
          <div style={{
            fontFamily: 'Orbitron', fontSize: '18px', fontWeight: 700,
            color: statusColor, textShadow: `0 0 12px ${statusColor}`
          }}>
            {running ? 'RUNNING' : 'STOPPED'}
          </div>
          <div style={{ fontSize: '12px', color: '#6ca3bf', marginTop: '2px' }}>
            {current.toFixed(2)} A  ·  {running ? `${(current * 220 / 1000).toFixed(2)} kW` : '0 W'}
          </div>
        </div>
      </div>

      {/* Stats row */}
      <div style={{
        display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', marginBottom: '16px'
      }}>
        {[
          { label: 'Health Score', value: `${healthScore.toFixed(0)}%`, color: healthColor },
          { label: 'RUL',          value: `${Math.round(rul)}d`,        color: '#00d4ff' },
          { label: 'Current Draw', value: `${current.toFixed(1)} A`,    color: '#a259ff' },
          { label: 'Est. Power',   value: `${(current * 220 / 1000).toFixed(3)} kW`, color: '#ffb300' },
        ].map(s => (
          <div key={s.label} style={{
            background: '#0a2a3d', borderRadius: '8px', padding: '8px 12px',
            border: `1px solid ${s.color}33`
          }}>
            <div style={{ fontSize: '10px', color: '#6ca3bf', letterSpacing: '1px' }}>
              {s.label}
            </div>
            <div style={{
              fontFamily: 'Orbitron', fontSize: '14px', color: s.color,
              textShadow: `0 0 8px ${s.color}`, marginTop: '2px'
            }}>
              {s.value}
            </div>
          </div>
        ))}
      </div>

      {/* Toggle button */}
      <button
        onClick={handleToggle}
        disabled={loading}
        style={{
          width: '100%', padding: '12px',
          background: running
            ? 'linear-gradient(135deg, #ff386022, #ff386011)'
            : 'linear-gradient(135deg, #00ff9d22, #00ff9d11)',
          border: `2px solid ${running ? '#ff3860' : '#00ff9d'}`,
          borderRadius: '10px', cursor: loading ? 'not-allowed' : 'pointer',
          fontFamily: 'Orbitron', fontSize: '13px', fontWeight: 700, letterSpacing: '2px',
          color: running ? '#ff3860' : '#00ff9d',
          textShadow: `0 0 12px ${running ? '#ff3860' : '#00ff9d'}`,
          transition: 'all 0.2s ease',
          opacity: loading ? 0.6 : 1,
        }}
      >
        {loading ? 'PROCESSING…' : running ? '⏹ STOP PUMP' : '▶ START PUMP'}
      </button>
    </div>
  );
}
