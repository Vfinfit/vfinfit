import React, { useRef, useState, useCallback } from 'react';

export default function SpecularButton({
  children,
  size = 'md',
  radius = 18,
  tint = '#ffffff',
  tintOpacity = 0,
  blur = 0,
  textColor = '#f5f5f5',
  lineColor = '#ffffff',
  baseColor = '#525252',
  intensity = 1,
  shineSize = 10,
  shineFade = 40,
  thickness = 1,
  speed = 0.35,
  followMouse = false,
  proximity = 250,
  autoAnimate = false,
  onClick,
  className = '',
  type = 'button',
}) {
  const btnRef = useRef(null);
  const [shine, setShine] = useState({ x: 50, y: 50, opacity: 0 });

  const sizes = {
    sm: 'px-4 py-2 text-xs',
    md: 'px-6 py-2.5 text-sm',
    lg: 'px-8 py-3.5 text-base',
    xl: 'px-10 py-4 text-lg',
  };

  const handleMouseMove = useCallback((e) => {
    if (!btnRef.current) return;
    const rect = btnRef.current.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;
    setShine({ x, y, opacity: intensity });
  }, [intensity]);

  const handleMouseLeave = useCallback(() => {
    setShine(prev => ({ ...prev, opacity: 0 }));
  }, []);

  return (
    <button
      ref={btnRef}
      type={type}
      onClick={onClick}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      className={`relative overflow-hidden font-bold tracking-wide cursor-pointer select-none transition-all duration-300 ${sizes[size] || sizes.md} ${className}`}
      style={{
        borderRadius: `${radius}px`,
        border: `${thickness}px solid ${lineColor}22`,
        backgroundColor: baseColor,
        color: textColor,
        backdropFilter: blur ? `blur(${blur}px)` : undefined,
      }}
    >
      {/* Specular shine overlay */}
      <span
        className="absolute inset-0 pointer-events-none transition-opacity"
        style={{
          background: `radial-gradient(circle ${shineSize * 8}px at ${shine.x}% ${shine.y}%, ${tint}${Math.round(Math.min(1, tintOpacity + 0.35) * 255).toString(16).padStart(2, '0')}, transparent ${shineFade}%)`,
          opacity: shine.opacity,
          transitionDuration: `${speed}s`,
          mixBlendMode: 'overlay',
        }}
      />

      {/* Top edge specular line */}
      <span
        className="absolute top-0 left-0 right-0 h-px pointer-events-none"
        style={{
          background: `linear-gradient(90deg, transparent, ${lineColor}40 ${shine.x}%, transparent)`,
          opacity: shine.opacity * 0.7,
          transitionDuration: `${speed}s`,
        }}
      />

      {/* Content */}
      <span className="relative z-10 flex items-center justify-center gap-2">
        {children}
      </span>
    </button>
  );
}
