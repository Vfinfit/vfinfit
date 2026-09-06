"use client";

import * as React from "react";
import { useEffect, useRef } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { cn } from "@/lib/utils";

// Register ScrollTrigger safely for browser runtime
if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger);
}

const STYLES = `
.cinematic-footer-wrapper {
  font-family: 'Plus Jakarta Sans', sans-serif;
  -webkit-font-smoothing: antialiased;
  
  --pill-bg-1: rgba(255, 255, 255, 0.08);
  --pill-bg-2: rgba(255, 255, 255, 0.02);
  --pill-shadow: rgba(0, 0, 0, 0.5);
  --pill-highlight: rgba(255, 255, 255, 0.15);
  --pill-inset-shadow: rgba(0, 0, 0, 0.8);
  --pill-border: rgba(255, 255, 255, 0.12);
  
  --pill-bg-1-hover: rgba(255, 255, 255, 0.16);
  --pill-bg-2-hover: rgba(255, 255, 255, 0.05);
  --pill-border-hover: rgba(255, 255, 255, 0.35);
  --pill-shadow-hover: rgba(0, 0, 0, 0.7);
  --pill-highlight-hover: rgba(255, 255, 255, 0.3);
}

@keyframes footer-breathe {
  0% { transform: translate(-50%, -50%) scale(1); opacity: 0.6; }
  100% { transform: translate(-50%, -50%) scale(1.12); opacity: 1; }
}

@keyframes footer-scroll-marquee {
  from { transform: translateX(0); }
  to { transform: translateX(-50%); }
}

@keyframes footer-heartbeat {
  0%, 100% { transform: scale(1); filter: drop-shadow(0 0 5px rgba(239, 68, 68, 0.5)); }
  15%, 45% { transform: scale(1.25); filter: drop-shadow(0 0 10px rgba(239, 68, 68, 0.8)); }
  30% { transform: scale(1); }
}

.animate-footer-breathe {
  animation: footer-breathe 8s ease-in-out infinite alternate;
}

.animate-footer-scroll-marquee {
  animation: footer-scroll-marquee 35s linear infinite;
}

.animate-footer-heartbeat {
  animation: footer-heartbeat 2s cubic-bezier(0.25, 1, 0.5, 1) infinite;
}

/* Grid Background */
.footer-bg-grid {
  background-size: 60px 60px;
  background-image: 
    linear-gradient(to right, rgba(255, 255, 255, 0.04) 1px, transparent 1px),
    linear-gradient(to bottom, rgba(255, 255, 255, 0.04) 1px, transparent 1px);
  mask-image: linear-gradient(to bottom, transparent, black 25%, black 75%, transparent);
  -webkit-mask-image: linear-gradient(to bottom, transparent, black 25%, black 75%, transparent);
}

/* Aurora Glow */
.footer-aurora {
  background: radial-gradient(
    circle at 50% 50%, 
    rgba(29, 36, 171, 0.45) 0%, 
    rgba(37, 99, 235, 0.25) 40%, 
    rgba(16, 185, 129, 0.15) 60%,
    transparent 80%
  );
}

/* Glass Pill Theming */
.footer-glass-pill {
  background: linear-gradient(145deg, var(--pill-bg-1) 0%, var(--pill-bg-2) 100%);
  box-shadow: 
      0 10px 30px -10px var(--pill-shadow), 
      inset 0 1px 1px var(--pill-highlight), 
      inset 0 -1px 2px var(--pill-inset-shadow);
  border: 1px solid var(--pill-border);
  backdrop-filter: blur(16px);
  -webkit-backdrop-filter: blur(16px);
  transition: all 0.4s cubic-bezier(0.16, 1, 0.3, 1);
}

.footer-glass-pill:hover {
  background: linear-gradient(145deg, var(--pill-bg-1-hover) 0%, var(--pill-bg-2-hover) 100%);
  border-color: var(--pill-border-hover);
  box-shadow: 
      0 20px 40px -10px var(--pill-shadow-hover), 
      inset 0 1px 1px var(--pill-highlight-hover);
  color: #ffffff;
}

/* Giant Background Text Masking */
.footer-giant-bg-text {
  font-size: 24vw;
  line-height: 0.75;
  font-weight: 900;
  letter-spacing: -0.05em;
  color: transparent;
  -webkit-text-stroke: 1px rgba(255, 255, 255, 0.08);
  background: linear-gradient(180deg, rgba(255, 255, 255, 0.12) 0%, transparent 65%);
  -webkit-background-clip: text;
  background-clip: text;
}

/* Metallic Text Glow */
.footer-text-glow {
  background: linear-gradient(180deg, #ffffff 0%, rgba(255, 255, 255, 0.6) 100%);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
  filter: drop-shadow(0px 0px 24px rgba(59, 130, 246, 0.4));
}
`;

// -------------------------------------------------------------------------
// MAGNETIC BUTTON PRIMITIVE
// -------------------------------------------------------------------------
const MagneticButton = React.forwardRef(
  ({ className, children, as: Component = "button", ...props }, forwardedRef) => {
    const localRef = useRef(null);

    useEffect(() => {
      if (typeof window === "undefined") return;
      const element = localRef.current;
      if (!element) return;

      const handleMouseMove = (e) => {
        const rect = element.getBoundingClientRect();
        const h = rect.width / 2;
        const w = rect.height / 2;
        const x = e.clientX - rect.left - h;
        const y = e.clientY - rect.top - w;

        gsap.to(element, {
          x: x * 0.35,
          y: y * 0.35,
          rotationX: -y * 0.12,
          rotationY: x * 0.12,
          scale: 1.04,
          ease: "power2.out",
          duration: 0.4,
        });
      };

      const handleMouseLeave = () => {
        gsap.to(element, {
          x: 0,
          y: 0,
          rotationX: 0,
          rotationY: 0,
          scale: 1,
          ease: "elastic.out(1, 0.3)",
          duration: 1.2,
        });
      };

      element.addEventListener("mousemove", handleMouseMove);
      element.addEventListener("mouseleave", handleMouseLeave);

      return () => {
        element.removeEventListener("mousemove", handleMouseMove);
        element.removeEventListener("mouseleave", handleMouseLeave);
      };
    }, []);

    return (
      <Component
        ref={(node) => {
          localRef.current = node;
          if (typeof forwardedRef === "function") forwardedRef(node);
          else if (forwardedRef) forwardedRef.current = node;
        }}
        className={cn("cursor-pointer", className)}
        {...props}
      >
        {children}
      </Component>
    );
  }
);
MagneticButton.displayName = "MagneticButton";

// -------------------------------------------------------------------------
// MARQUEE ITEM (Indian Tax & Compliance Highlights)
// -------------------------------------------------------------------------
const MarqueeItem = () => (
  <div className="flex items-center space-x-12 px-6">
    <span>Finance Fit, Business Hit</span> <span className="text-[#FFFF00]">✦</span>
    <span>100% Tax Accuracy</span> <span className="text-emerald-400">✦</span>
    <span>GST Automation &amp; E-Invoicing</span> <span className="text-blue-400">✦</span>
    <span>MCA &amp; ROC Governance</span> <span className="text-purple-400">✦</span>
    <span>DICGC Protected Statutory Vault</span> <span className="text-emerald-400">✦</span>
    <span>Toll Free: 1800-266-3456</span> <span className="text-[#FFFF00]">✦</span>
  </div>
);

// -------------------------------------------------------------------------
// MAIN CINEMATIC FOOTER COMPONENT
// -------------------------------------------------------------------------
export function CinematicFooter({ onNavigate }) {
  const wrapperRef = useRef(null);
  const giantTextRef = useRef(null);
  const headingRef = useRef(null);
  const linksRef = useRef(null);

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (!wrapperRef.current) return;

    const ctx = gsap.context(() => {
      // Background Parallax
      if (giantTextRef.current) {
        gsap.fromTo(
          giantTextRef.current,
          { y: "8vh", scale: 0.85, opacity: 0 },
          {
            y: "0vh",
            scale: 1,
            opacity: 1,
            ease: "power1.out",
            scrollTrigger: {
              trigger: wrapperRef.current,
              start: "top 85%",
              end: "bottom bottom",
              scrub: 1,
            },
          }
        );
      }

      // Staggered Content Reveal
      if (headingRef.current && linksRef.current) {
        gsap.fromTo(
          [headingRef.current, linksRef.current],
          { y: 40, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            stagger: 0.15,
            ease: "power3.out",
            scrollTrigger: {
              trigger: wrapperRef.current,
              start: "top 60%",
              end: "bottom bottom",
              scrub: 1,
            },
          }
        );
      }
    }, wrapperRef);

    return () => ctx.revert();
  }, []);

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleNav = (viewId) => {
    if (onNavigate) {
      onNavigate(viewId);
    } else {
      window.location.href = `/?view=${viewId}`;
    }
    scrollToTop();
  };

  return (
    <>
      <style dangerouslySetInnerHTML={{ __html: STYLES }} />
      
      <div
        ref={wrapperRef}
        className="relative w-full min-h-[92vh] flex flex-col justify-between overflow-hidden bg-slate-950 text-white cinematic-footer-wrapper border-t border-slate-800"
      >
        {/* Ambient Light & Grid Background */}
        <div className="footer-aurora absolute left-1/2 top-1/2 h-[60vh] w-[85vw] -translate-x-1/2 -translate-y-1/2 animate-footer-breathe rounded-[50%] blur-[90px] pointer-events-none z-0" />
        <div className="footer-bg-grid absolute inset-0 z-0 pointer-events-none" />

        {/* Giant background text */}
        <div
          ref={giantTextRef}
          className="footer-giant-bg-text absolute -bottom-[4vh] left-1/2 -translate-x-1/2 whitespace-nowrap z-0 pointer-events-none select-none tracking-tighter"
        >
          vFINFIT
        </div>

        {/* 1. Diagonal Sleek Marquee (Top of footer) */}
        <div className="w-full overflow-hidden border-y border-white/10 bg-slate-900/80 backdrop-blur-md py-4 z-10 -rotate-1 scale-105 shadow-2xl mt-4">
          <div className="flex w-max animate-footer-scroll-marquee text-xs md:text-sm font-bold tracking-[0.25em] text-slate-300 uppercase">
            <MarqueeItem />
            <MarqueeItem />
          </div>
        </div>

        {/* 2. Main Center Content */}
        <div className="relative z-10 flex flex-1 flex-col items-center justify-center px-6 py-12 w-full max-w-5xl mx-auto text-center">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-blue-500/10 border border-blue-400/30 text-blue-300 text-xs font-semibold mb-6 shadow-xs">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
            FINT FIT TAXEX TAX SOLUTION OPC PVT LTD • CIN: U74999WB2026OPC123456
          </div>

          <h2
            ref={headingRef}
            className="text-4xl sm:text-6xl md:text-7xl font-black footer-text-glow tracking-tight mb-4"
          >
            Ready to streamline your taxes?
          </h2>

          <p className="text-sm md:text-base text-slate-400 max-w-2xl mb-10 leading-relaxed font-medium">
            Join 5,000+ Indian enterprises and professionals using vFINFIT for automated GST returns, ITR e-filing, and corporate ROC governance.
          </p>

          {/* Interactive Magnetic Pills Layout */}
          <div ref={linksRef} className="flex flex-col items-center gap-5 w-full">
            
            {/* Primary Action Pills */}
            <div className="flex flex-wrap justify-center gap-4 w-full">
              <MagneticButton
                as="a"
                href="/vfinfit-release.apk"
                download
                className="footer-glass-pill px-8 py-4 rounded-full text-white font-bold text-sm md:text-base flex items-center gap-3 group"
              >
                <svg className="w-5 h-5 text-emerald-400 group-hover:scale-110 transition-transform" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M17.523 15.3414c-.5511 0-.9993-.4486-.9993-.9997s.4482-.9993.9993-.9993c.5511 0 .9993.4482.9993.9993.0004.5511-.4482.9997-.9993.9997m-11.046 0c-.5511 0-.9993-.4486-.9993-.9997s.4482-.9993.9993-.9993c.5511 0 .9993.4482.9993.9993.0004.5511-.4482.9997-.9993.9997m11.4045-6.02l1.9973-3.4592a.416.416 0 00-.1521-.5676.416.416 0 00-.5676.1521l-2.0222 3.503C15.5902 8.242 13.8533 7.85 12 7.85c-1.8533 0-3.5902.392-5.1369 1.1004L4.841 5.4475a.416.416 0 00-.5676-.1521.416.416 0 00-.1521.5676l1.9973 3.4592C2.6889 11.1867.3432 14.6589 0 18.761h24c-.3436-4.1021-2.6893-7.5743-6.1185-9.4396" />
                </svg>
                Download Android APK
              </MagneticButton>

              <MagneticButton
                as="button"
                onClick={() => handleNav('client-login')}
                className="footer-glass-pill px-8 py-4 rounded-full text-white font-bold text-sm md:text-base flex items-center gap-3 group border-blue-400/40 bg-blue-600/20"
              >
                <span className="w-2.5 h-2.5 rounded-full bg-blue-400"></span>
                Customer Portal Login
              </MagneticButton>

              <MagneticButton
                as="a"
                href="tel:18002663456"
                className="footer-glass-pill px-8 py-4 rounded-full text-white font-bold text-sm md:text-base flex items-center gap-3 group"
              >
                <span>📞 Toll Free: 1800-266-3456</span>
              </MagneticButton>
            </div>

            {/* Direct Social & Contact Pills */}
            <div className="flex flex-wrap justify-center gap-3 md:gap-4 w-full mt-2">
              <MagneticButton
                as="a"
                href="https://www.instagram.com/vfinfit?utm_source=ig_web_button_share_sheet&igsi=ZDNlZDc0MzIxNw=="
                target="_blank"
                rel="noopener noreferrer"
                className="footer-glass-pill px-5 py-2.5 rounded-full text-slate-300 font-medium text-xs md:text-sm hover:text-pink-400"
              >
                Instagram (@vfinfit)
              </MagneticButton>

              <MagneticButton
                as="a"
                href="https://wa.me/919155790532"
                target="_blank"
                rel="noopener noreferrer"
                className="footer-glass-pill px-5 py-2.5 rounded-full text-slate-300 font-medium text-xs md:text-sm hover:text-emerald-400"
              >
                WhatsApp (+91 9155790532)
              </MagneticButton>

              <MagneticButton
                as="a"
                href="mailto:support@finfit.in"
                className="footer-glass-pill px-5 py-2.5 rounded-full text-slate-300 font-medium text-xs md:text-sm hover:text-blue-400"
              >
                support@finfit.in
              </MagneticButton>
            </div>

            {/* Navigation & Legal Links */}
            <div className="flex flex-wrap justify-center gap-3 md:gap-6 w-full mt-2">
              <MagneticButton as="button" onClick={() => handleNav('services')} className="footer-glass-pill px-5 py-2 rounded-full text-slate-400 font-medium text-xs hover:text-white">
                All Services
              </MagneticButton>
              <MagneticButton as="button" onClick={() => handleNav('pricing')} className="footer-glass-pill px-5 py-2 rounded-full text-slate-400 font-medium text-xs hover:text-white">
                Pricing Plans
              </MagneticButton>
              <MagneticButton as="button" onClick={() => handleNav('about')} className="footer-glass-pill px-5 py-2 rounded-full text-slate-400 font-medium text-xs hover:text-white">
                About Patna HQ
              </MagneticButton>
              <MagneticButton as="button" onClick={() => handleNav('resources')} className="footer-glass-pill px-5 py-2 rounded-full text-slate-400 font-medium text-xs hover:text-white">
                Tax Slabs &amp; Calculators
              </MagneticButton>
              <MagneticButton as="button" onClick={() => handleNav('contact')} className="footer-glass-pill px-5 py-2 rounded-full text-slate-400 font-medium text-xs hover:text-white">
                Contact &amp; Grievance
              </MagneticButton>
            </div>

            {/* Address Line */}
            <div className="text-[11px] text-slate-400 mt-2 max-w-xl text-center leading-relaxed">
              🏢 54/Bhub, 5th Floor, Maurya Lok Complex, Block C, Patna, Bihar — 800001, India
            </div>
          </div>
        </div>

        {/* 3. Bottom Bar / Credits */}
        <div className="relative z-20 w-full pb-8 pt-4 px-6 md:px-12 flex flex-col md:flex-row items-center justify-between gap-4 border-t border-white/10 text-xs">
          
          {/* Copyright */}
          <div className="text-slate-400 text-[11px] font-semibold tracking-wider uppercase order-2 md:order-1 text-center md:text-left">
            © {new Date().getFullYear()} FINT FIT TAXEX TAX SOLUTION OPC PVT LTD. All rights reserved.
          </div>

          {/* "Crafted with Love" Badge */}
          <div className="footer-glass-pill px-6 py-2.5 rounded-full flex items-center gap-2 order-1 md:order-2 cursor-default border-white/10">
            <span className="text-slate-400 text-[11px] font-bold uppercase tracking-widest">Crafted with</span>
            <span className="animate-footer-heartbeat text-sm text-red-500">❤</span>
            <span className="text-slate-400 text-[11px] font-bold uppercase tracking-widest">by</span>
            <span className="text-white font-black text-xs tracking-normal ml-1">vFINFIT</span>
          </div>

          {/* Back to top */}
          <MagneticButton
            as="button"
            onClick={scrollToTop}
            aria-label="Scroll to top"
            className="w-11 h-11 rounded-full footer-glass-pill flex items-center justify-center text-slate-400 hover:text-white group order-3"
          >
            <svg className="w-4 h-4 transform group-hover:-translate-y-1 transition-transform duration-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M5 10l7-7m0 0l7 7m-7-7v18"></path>
            </svg>
          </MagneticButton>

        </div>
      </div>
    </>
  );
}

export default CinematicFooter;


