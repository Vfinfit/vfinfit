import React, { useState, useRef, useEffect } from "react";
import { motion } from "framer-motion";
import { Check, Star, Sparkles } from "lucide-react";
import confetti from "canvas-confetti";
import NumberFlow from "@number-flow/react";

// Hook for media query
function useMediaQuery(query) {
  const [matches, setMatches] = useState(false);

  useEffect(() => {
    const media = window.matchMedia(query);
    if (media.matches !== matches) {
      setMatches(media.matches);
    }
    const listener = () => setMatches(media.matches);
    media.addEventListener("change", listener);
    return () => media.removeEventListener("change", listener);
  }, [matches, query]);

  return matches;
}

// Utility for class merging
function cn(...classes) {
  return classes.filter(Boolean).join(" ");
}

export const defaultPlans = [
  {
    name: "Basic",
    price: "999",
    yearlyPrice: "799",
    period: "month",
    features: [
      "ITR Filing (1 Return)",
      "Basic Tax Planning & Deductions",
      "Email & Portal Support",
      "Form 16 / 26AS Automated Sync",
      "Secure Statutory Document Vault"
    ],
    description: "Perfect for individuals and salaried professionals.",
    buttonText: "Get Started",
    href: "contact",
    isPopular: false,
  },
  {
    name: "Growth",
    price: "2999",
    yearlyPrice: "2399",
    period: "month",
    features: [
      "Monthly GST Compliance (1 & 3B)",
      "Income Tax / ITR Business Filing",
      "TDS & TCS Quarterly Returns",
      "ITC 2B Reconciliation Engine",
      "Dedicated Tax Specialist Support"
    ],
    description: "Best for growing businesses, startups, and MSMEs.",
    buttonText: "Get Started",
    href: "contact",
    isPopular: true,
  },
  {
    name: "Enterprise",
    price: "9999",
    yearlyPrice: "7999",
    period: "month",
    features: [
      "Full ROC & MCA Corporate Governance",
      "Dedicated CA & Virtual CFO Desk",
      "Custom ERP & Billing Integration",
      "Unlimited Multi-State GST Filings",
      "24/7 Dedicated Account Manager"
    ],
    description: "End-to-end compliance for large enterprises and firms.",
    buttonText: "Contact Us",
    href: "contact",
    isPopular: false,
  },
];

export function Pricing({
  plans = defaultPlans,
  title = "Pricing Plans",
  description = "Transparent pricing. No hidden fees. Choose a plan that suits your business.",
  onSelectPlan,
}) {
  const [isMonthly, setIsMonthly] = useState(true);
  const isDesktop = useMediaQuery("(min-width: 768px)");
  const switchRef = useRef(null);

  const handleToggle = () => {
    const nextValue = !isMonthly;
    setIsMonthly(nextValue);

    // If switching to yearly, fire celebratory confetti
    if (nextValue === false && switchRef.current) {
      const rect = switchRef.current.getBoundingClientRect();
      const x = (rect.left + rect.width / 2) / window.innerWidth;
      const y = (rect.top + rect.height / 2) / window.innerHeight;

      try {
        confetti({
          particleCount: 60,
          spread: 70,
          origin: { x, y },
          colors: [
            "#2563EB",
            "#10B981",
            "#F59E0B",
            "#8B5CF6",
            "#3B82F6"
          ],
          ticks: 200,
          gravity: 1.2,
          decay: 0.94,
          startVelocity: 30,
          shapes: ["circle"],
        });
      } catch (err) {
        console.warn("Confetti animation failed:", err);
      }
    }
  };

  return (
    <div className="w-full max-w-7xl mx-auto py-12 px-4 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="text-center space-y-3 mb-10 max-w-2xl mx-auto">
        <h2 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight text-slate-900 font-serif">
          {title}
        </h2>
        <p className="text-slate-500 text-sm sm:text-base leading-relaxed whitespace-pre-line">
          {description}
        </p>
      </div>

      {/* Switch Toggle */}
      <div className="flex items-center justify-center gap-3 mb-12">
        <span className={cn("text-xs font-semibold transition-colors", isMonthly ? "text-slate-900" : "text-slate-400")}>
          Monthly billing
        </span>
        
        <button
          ref={switchRef}
          type="button"
          role="switch"
          aria-checked={!isMonthly}
          onClick={handleToggle}
          className={cn(
            "relative inline-flex h-7 w-14 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] focus-visible:ring-offset-2",
            !isMonthly ? "bg-[#2563EB]" : "bg-slate-300"
          )}
        >
          <span className="sr-only">Toggle billing cycle</span>
          <span
            className={cn(
              "pointer-events-none inline-block h-6 w-6 transform rounded-full bg-white shadow-md ring-0 transition duration-200 ease-in-out",
              !isMonthly ? "translate-x-7" : "translate-x-0"
            )}
          />
        </button>

        <span className={cn("text-xs font-semibold flex items-center gap-1.5 transition-colors", !isMonthly ? "text-slate-900" : "text-slate-400")}>
          Annual billing 
          <span className="inline-flex items-center gap-1 bg-emerald-50 text-emerald-700 text-[11px] font-bold px-2 py-0.5 rounded-full border border-emerald-200/80 shadow-xs">
            <Sparkles className="w-3 h-3 text-emerald-600" /> Save 20%
          </span>
        </span>
      </div>

      {/* Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 lg:gap-8 max-w-6xl mx-auto items-stretch">
        {plans.map((plan, index) => {
          const currentPrice = isMonthly ? Number(plan.price) : Number(plan.yearlyPrice);
          const isCustom = plan.price === "Custom" || isNaN(currentPrice);

          return (
            <motion.div
              key={index}
              initial={{ y: 30, opacity: 0 }}
              whileInView={
                isDesktop
                  ? {
                      y: plan.isPopular ? -12 : 0,
                      opacity: 1,
                      x: index === 2 ? -20 : index === 0 ? 20 : 0,
                      scale: index === 0 || index === 2 ? 0.96 : 1.0,
                    }
                  : { y: 0, opacity: 1 }
              }
              viewport={{ once: true }}
              transition={{
                duration: 1.2,
                type: "spring",
                stiffness: 120,
                damping: 24,
                delay: index * 0.1,
              }}
              className={cn(
                "rounded-2xl border p-6 sm:p-8 bg-white text-left relative flex flex-col justify-between transition-all duration-300",
                plan.isPopular 
                  ? "border-[#2563EB] ring-2 ring-[#2563EB]/20 shadow-xl shadow-blue-500/10 z-10" 
                  : "border-slate-200 shadow-sm hover:shadow-md hover:border-slate-300 z-0",
                index === 0 && "origin-right",
                index === 2 && "origin-left"
              )}
            >
              {plan.isPopular && (
                <div className="absolute -top-3.5 right-6 bg-[#2563EB] text-white py-1 px-3 rounded-full flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider shadow-md">
                  <Star className="text-amber-300 h-3.5 w-3.5 fill-current" />
                  <span>Most Popular</span>
                </div>
              )}

              <div className="flex-1 flex flex-col">
                <div>
                  <h3 className="text-xl font-bold text-slate-900 tracking-tight">
                    {plan.name}
                  </h3>
                  <p className="text-xs text-slate-500 mt-1 min-h-[32px]">
                    {plan.description}
                  </p>
                </div>

                {/* Price Display */}
                <div className="my-6">
                  {isCustom ? (
                    <div className="text-4xl sm:text-5xl font-extrabold tracking-tight text-slate-900">
                      Custom
                    </div>
                  ) : (
                    <div className="flex items-baseline gap-x-1.5">
                      <span className="text-4xl sm:text-5xl font-extrabold tracking-tight text-slate-900 flex items-center">
                        <span className="text-2xl sm:text-3xl mr-0.5 text-slate-700">₹</span>
                        <NumberFlow
                          value={currentPrice}
                          format={{
                            minimumFractionDigits: 0,
                            maximumFractionDigits: 0,
                          }}
                          transformTiming={{
                            duration: 450,
                            easing: "ease-out",
                          }}
                          willChange
                          className="font-variant-numeric: tabular-nums"
                        />
                      </span>
                      {plan.period && (
                        <span className="text-xs sm:text-sm font-semibold text-slate-500">
                          /{plan.period}
                        </span>
                      )}
                    </div>
                  )}

                  <p className="text-[11px] font-medium text-slate-500 mt-1.5">
                    {isMonthly ? "Billed monthly • Cancel anytime" : "Billed annually • 20% discount applied"}
                  </p>
                </div>

                <div className="border-t border-slate-100 my-4" />

                {/* Features list */}
                <ul className="space-y-3 mb-8 flex-1">
                  {plan.features.map((feature, idx) => (
                    <li key={idx} className="flex items-start gap-2.5 text-xs text-slate-700">
                      <div className={cn(
                        "w-4 h-4 rounded-full flex items-center justify-center shrink-0 mt-0.5",
                        plan.isPopular ? "bg-blue-100 text-[#2563EB]" : "bg-emerald-100 text-emerald-600"
                      )}>
                        <Check className="h-3 w-3 stroke-[2.5]" />
                      </div>
                      <span className="leading-tight font-medium">{feature}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Action Button */}
              <button
                type="button"
                onClick={() => onSelectPlan ? onSelectPlan(plan) : null}
                className={cn(
                  "w-full py-3 px-4 rounded-xl text-xs sm:text-sm font-bold tracking-tight transition-all duration-200 transform active:scale-95 shadow-sm cursor-pointer",
                  plan.isPopular
                    ? "bg-[#2563EB] hover:bg-blue-700 text-white shadow-blue-500/20 hover:shadow-md"
                    : "bg-slate-900 hover:bg-slate-800 text-white hover:shadow-md"
                )}
              >
                {plan.buttonText}
              </button>

              <div className="text-center mt-3">
                <span className="text-[10px] text-slate-400">
                  Instant activation • 100% Tax Guarantee
                </span>
              </div>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}

export default Pricing;
