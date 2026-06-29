// src/components/TankVisualization3D.jsx
import React, { useEffect, useRef, useState } from 'react';

export default function TankVisualization3D({ level = 67, pumpRunning = false }) {
  const [animatedLevel, setAnimatedLevel] = useState(0);
  const rafRef = useRef(null);
  const currentRef = useRef(0);

  useEffect(() => {
    const target = Math.max(2, Math.min(100, level));
    const animate = () => {
      const diff = target - currentRef.current;
      if (Math.abs(diff) > 0.3) {
        currentRef.current += diff * 0.04;
        setAnimatedLevel(currentRef.current);
        rafRef.current = requestAnimationFrame(animate);
      } else {
        currentRef.current = target;
        setAnimatedLevel(target);
      }
    };
    rafRef.current = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(rafRef.current);
  }, [level]);

  const pct = animatedLevel;
  const waterColor = pct > 70 ? '#00d4ff' : pct > 30 ? '#00a8cc' : '#ff6b6b';
  const glowColor  = pct > 70 ? '#00d4ff' : pct > 30 ? '#00a8cc' : '#ff3860';

  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '12px' }}>
      {/* 3D Tank SVG */}
      <svg viewBox="0 0 200 340" style={{ width: '160px', filter: `drop-shadow(0 0 18px ${glowColor}88)` }}>
        <defs>
          <linearGradient id="tankBody" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%"   stopColor="#0a2a3d" />
            <stop offset="40%"  stopColor="#0d3a54" />
            <stop offset="100%" stopColor="#071e2e" />
          </linearGradient>
          <linearGradient id="waterGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%"   stopColor={waterColor} stopOpacity="0.9" />
            <stop offset="100%" stopColor={waterColor} stopOpacity="0.4" />
          </linearGradient>
          <linearGradient id="tankTop" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%"   stopColor="#1a5a80" />
            <stop offset="100%" stopColor="#0d3a54" />
          </linearGradient>
          <linearGradient id="shineGrad" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%"   stopColor="#ffffff" stopOpacity="0" />
            <stop offset="30%"  stopColor="#ffffff" stopOpacity="0.08" />
            <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
          </linearGradient>
          <clipPath id="tankClip">
            <rect x="30" y="30" width="140" height="260" rx="8" />
          </clipPath>
          <filter id="blur2">
            <feGaussianBlur stdDeviation="2" />
          </filter>
        </defs>

        {/* Tank shadow */}
        <ellipse cx="100" cy="330" rx="65" ry="8" fill="#000000" opacity="0.4" />

        {/* Tank body back */}
        <rect x="30" y="30" width="140" height="260" rx="10" fill="url(#tankBody)"
              stroke="#00d4ff33" strokeWidth="1.5" />

        {/* Water fill (clipped) */}
        <g clipPath="url(#tankClip)">
          <rect
            x="30"
            y={30 + 260 * (1 - pct / 100)}
            width="140"
            height={260 * pct / 100}
            fill="url(#waterGrad)"
            style={{ transition: 'y 0.1s, height 0.1s' }}
          />
          {/* Animated wave */}
          <g style={{
            transform: `translateY(${30 + 260 * (1 - pct / 100)}px)`,
            transition: 'transform 0.1s'
          }}>
            <WavePath color={waterColor} />
          </g>
          {/* Bubbles when pump on */}
          {pumpRunning && <Bubbles />}
        </g>

        {/* Shine overlay */}
        <rect x="30" y="30" width="140" height="260" rx="10" fill="url(#shineGrad)" />

        {/* Level markers */}
        {[25, 50, 75].map(m => (
          <g key={m}>
            <line x1="30" y1={30 + 260 * (1 - m / 100)}
                  x2="42" y2={30 + 260 * (1 - m / 100)}
                  stroke="#00d4ff55" strokeWidth="1.5" />
            <text x="16" y={34 + 260 * (1 - m / 100)}
                  fill="#00d4ff88" fontSize="9" fontFamily="Orbitron,monospace">{m}%</text>
          </g>
        ))}

        {/* Tank lid 3D effect */}
        <ellipse cx="100" cy="30" rx="70" ry="10" fill="url(#tankTop)"
                 stroke="#00d4ff44" strokeWidth="1" />
        <ellipse cx="100" cy="30" rx="60" ry="7" fill="#0d3a54"
                 stroke="#00d4ff22" strokeWidth="0.5" />

        {/* Inlet pipe */}
        <rect x="88" y="10" width="24" height="22" rx="4" fill="#0a2a3d"
              stroke="#00d4ff44" strokeWidth="1" />
        <rect x="94" y="4" width="12" height="10" rx="2" fill="#0d3a54"
              stroke="#00d4ff33" strokeWidth="1" />

        {/* Outlet pipe */}
        <rect x="160" y="250" width="30" height="14" rx="3" fill="#0a2a3d"
              stroke="#00d4ff44" strokeWidth="1" />
        {pumpRunning && (
          <circle cx="195" cy="257" r="4" fill={waterColor} opacity="0.8">
            <animate attributeName="opacity" values="0.8;0.2;0.8" dur="1s" repeatCount="indefinite" />
          </circle>
        )}

        {/* Sensor probe */}
        <line x1="100" y1="30" x2="100" y2="290" stroke="#00d4ff33" strokeWidth="1"
              strokeDasharray="4,4" />
        <circle cx="100" cy="290" r="4" fill="#00d4ff" opacity="0.8">
          <animate attributeName="opacity" values="0.8;0.3;0.8" dur="2s" repeatCount="indefinite" />
        </circle>

        {/* Level reading label */}
        <rect x="55" y={Math.max(50, Math.min(250, 30 + 260 * (1 - pct / 100) - 18))}
              width="90" height="18" rx="9"
              fill="#000000" opacity="0.6" />
        <text
          x="100"
          y={Math.max(63, Math.min(263, 30 + 260 * (1 - pct / 100) - 4))}
          textAnchor="middle" fill={waterColor} fontSize="11"
          fontFamily="Orbitron,monospace" fontWeight="700"
        >
          {pct.toFixed(1)}%
        </text>
      </svg>

      {/* Labels */}
      <div style={{ textAlign: 'center' }}>
        <div style={{
          fontFamily: 'Orbitron', fontSize: '13px', color: waterColor,
          textShadow: `0 0 12px ${waterColor}`,
          letterSpacing: '2px'
        }}>
          WATER LEVEL
        </div>
        <div style={{ fontSize: '11px', color: '#6ca3bf', marginTop: '2px' }}>
          {pct >= 80 ? '🟢 FULL' : pct >= 30 ? '🟡 NORMAL' : '🔴 LOW'}
        </div>
      </div>
    </div>
  );
}

function WavePath({ color }) {
  return (
    <svg viewBox="0 0 300 20" width="300" style={{ display: 'block', marginTop: '-10px' }}>
      <path fill={color} opacity="0.6">
        <animate
          attributeName="d"
          dur="2s"
          repeatCount="indefinite"
          values="
            M0,10 C50,0 100,20 150,10 C200,0 250,20 300,10 L300,20 L0,20 Z;
            M0,10 C50,20 100,0 150,10 C200,20 250,0 300,10 L300,20 L0,20 Z;
            M0,10 C50,0 100,20 150,10 C200,0 250,20 300,10 L300,20 L0,20 Z
          "
        />
      </path>
    </svg>
  );
}

function Bubbles() {
  const bubbles = [
    { x: 60, delay: 0,   dur: 3 },
    { x: 90, delay: 0.8, dur: 2.5 },
    { x: 120, delay: 1.5, dur: 3.5 },
    { x: 145, delay: 0.3, dur: 2 },
  ];
  return (
    <g>
      {bubbles.map((b, i) => (
        <circle key={i} cx={b.x} cy="280" r="3" fill="#ffffff" opacity="0.3">
          <animateTransform attributeName="transform" type="translate"
            values={`0,0; ${(Math.random()-0.5)*10},-240`}
            dur={`${b.dur}s`} begin={`${b.delay}s`} repeatCount="indefinite" />
          <animate attributeName="opacity" values="0.3;0;0.3" dur={`${b.dur}s`}
            begin={`${b.delay}s`} repeatCount="indefinite" />
        </circle>
      ))}
    </g>
  );
}
