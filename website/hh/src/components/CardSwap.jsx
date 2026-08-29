import React, { useState, useEffect, useRef } from 'react';

export function Card({ children, className = '' }) {
  return (
    <div className={`w-full h-full ${className}`}>
      {children}
    </div>
  );
}

export default function CardSwap({
  children,
  cardDistance = 60,
  verticalDistance = 70,
  delay = 5000,
  pauseOnHover = false,
  className = '',
}) {
  const cards = React.Children.toArray(children);
  const [order, setOrder] = useState(cards.map((_, i) => i));
  const [isPaused, setIsPaused] = useState(false);
  const intervalRef = useRef(null);

  useEffect(() => {
    const cycle = () => {
      setOrder(prev => {
        const next = [...prev];
        const front = next.shift();
        next.push(front);
        return next;
      });
    };

    if (!isPaused) {
      intervalRef.current = setInterval(cycle, delay);
    }

    return () => clearInterval(intervalRef.current);
  }, [delay, isPaused]);

  return (
    <div
      className={`relative w-full h-full flex items-center justify-center ${className}`}
      onMouseEnter={pauseOnHover ? () => setIsPaused(true) : undefined}
      onMouseLeave={pauseOnHover ? () => setIsPaused(false) : undefined}
    >
      {order.map((cardIndex, stackPos) => {
        const totalCards = cards.length;
        const depth = stackPos;
        const xOffset = depth * cardDistance;
        const yOffset = depth * -verticalDistance * 0.15;
        const scale = 1 - depth * 0.06;
        const zIndex = totalCards - stackPos;
        const cardOpacity = 1 - depth * 0.15;

        return (
          <div
            key={cardIndex}
            className="absolute transition-all duration-700 ease-[cubic-bezier(0.16,1,0.3,1)]"
            style={{
              transform: `translateX(${xOffset}px) translateY(${yOffset}px) scale(${scale})`,
              zIndex,
              opacity: Math.max(0.3, cardOpacity),
              width: '80%',
              maxWidth: '400px',
            }}
          >
            <div className="bg-white border border-slate-200/90 rounded-2xl overflow-hidden shadow-xl p-6 text-slate-800">
              {cards[cardIndex]}
            </div>
          </div>
        );
      })}
    </div>
  );
}
