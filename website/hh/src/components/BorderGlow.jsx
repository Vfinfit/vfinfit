import React, { useRef, useState, useCallback } from 'react';

export default function BorderGlow({
  children,
  edgeSensitivity = 30,
  glowColor = '59 130 246',
  backgroundColor = '#ffffff',
  borderRadius = 24,
  glowRadius = 40,
  glowIntensity = 0.8,
  coneSpread = 25,
  animated = false,
  colors = ['#3b82f6', '#10b981', '#6366f1'],
  className = '',
}) {
  const containerRef = useRef(null);
  const [glow, setGlow] = useState({ x: 50, y: 50, opacity: 0, angle: 0 });

  const handleMouseMove = useCallback((e) => {
    if (!containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const w = rect.width;
    const h = rect.height;

    // Detect proximity to edges
    const distTop = y;
    const distBottom = h - y;
    const distLeft = x;
    const distRight = w - x;
    const minDist = Math.min(distTop, distBottom, distLeft, distRight);
    const edgeProximity = Math.max(0, 1 - minDist / edgeSensitivity);

    const pctX = (x / w) * 100;
    const pctY = (y / h) * 100;
    const angle = Math.atan2(y - h / 2, x - w / 2) * (180 / Math.PI);

    setGlow({
      x: pctX,
      y: pctY,
      opacity: edgeProximity * glowIntensity,
      angle,
    });
  }, [edgeSensitivity, glowIntensity]);

  const handleMouseLeave = useCallback(() => {
    setGlow(prev => ({ ...prev, opacity: 0 }));
  }, []);

  // Build conic gradient from colors array
  const conicColors = colors.map((c, i) => {
    const pos = (i / colors.length) * 360;
    return `${c} ${pos}deg`;
  }).join(', ');

  return (
    <div
      ref={containerRef}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      className={`relative group ${className}`}
      style={{ borderRadius: `${borderRadius}px` }}
    >
      {/* Outer glow border layer */}
      <div
        className="absolute -inset-[2px] transition-opacity duration-300 pointer-events-none"
        style={{
          borderRadius: `${borderRadius + 2}px`,
          opacity: glow.opacity,
          background: `conic-gradient(from ${glow.angle}deg at ${glow.x}% ${glow.y}%, ${conicColors}, ${colors[0]})`,
          filter: `blur(${glowRadius / 5}px)`,
        }}
      />

      {/* Radial glow halo */}
      <div
        className="absolute -inset-3 transition-opacity duration-500 pointer-events-none"
        style={{
          borderRadius: `${borderRadius + 12}px`,
          opacity: glow.opacity * 0.35,
          background: `radial-gradient(circle ${glowRadius * 5}px at ${glow.x}% ${glow.y}%, rgb(${glowColor} / 0.35), transparent 70%)`,
        }}
      />

      {/* Static subtle border */}
      <div
        className="absolute inset-0 pointer-events-none border border-slate-200 shadow-sm"
        style={{ borderRadius: `${borderRadius}px` }}
      />

      {/* Content container */}
      <div
        className="relative z-10"
        style={{
          borderRadius: `${borderRadius}px`,
          backgroundColor,
          overflow: 'hidden',
        }}
      >
        {children}
      </div>
    </div>
  );
}
