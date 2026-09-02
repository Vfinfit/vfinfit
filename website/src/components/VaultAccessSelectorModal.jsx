import React, { useState, useCallback, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  X,
  ArrowRight,
  Shield,
  Layers,
  Store,
  UserCheck,
  Building2,
  Lock,
  ChevronRight,
  Sparkles,
  Command,
  KeyRound
} from 'lucide-react';

const ease = [0.22, 1, 0.36, 1];

/**
 * Rolling staggered character text component adapted from liquid-morph reference
 */
function RollingTitle({ text, isHovered }) {
  const chars = text.split('');

  return (
    <span className="inline-flex items-center">
      {chars.map((char, i) => (
        <span
          key={i}
          className="inline-block overflow-hidden"
          style={{ height: '1.2em' }}
        >
          <span
            className="flex flex-col transition-transform"
            style={{
              transitionDuration: isHovered ? '400ms' : '250ms',
              transitionDelay: `${i * 18}ms`,
              transform: isHovered ? 'translateY(-50%)' : 'translateY(0%)',
              transitionTimingFunction: 'cubic-bezier(0.22, 1, 0.36, 1)',
            }}
          >
            <span className="block" style={{ height: '1.2em', lineHeight: '1.2em' }}>
              {char === ' ' ? '\u00A0' : char}
            </span>
            <span
              className="block text-blue-600 font-bold"
              style={{ height: '1.2em', lineHeight: '1.2em' }}
              aria-hidden
            >
              {char === ' ' ? '\u00A0' : char}
            </span>
          </span>
        </span>
      ))}
    </span>
  );
}

/**
 * Individual Access Card with Framer Motion hover & micro-interactions
 */
function AccessCard({
  title,
  subtitle,
  badge,
  icon: Icon,
  accentColor,
  onClick,
  index,
}) {
  const [hovered, setHovered] = useState(false);

  return (
    <motion.button
      type="button"
      onClick={onClick}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onFocus={() => setHovered(true)}
      onBlur={() => setHovered(false)}
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{
        duration: 0.45,
        delay: 0.08 + index * 0.06,
        ease,
      }}
      whileHover={{ y: -2, scale: 1.01 }}
      whileTap={{ scale: 0.985 }}
      className="w-full text-left p-4 sm:p-5 rounded-2xl bg-white hover:bg-slate-50/90 border border-slate-200/90 hover:border-blue-500/40 shadow-sm hover:shadow-md hover:shadow-blue-900/5 transition-all duration-200 group cursor-pointer relative overflow-hidden focus:outline-none focus:ring-2 focus:ring-blue-600/30"
    >
      {/* Subtle left accent bar on hover */}
      <span
        className="absolute left-0 top-0 bottom-0 w-1.5 bg-gradient-to-b from-blue-600 to-indigo-600 rounded-r-full transition-transform duration-300 ease-out origin-left"
        style={{
          transform: hovered ? 'scaleX(1)' : 'scaleX(0)',
        }}
      />

      <div className="flex items-start sm:items-center justify-between gap-3 sm:gap-4 pl-1">
        {/* Left: Icon & Content */}
        <div className="flex items-start sm:items-center gap-3.5 sm:gap-4 flex-1">
          <div
            className={`w-11 h-11 sm:w-12 sm:h-12 rounded-xl flex items-center justify-center flex-shrink-0 transition-transform duration-300 group-hover:scale-105 shadow-sm ${
              badge === 'OS'
                ? 'bg-slate-900 text-blue-400 group-hover:bg-blue-600 group-hover:text-white'
                : badge === 'STAFF'
                ? 'bg-blue-50 text-blue-700 group-hover:bg-[#13294B] group-hover:text-white'
                : 'bg-emerald-50 text-emerald-700 group-hover:bg-emerald-600 group-hover:text-white'
            }`}
          >
            <Icon className="w-5 h-5 sm:w-6 sm:h-6 transition-colors" />
          </div>

          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-base sm:text-lg font-bold text-slate-900 tracking-tight block">
                <RollingTitle text={title} isHovered={hovered} />
              </span>
              {badge && (
                <span className="px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider rounded-md bg-slate-100 text-slate-600 border border-slate-200 group-hover:border-blue-200 group-hover:bg-blue-50 group-hover:text-blue-700 transition-colors">
                  {badge}
                </span>
              )}
            </div>
            <p className="text-xs sm:text-[13px] text-slate-500 font-medium mt-0.5 leading-relaxed">
              {subtitle}
            </p>
          </div>
        </div>

        {/* Right: Arrow CTA */}
        <div className="w-8 h-8 rounded-xl bg-slate-100/80 group-hover:bg-blue-600 text-slate-400 group-hover:text-white flex items-center justify-center flex-shrink-0 transition-all duration-200 shadow-sm mt-1 sm:mt-0">
          <ArrowRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-0.5" />
        </div>
      </div>
    </motion.button>
  );
}

export default function VaultAccessSelectorModal({
  isOpen,
  onClose,
  onSelectCompanyOS,
  onSelectEmployeeKiosk,
  onSelectCustomer,
}) {
  const containerRef = useRef(null);

  // Keyboard navigation & Escape to close
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  // Prevent background body scroll when open
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/75 backdrop-blur-md">
        
        {/* Backdrop click dismiss */}
        <motion.div
          className="absolute inset-0"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          aria-hidden="true"
        />

        {/* Modal Window */}
        <motion.div
          ref={containerRef}
          role="dialog"
          aria-modal="true"
          aria-labelledby="vault-selector-title"
          initial={{ opacity: 0, scale: 0.95, y: 16 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 16 }}
          transition={{ duration: 0.35, ease }}
          className="relative w-full max-w-lg bg-white border border-slate-300/80 rounded-3xl shadow-2xl overflow-hidden text-slate-900 z-10"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Top Decorative Bar with Vfinfit Colors */}
          <div className="h-1.5 w-full bg-gradient-to-r from-[#0a194f] via-blue-600 to-emerald-500" />

          {/* Modal Header */}
          <div className="px-5 sm:px-7 pt-5 pb-4 bg-[#EDF1F6]/70 border-b border-[#D7DCE3]/80 flex items-center justify-between">
            <div>
              <div className="flex items-center gap-2 mb-0.5">
                <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[10px] font-black uppercase tracking-widest bg-blue-600 text-white rounded-md shadow-xs">
                  <Lock className="w-2.5 h-2.5" />
                  Vault
                </span>
                <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                  Vfinfit Security
                </span>
              </div>
              <h2
                id="vault-selector-title"
                className="text-lg sm:text-xl font-extrabold text-[#13294B] tracking-tight leading-tight"
              >
                OPEN VFINFIT VAULT
              </h2>
              <p className="text-xs font-semibold text-[#6B7686] mt-0.5">
                Select your access portal
              </p>
            </div>

            <button
              onClick={onClose}
              aria-label="Close access selector"
              className="p-2 rounded-xl text-slate-500 hover:text-slate-900 hover:bg-slate-200/70 transition-all cursor-pointer focus:outline-none focus:ring-2 focus:ring-blue-600/30"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Modal Body: Exactly 3 Access Portals */}
          <div className="p-4 sm:p-6 space-y-3 bg-gradient-to-b from-white to-slate-50/50">
            
            {/* Option 1: Company OS */}
            <AccessCard
              index={0}
              title="Company OS"
              subtitle="Access the Vfinfit company operating system."
              badge="OS"
              icon={Layers}
              onClick={() => {
                onClose();
                if (onSelectCompanyOS) onSelectCompanyOS();
              }}
            />

            {/* Option 2: Employee / Kiosk */}
            <AccessCard
              index={1}
              title="Employee / Kiosk"
              subtitle="Employee and kiosk staff access."
              badge="STAFF"
              icon={Store}
              onClick={() => {
                onClose();
                if (onSelectEmployeeKiosk) onSelectEmployeeKiosk();
              }}
            />

            {/* Option 3: Customer */}
            <AccessCard
              index={2}
              title="Customer"
              subtitle="Access your Vfinfit client account and financial portal."
              badge="CLIENT"
              icon={UserCheck}
              onClick={() => {
                onClose();
                if (onSelectCustomer) onSelectCustomer();
              }}
            />

          </div>

          {/* Modal Footer: Trust Notice */}
          <div className="px-5 sm:px-7 py-3.5 bg-slate-50 border-t border-slate-200/80 flex items-center justify-between text-[11px] text-slate-500 font-medium">
            <div className="flex items-center gap-1.5">
              <Shield className="w-3.5 h-3.5 text-emerald-600" />
              <span>Statutory Deposit Protection &amp; SOC 2 Audited</span>
            </div>
            <div className="hidden sm:flex items-center gap-1 font-mono text-[10px] text-slate-400">
              <span>ESC to close</span>
            </div>
          </div>

        </motion.div>
      </div>
    </AnimatePresence>
  );
}
