/**
 * FinFit GSAP Animation Engine
 * Controls buttery-smooth page transitions, counter count-ups, magnetic card physics, and modal popups.
 */

window.FinfitAnimations = {
  /**
   * Initializes stagger animations for dashboard grids & elements
   */
  animateStagger: (containerSelector = "#view-container") => {
    if (typeof gsap === "undefined") return;
    
    gsap.killTweensOf(".gsap-stagger");
    gsap.set(".gsap-stagger", { opacity: 0, y: 25 });
    
    gsap.to(".gsap-stagger", {
      opacity: 1,
      y: 0,
      duration: 0.6,
      stagger: 0.08,
      ease: "power3.out",
      clearProps: "transform"
    });
  },

  /**
   * Animates numbers/counters from 0 up to their target value (e.g. ₹1,28,450)
   */
  animateCounter: (elementId, targetValue, prefix = "", suffix = "") => {
    const el = document.getElementById(elementId);
    if (!el || typeof gsap === "undefined") return;

    const obj = { val: 0 };
    const numericTarget = typeof targetValue === "number" ? targetValue : parseFloat(targetValue) || 0;

    gsap.to(obj, {
      val: numericTarget,
      duration: 1.4,
      ease: "power2.out",
      onUpdate: () => {
        const formatted = obj.val.toLocaleString("en-IN", {
          maximumFractionDigits: obj.val % 1 === 0 ? 0 : 2
        });
        el.innerText = `${prefix}${formatted}${suffix}`;
      }
    });
  },

  /**
   * Interactive magnetic card effect on mouse move
   */
  initCardPhysics: () => {
    const cards = document.querySelectorAll(".magic-card");
    cards.forEach((card) => {
      card.addEventListener("mousemove", (e) => {
        const rect = card.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;

        const centerX = rect.width / 2;
        const centerY = rect.height / 2;

        const rotateX = (y - centerY) / 20;
        const rotateY = (centerX - x) / 20;

        gsap.to(card, {
          rotateX: rotateX,
          rotateY: rotateY,
          duration: 0.3,
          ease: "power1.out",
          transformPerspective: 1000
        });
      });

      card.addEventListener("mouseleave", () => {
        gsap.to(card, {
          rotateX: 0,
          rotateY: 0,
          duration: 0.5,
          ease: "power2.out"
        });
      });
    });
  },

  /**
   * Command Palette entrance animation
   */
  toggleCommandMenu: (show) => {
    const backdrop = document.getElementById("cmd-palette");
    if (!backdrop) return;

    if (show) {
      backdrop.classList.add("active");
      if (typeof gsap !== "undefined") {
        gsap.fromTo(
          ".cmd-dialog",
          { opacity: 0, scale: 0.9, y: -20 },
          { opacity: 1, scale: 1, y: 0, duration: 0.35, ease: "back.out(1.4)" }
        );
      }
    } else {
      if (typeof gsap !== "undefined") {
        gsap.to(".cmd-dialog", {
          opacity: 0,
          scale: 0.95,
          y: -10,
          duration: 0.2,
          ease: "power2.in",
          onComplete: () => backdrop.classList.remove("active")
        });
      } else {
        backdrop.classList.remove("active");
      }
    }
  }
};
