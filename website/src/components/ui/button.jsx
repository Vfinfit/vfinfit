"use client";

import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center cursor-pointer justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium transition-all focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0 active:scale-95",
  {
    variants: {
      variant: {
        default:
          "bg-[#1D24AB] text-white hover:bg-[#161B87] shadow-sm hover:shadow-md",
        primary:
          "bg-[#1D24AB] text-white hover:bg-[#161B87] shadow-sm hover:shadow-md",
        destructive:
          "bg-red-600 text-white hover:bg-red-700 shadow-sm",
        outline:
          "border border-slate-200 bg-white text-slate-800 hover:bg-slate-50 hover:text-slate-950 shadow-xs",
        secondary:
          "bg-slate-100 text-slate-900 hover:bg-slate-200 border border-slate-200/80",
        ghost:
          "text-slate-700 hover:bg-slate-100 hover:text-slate-950",
        link:
          "text-[#1D24AB] underline-offset-4 hover:underline",
      },
      size: {
        default: "h-9 px-4 py-2",
        sm: "h-8 rounded-md px-3 text-xs",
        lg: "h-10 rounded-md px-8 font-semibold",
        xl: "h-12 rounded-xl px-8 text-base font-semibold",
        icon: "h-9 w-9",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
);

const Button = React.forwardRef(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : "button";
    return (
      <Comp
        className={cn(buttonVariants({ variant, size, className }))}
        ref={ref}
        {...props}
      />
    );
  }
);
Button.displayName = "Button";

const CTAButton = React.forwardRef(
  (
    {
      children,
      className,
      variant = "primary",
      size = "lg",
      icon = true,
      onClick,
      showUnderline = true,
      ...props
    },
    ref
  ) => {
    const buttonRef = React.useRef(null);
    const [mousePos, setMousePos] = React.useState({ x: 0, y: 0 });

    const handleMouseMove = (e) => {
      if (!buttonRef.current) return;
      const rect = buttonRef.current.getBoundingClientRect();
      setMousePos({
        x: e.clientX - rect.left,
        y: e.clientY - rect.top,
      });
    };

    const variantStyles = {
      primary:
        "bg-gradient-to-r from-[#1D24AB] via-[#2563EB] to-[#1E3A8A] text-white shadow-lg shadow-blue-900/25 border border-white/20 hover:shadow-xl hover:shadow-blue-600/30",
      emerald:
        "bg-gradient-to-r from-[#059669] via-[#10B981] to-[#047857] text-white shadow-lg shadow-emerald-900/25 border border-white/20 hover:shadow-xl hover:shadow-emerald-600/30",
      dark:
        "bg-gradient-to-r from-slate-900 via-slate-800 to-zinc-900 text-white shadow-lg shadow-black/30 border border-white/10 hover:shadow-xl",
      glass:
        "bg-white/80 backdrop-blur-md text-[#1D24AB] border border-slate-200/80 shadow-md hover:bg-white",
    };

    const sizeStyles = {
      default: "h-10 px-5 text-sm rounded-xl",
      sm: "h-8 px-3.5 text-xs rounded-lg",
      lg: "h-12 px-7 text-sm md:text-base font-semibold rounded-2xl",
      xl: "h-14 px-9 text-base md:text-lg font-bold rounded-2xl",
    };

    return (
      <button
        ref={(node) => {
          buttonRef.current = node;
          if (typeof ref === "function") ref(node);
          else if (ref) ref.current = node;
        }}
        onMouseMove={handleMouseMove}
        onClick={onClick}
        className={cn(
          "group relative inline-flex items-center justify-center gap-2.5 overflow-hidden transition-all duration-300 active:scale-[0.98] cursor-pointer",
          variantStyles[variant] || variantStyles.primary,
          sizeStyles[size] || sizeStyles.lg,
          className
        )}
        style={{
          "--mouse-x": `${mousePos.x}px`,
          "--mouse-y": `${mousePos.y}px`,
        }}
        {...props}
      >
        {/* Dynamic Mouse-Move Glow Spotlight */}
        <div
          className="pointer-events-none absolute -inset-px rounded-[inherit] opacity-0 transition-opacity duration-300 group-hover:opacity-100"
          style={{
            background: `radial-gradient(140px circle at ${mousePos.x}px ${mousePos.y}px, rgba(255, 255, 255, 0.35), transparent 75%)`,
          }}
        />

        {/* Ambient Top Highlight */}
        <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/50 to-transparent" />

        {/* Text with Underline Expansion */}
        <span className="relative z-10 flex items-center gap-2 font-medium tracking-wide">
          <span className="relative pb-0.5">
            {children}
            {showUnderline && (
              <span className="absolute bottom-0 left-0 h-[2px] w-0 rounded-full bg-gradient-to-r from-white/90 via-sky-200 to-white/90 transition-all duration-300 group-hover:w-full" />
            )}
          </span>

          {/* Arrow Icon Shift on Hover */}
          {icon && (
            <svg
              className="size-4 shrink-0 transition-transform duration-300 group-hover:translate-x-1.5"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth="2.2"
            >
              <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 4.5L21 12m0 0l-7.5 7.5M21 12H3" />
            </svg>
          )}
        </span>
      </button>
    );
  }
);
CTAButton.displayName = "CTAButton";

// Backwards-compatible stubs in case imported
const LiquidButton = Button;
const MetalButton = Button;

export {
  Button,
  buttonVariants,
  LiquidButton,
  MetalButton,
  CTAButton,
};
