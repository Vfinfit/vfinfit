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
        cool:
          "bg-gradient-to-t border border-b-2 border-slate-900/30 from-[#1D24AB] to-[#2563EB] text-white shadow-md shadow-blue-500/20 ring-1 ring-inset ring-white/25 transition-[filter,transform] duration-200 hover:brightness-110 active:brightness-90",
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

const liquidbuttonVariants = cva(
  "inline-flex items-center transition-all justify-center cursor-pointer gap-2 whitespace-nowrap rounded-md text-sm font-medium transition-[color,box-shadow,transform] disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg:not([class*='size-'])]:size-4 shrink-0 [&_svg]:shrink-0 outline-none focus-visible:ring-[3px] focus-visible:ring-blue-500/30",
  {
    variants: {
      variant: {
        default:
          "bg-white/70 backdrop-blur-md hover:scale-102 duration-300 transition text-[#1D24AB] border border-white/60 shadow-sm hover:shadow",
        primary:
          "bg-[#1D24AB]/90 text-white hover:scale-102 duration-300 transition shadow-md shadow-blue-900/20 border border-white/20",
        destructive:
          "bg-red-600 text-white hover:bg-red-700 shadow-sm",
        outline:
          "border border-slate-200 bg-white/80 backdrop-blur hover:bg-slate-50 text-slate-800",
        secondary:
          "bg-slate-100 text-slate-900 hover:bg-slate-200",
        ghost:
          "hover:bg-slate-100/80 text-slate-700",
        link:
          "text-[#1D24AB] underline-offset-4 hover:underline",
      },
      size: {
        default: "h-9 px-4 py-2 has-[>svg]:px-3",
        sm: "h-8 text-xs gap-1.5 px-4 has-[>svg]:px-4",
        lg: "h-10 rounded-md px-6 has-[>svg]:px-4",
        xl: "h-12 rounded-xl px-8 has-[>svg]:px-6 font-semibold",
        xxl: "h-14 rounded-2xl px-10 has-[>svg]:px-8 text-base font-bold",
        icon: "size-9",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
);

function GlassFilter() {
  return (
    <svg className="hidden" aria-hidden="true">
      <defs>
        <filter
          id="container-glass"
          x="0%"
          y="0%"
          width="100%"
          height="100%"
          colorInterpolationFilters="sRGB"
        >
          <feTurbulence
            type="fractalNoise"
            baseFrequency="0.05 0.05"
            numOctaves="1"
            seed="1"
            result="turbulence"
          />
          <feGaussianBlur in="turbulence" stdDeviation="2" result="blurredNoise" />
          <feDisplacementMap
            in="SourceGraphic"
            in2="blurredNoise"
            scale="70"
            xChannelSelector="R"
            yChannelSelector="B"
            result="displaced"
          />
          <feGaussianBlur in="displaced" stdDeviation="4" result="finalBlur" />
          <feComposite in="finalBlur" in2="finalBlur" operator="over" />
        </filter>
      </defs>
    </svg>
  );
}

function LiquidButton({
  className,
  variant,
  size,
  asChild = false,
  children,
  ...props
}) {
  const Comp = asChild ? Slot : "button";

  return (
    <Comp
      data-slot="button"
      className={cn(
        "relative group overflow-hidden",
        liquidbuttonVariants({ variant, size, className })
      )}
      {...props}
    >
      <div
        className="absolute top-0 left-0 z-0 h-full w-full rounded-[inherit] 
          shadow-[0_0_6px_rgba(0,0,0,0.03),0_2px_6px_rgba(0,0,0,0.08),inset_3px_3px_0.5px_-3px_rgba(0,0,0,0.9),inset_-3px_-3px_0.5px_-3px_rgba(0,0,0,0.85),inset_1px_1px_1px_-0.5px_rgba(0,0,0,0.6),inset_-1px_-1px_1px_-0.5px_rgba(0,0,0,0.6),inset_0_0_6px_6px_rgba(0,0,0,0.12),inset_0_0_2px_2px_rgba(0,0,0,0.06),0_0_12px_rgba(255,255,255,0.15)] 
          transition-all 
          dark:shadow-[0_0_8px_rgba(0,0,0,0.03),0_2px_6px_rgba(0,0,0,0.08),inset_3px_3px_0.5px_-3.5px_rgba(255,255,255,0.09),inset_-3px_-3px_0.5px_-3.5px_rgba(255,255,255,0.85),inset_1px_1px_1px_-0.5px_rgba(255,255,255,0.6),inset_-1px_-1px_1px_-0.5px_rgba(255,255,255,0.6),inset_0_0_6px_6px_rgba(255,255,255,0.12),inset_0_0_2px_2px_rgba(255,255,255,0.06),0_0_12px_rgba(0,0,0,0.15)]"
      />
      <div
        className="absolute top-0 left-0 isolate -z-10 h-full w-full overflow-hidden rounded-[inherit]"
        style={{ backdropFilter: 'url("#container-glass")' }}
      />
      <div className="relative z-10 flex items-center justify-center gap-2">
        {children}
      </div>
      <GlassFilter />
    </Comp>
  );
}

const colorVariants = {
  default: {
    outer: "bg-gradient-to-b from-[#000] to-[#A0A0A0]",
    inner: "bg-gradient-to-b from-[#FAFAFA] via-[#3E3E3E] to-[#E5E5E5]",
    button: "bg-gradient-to-b from-[#B9B9B9] to-[#969696]",
    textColor: "text-white",
    textShadow: "[text-shadow:_0_-1px_0_rgb(80_80_80_/_100%)]",
  },
  primary: {
    outer: "bg-gradient-to-b from-[#0B1528] to-[#1D24AB]",
    inner: "bg-gradient-to-b from-[#1D24AB] via-[#2563EB] to-[#1E3A8A]",
    button: "bg-gradient-to-b from-[#1D24AB] to-[#161B87]",
    textColor: "text-white",
    textShadow: "[text-shadow:_0_-1px_0_rgb(15_23_42_/_100%)]",
  },
  success: {
    outer: "bg-gradient-to-b from-[#005A43] to-[#7CCB9B]",
    inner: "bg-gradient-to-b from-[#E5F8F0] via-[#00352F] to-[#D1F0E6]",
    button: "bg-gradient-to-b from-[#059669] to-[#047857]",
    textColor: "text-[#FFF7F0]",
    textShadow: "[text-shadow:_0_-1px_0_rgb(6_78_59_/_100%)]",
  },
  error: {
    outer: "bg-gradient-to-b from-[#5A0000] to-[#FFAEB0]",
    inner: "bg-gradient-to-b from-[#FFDEDE] via-[#680002] to-[#FFE9E9]",
    button: "bg-gradient-to-b from-[#DC2626] to-[#B91C1C]",
    textColor: "text-[#FFF7F0]",
    textShadow: "[text-shadow:_0_-1px_0_rgb(146_64_14_/_100%)]",
  },
  gold: {
    outer: "bg-gradient-to-b from-[#917100] to-[#EAD98F]",
    inner: "bg-gradient-to-b from-[#FFFDDD] via-[#856807] to-[#FFF1B3]",
    button: "bg-gradient-to-b from-[#D97706] to-[#B45309]",
    textColor: "text-[#FFFDE5]",
    textShadow: "[text-shadow:_0_-1px_0_rgb(178_140_2_/_100%)]",
  },
  bronze: {
    outer: "bg-gradient-to-b from-[#864813] to-[#E9B486]",
    inner: "bg-gradient-to-b from-[#EDC5A1] via-[#5F2D01] to-[#FFDEC1]",
    button: "bg-gradient-to-b from-[#9A3412] to-[#7C2D12]",
    textColor: "text-[#FFF7F0]",
    textShadow: "[text-shadow:_0_-1px_0_rgb(124_45_18_/_100%)]",
  },
};

const metalButtonVariants = (
  variant = "primary",
  isPressed,
  isHovered,
  isTouchDevice
) => {
  const colors = colorVariants[variant] || colorVariants.primary;
  const transitionStyle = "all 250ms cubic-bezier(0.1, 0.4, 0.2, 1)";

  return {
    wrapper: cn(
      "relative inline-flex transform-gpu rounded-xl p-[1.25px] will-change-transform shadow-md",
      colors.outer
    ),
    wrapperStyle: {
      transform: isPressed
        ? "translateY(2px) scale(0.99)"
        : "translateY(0) scale(1)",
      boxShadow: isPressed
        ? "0 1px 2px rgba(0, 0, 0, 0.2)"
        : isHovered && !isTouchDevice
        ? "0 8px 20px rgba(29, 36, 171, 0.25)"
        : "0 4px 10px rgba(0, 0, 0, 0.12)",
      transition: transitionStyle,
      transformOrigin: "center center",
    },
    inner: cn(
      "absolute inset-[1px] transform-gpu rounded-xl will-change-transform",
      colors.inner
    ),
    innerStyle: {
      transition: transitionStyle,
      transformOrigin: "center center",
      filter:
        isHovered && !isPressed && !isTouchDevice ? "brightness(1.08)" : "none",
    },
    button: cn(
      "relative z-10 m-[1px] inline-flex h-11 transform-gpu cursor-pointer items-center justify-center overflow-hidden rounded-xl px-6 py-2 text-sm leading-none font-semibold will-change-transform outline-none select-none",
      colors.button,
      colors.textColor,
      colors.textShadow
    ),
    buttonStyle: {
      transform: isPressed ? "scale(0.98)" : "scale(1)",
      transition: transitionStyle,
      transformOrigin: "center center",
      filter:
        isHovered && !isPressed && !isTouchDevice ? "brightness(1.05)" : "none",
    },
  };
};

const ShineEffect = ({ isPressed }) => {
  return (
    <div
      className={cn(
        "pointer-events-none absolute inset-0 z-20 overflow-hidden transition-opacity duration-300",
        isPressed ? "opacity-25" : "opacity-0"
      )}
    >
      <div className="absolute inset-0 rounded-xl bg-gradient-to-r from-transparent via-white/40 to-transparent" />
    </div>
  );
};

const MetalButton = React.forwardRef(
  ({ children, className, variant = "primary", ...props }, ref) => {
    const [isPressed, setIsPressed] = React.useState(false);
    const [isHovered, setIsHovered] = React.useState(false);
    const [isTouchDevice, setIsTouchDevice] = React.useState(false);

    React.useEffect(() => {
      setIsTouchDevice("ontouchstart" in window || navigator.maxTouchPoints > 0);
    }, []);

    const buttonText = children || "Button";
    const variants = metalButtonVariants(
      variant,
      isPressed,
      isHovered,
      isTouchDevice
    );

    return (
      <div className={variants.wrapper} style={variants.wrapperStyle}>
        <div className={variants.inner} style={variants.innerStyle}></div>
        <button
          ref={ref}
          className={cn(variants.button, className)}
          style={variants.buttonStyle}
          {...props}
          onMouseDown={() => setIsPressed(true)}
          onMouseUp={() => setIsPressed(false)}
          onMouseLeave={() => {
            setIsPressed(false);
            setIsHovered(false);
          }}
          onMouseEnter={() => {
            if (!isTouchDevice) setIsHovered(true);
          }}
          onTouchStart={() => setIsPressed(true)}
          onTouchEnd={() => setIsPressed(false)}
          onTouchCancel={() => setIsPressed(false)}
        >
          <ShineEffect isPressed={isPressed} />
          <span className="relative z-10 flex items-center justify-center gap-2">
            {buttonText}
          </span>
          {isHovered && !isPressed && !isTouchDevice && (
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-t rounded-xl from-transparent to-white/10" />
          )}
        </button>
      </div>
    );
  }
);
MetalButton.displayName = "MetalButton";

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
    const [isHovered, setIsHovered] = React.useState(false);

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
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
        onClick={onClick}
        className={cn(
          "group relative inline-flex items-center justify-center gap-2.5 overflow-hidden transition-all duration-300 active:scale-[0.98] cursor-pointer animate-slide-in-blur",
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

export {
  Button,
  buttonVariants,
  LiquidButton,
  liquidbuttonVariants,
  MetalButton,
  CTAButton,
  GlassFilter,
};

