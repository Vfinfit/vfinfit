import React, { useState } from 'react';
import { ShieldCheck, Scale, Eye, Lock, AlertTriangle, ArrowRight } from 'lucide-react';

const defaultPillars = [
  {
    id: 'deposit-protection',
    number: '01',
    label: 'Deposit Protection',
    image: '/deposit-protection.webp',
    icon: ShieldCheck,
    pageId: 'deposit-protection',
  },
  {
    id: 'licensing',
    number: '02',
    label: 'Regulatory Licensing',
    image: '/regulatory-licensing.webp',
    icon: Scale,
    pageId: 'licensing',
  },
  {
    id: 'fees',
    number: '03',
    label: 'Fee Transparency',
    image: '/fee-transparency.webp',
    icon: Eye,
    pageId: 'fees',
  },
  {
    id: 'security',
    number: '04',
    label: 'Enterprise Security',
    image: '/enterprise-security.webp',
    icon: Lock,
    pageId: 'security',
  },
  {
    id: 'risk-disclosures',
    number: '05',
    label: 'Risk Disclosures',
    image: '/risk-disclosure.webp',
    icon: AlertTriangle,
    pageId: 'risk-disclosures',
  },
];

export default function AccordionGallery({
  items = defaultPillars,
  defaultIndex = 0,
  expandRatio = 0.65,
  trigger = 'hover',
  className = '',
  setActivePage,
}) {
  const [activeIndex, setActiveIndex] = useState(defaultIndex);

  const totalItems = items.length;
  if (totalItems === 0) return null;

  const collapsedRatio = (1 - expandRatio) / (totalItems - 1);

  return (
    <div className={`flex w-full h-full gap-2 sm:gap-3 ${className}`}>
      {items.map((item, index) => {
        const isActive = index === activeIndex;
        const widthPercent = isActive
          ? expandRatio * 100
          : collapsedRatio * 100;
        const Icon = item.icon || ShieldCheck;

        return (
          <div
            key={item.id || index}
            onClick={() => setActiveIndex(index)}
            onMouseEnter={trigger === 'hover' ? () => setActiveIndex(index) : undefined}
            className={`relative overflow-hidden rounded-3xl transition-all duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] select-none cursor-pointer border ${
              isActive
                ? 'border-blue-500/50 shadow-2xl shadow-blue-950/50'
                : 'border-slate-800/80 hover:border-slate-600 bg-slate-950'
            }`}
            style={{
              width: `${widthPercent}%`,
              minWidth: 0,
            }}
          >
            {/* Background Image: Crystal clear actual image with contain/cover */}
            <img
              src={item.image}
              alt={item.label}
              className={`absolute inset-0 w-full h-full transition-all duration-700 ${
                isActive
                  ? 'object-contain bg-[#071330]'
                  : 'object-cover opacity-40 group-hover:opacity-60 scale-105'
              }`}
            />

            {/* Dark overlay for contrast */}
            <div
              className={`absolute inset-0 transition-opacity duration-500 pointer-events-none ${
                isActive
                  ? 'bg-gradient-to-t from-slate-950/90 via-transparent to-transparent'
                  : 'bg-gradient-to-t from-slate-950/95 via-slate-950/80 to-slate-950/60'
              }`}
            />

            {/* ================= ACTIVE STATE BOTTOM BAR ================= */}
            {isActive ? (
              <div className="absolute bottom-0 left-0 right-0 p-5 sm:p-6 z-20 flex items-center justify-between">
                <div>
                  <h3 className="text-xl sm:text-2xl font-black text-white font-['Outfit'] drop-shadow-md">
                    {item.label}
                  </h3>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      if (setActivePage && item.pageId) {
                        setActivePage(item.pageId);
                      }
                    }}
                    className="inline-flex items-center gap-1.5 mt-1 text-xs font-bold text-blue-400 hover:text-blue-300 transition-colors"
                  >
                    <span>Explore</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>

                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    if (setActivePage && item.pageId) {
                      setActivePage(item.pageId);
                    }
                  }}
                  className="hidden sm:inline-flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold rounded-xl shadow-lg transition-all hover:scale-105"
                >
                  <span>Explore {item.label}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : (
              /* ================= COLLAPSED STATE ================= */
              <div className="absolute inset-0 p-3 sm:p-4 flex flex-col items-center justify-between z-10 text-center pointer-events-none">
                <span className="text-[11px] font-mono font-bold text-slate-400">
                  {item.number || String(index + 1).padStart(2, '0')}
                </span>

                <div className="w-9 h-9 rounded-xl bg-slate-900/80 border border-slate-700/60 flex items-center justify-center text-slate-300 shadow-md">
                  <Icon className="w-4 h-4" />
                </div>

                <div className="py-2">
                  <span className="text-[11px] font-extrabold text-slate-300 tracking-wide writing-vertical rotate-180 block">
                    {item.label}
                  </span>
                </div>

                <div className="w-1.5 h-1.5 rounded-full bg-slate-600" />
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
