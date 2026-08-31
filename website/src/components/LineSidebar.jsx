import React, { useState, useRef, useCallback } from 'react';

export default function LineSidebar({
  items = [],
  accentColor = '#2563eb',
  textColor = '#64748b',
  markerColor = '#cbd5e1',
  showIndex = false,
  showMarker = false,
  proximityRadius = 100,
  maxShift = 30,
  falloff = 'smooth',
  markerLength = 60,
  markerGap = 0,
  tickScale = 0.5,
  scaleTick = false,
  itemGap = 20,
  fontSize = 1.0,
  smoothing = 100,
  defaultActive = 0,
  activeIndex: propActiveIndex,
  onItemClick,
  className = '',
}) {
  const [internalActiveIndex, setInternalActiveIndex] = useState(defaultActive);
  const activeIndex = propActiveIndex !== undefined ? propActiveIndex : internalActiveIndex;
  const [mouseY, setMouseY] = useState(-1);
  const containerRef = useRef(null);
  const itemRefs = useRef([]);

  const handleMouseMove = useCallback((e) => {
    if (!containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    setMouseY(e.clientY - rect.top);
  }, []);

  const handleMouseLeave = useCallback(() => {
    setMouseY(-1);
  }, []);

  const handleClick = (index) => {
    setInternalActiveIndex(index);
    if (onItemClick) onItemClick(index, items[index]);
  };

  const getItemShift = (index) => {
    if (mouseY < 0 || !itemRefs.current[index]) return 0;
    const itemRect = itemRefs.current[index]?.getBoundingClientRect();
    const containerRect = containerRef.current?.getBoundingClientRect();
    if (!itemRect || !containerRect) return 0;

    const itemCenterY = itemRect.top + itemRect.height / 2 - containerRect.top;
    const distance = Math.abs(mouseY - itemCenterY);

    if (distance > proximityRadius) return 0;

    const ratio = 1 - distance / proximityRadius;
    const eased = falloff === 'smooth' ? ratio * ratio * (3 - 2 * ratio) : ratio;
    return eased * maxShift;
  };

  return (
    <nav
      ref={containerRef}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      className={`relative flex flex-col select-none ${className}`}
      style={{ gap: `${itemGap}px` }}
    >
      {/* Vertical line */}
      {showMarker && (
        <div
          className="absolute left-0 top-0 bottom-0 w-px"
          style={{ backgroundColor: markerColor, marginLeft: markerGap }}
        />
      )}

      {/* Active marker */}
      {showMarker && itemRefs.current[activeIndex] && (
        <div
          className="absolute left-0 transition-all duration-300 ease-out"
          style={{
            width: '2.5px',
            height: `${markerLength * (scaleTick ? tickScale : 1)}%`,
            backgroundColor: accentColor,
            marginLeft: markerGap,
            top: `${(activeIndex / items.length) * 100}%`,
            boxShadow: `0 0 10px ${accentColor}60`,
          }}
        />
      )}

      {items.map((label, index) => {
        const isActive = index === activeIndex;
        const shift = getItemShift(index);

        return (
          <button
            key={index}
            ref={(el) => (itemRefs.current[index] = el)}
            onClick={() => handleClick(index)}
            className="flex items-center gap-3 text-left cursor-pointer transition-all group py-1"
            style={{
              paddingLeft: showMarker ? `${markerGap + 16}px` : '0',
              transform: `translateX(${shift}px)`,
              transitionDuration: `${smoothing}ms`,
              transitionTimingFunction: 'cubic-bezier(0.16, 1, 0.3, 1)',
            }}
          >
            {showIndex && (
              <span
                className="font-mono text-xs font-bold transition-colors duration-200"
                style={{ color: isActive ? accentColor : `${markerColor}` }}
              >
                {String(index + 1).padStart(2, '0')}
              </span>
            )}

            <span
              className="font-bold transition-colors duration-200"
              style={{
                fontSize: `${fontSize}rem`,
                color: isActive ? '#0f172a' : textColor,
              }}
            >
              {label}
            </span>

            {isActive && (
              <span
                className="w-2 h-2 rounded-full animate-pulse"
                style={{ backgroundColor: accentColor }}
              />
            )}
          </button>
        );
      })}
    </nav>
  );
}
