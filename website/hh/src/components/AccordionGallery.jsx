import React, { useState } from 'react';

export default function AccordionGallery({
  items = [],
  defaultIndex = 2,
  expandRatio = 0.52,
  trigger = 'hover',
  className = '',
}) {
  const [activeIndex, setActiveIndex] = useState(defaultIndex);

  const handleInteraction = (index) => {
    setActiveIndex(index);
  };

  const totalItems = items.length;
  if (totalItems === 0) return null;

  const collapsedRatio = (1 - expandRatio) / (totalItems - 1);

  return (
    <div className={`flex w-full h-full gap-2 ${className}`}>
      {items.map((item, index) => {
        const isActive = index === activeIndex;
        const widthPercent = isActive
          ? expandRatio * 100
          : collapsedRatio * 100;

        return (
          <div
            key={index}
            className="relative overflow-hidden rounded-2xl cursor-pointer transition-all duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group"
            style={{
              width: `${widthPercent}%`,
              minWidth: 0,
            }}
            onClick={trigger === 'click' ? () => handleInteraction(index) : undefined}
            onMouseEnter={trigger === 'hover' ? () => handleInteraction(index) : undefined}
          >
            {/* Background Image — cover when collapsed, contain (full image) when active */}
            <img
              src={item.image}
              alt={item.label}
              className={`absolute inset-0 w-full h-full transition-all duration-700 group-hover:scale-105 ${
                isActive ? 'object-contain' : 'object-cover'
              }`}
              style={isActive
                ? { background: 'linear-gradient(135deg, #0f172a 0%, #1e293b 100%)' }
                : {}
              }
            />

            {/* Dark overlay */}
            <div
              className="absolute inset-0 transition-opacity duration-500"
              style={{
                background: isActive
                  ? 'linear-gradient(to top, rgba(0,0,0,0.7) 0%, rgba(0,0,0,0.1) 50%, transparent 100%)'
                  : 'linear-gradient(to top, rgba(0,0,0,0.85) 0%, rgba(0,0,0,0.5) 100%)',
              }}
            />

            {/* Label */}
            <div className="absolute bottom-0 left-0 right-0 p-4 md:p-6 z-10">
              <h3
                className={`font-bold text-white transition-all duration-500 ${
                  isActive ? 'text-xl md:text-2xl opacity-100 translate-y-0' : 'text-sm opacity-70 translate-y-1'
                }`}
              >
                {item.label}
              </h3>

              {isActive && item.link && (
                <a
                  href={item.link}
                  className="inline-flex items-center gap-1 mt-2 text-xs text-white/70 hover:text-white transition-colors"
                >
                  Explore →
                </a>
              )}
            </div>

            {/* Index number (collapsed state) */}
            {!isActive && (
              <div className="absolute top-4 left-1/2 -translate-x-1/2 text-[10px] font-mono text-white/40 z-10">
                {String(index + 1).padStart(2, '0')}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
