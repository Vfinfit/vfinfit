/**
 * FinFit GSAP Animation Engine (design.md Specification)
 * Handles count-up tickers, smooth view transitions, and modal triggers.
 */

window.FinfitAnimations = {
  /**
   * Stagger entrance animation for card panels
   */
  animateStagger: (containerSelector = "#view-container") => {
    if (typeof gsap === "undefined") return;

    const cards = document.querySelectorAll(".card-panel, .grid-row-1, .grid-row-2");
    gsap.killTweensOf(cards);
    gsap.set(cards, { opacity: 0, y: 16 });

    gsap.to(cards, {
      opacity: 1,
      y: 0,
      duration: 0.4,
      stagger: 0.06,
      ease: "power2.out",
      clearProps: "transform"
    });
  },

  /**
   * Hero metric number count-up over ~600ms ease-out (design.md §8)
   */
  animateCounter: (elementId, targetValue, prefix = "", suffix = "") => {
    const el = document.getElementById(elementId);
    if (!el || typeof gsap === "undefined") return;

    // Kill any tween already running for this element so two quick successive
    // calls (e.g. two fast API refreshes) don't leave competing tweens both
    // writing to el.innerText, which flickers and can strand a stale value.
    // The tween targets a fresh local `obj`, not `el`, each call — so the
    // running instance is tracked directly on the element to kill it.
    if (el._counterTween) el._counterTween.kill();

    const obj = { val: 0 };
    const numericTarget = typeof targetValue === "number" ? targetValue : parseFloat(targetValue) || 0;

    el._counterTween = gsap.to(obj, {
      val: numericTarget,
      duration: 0.7,
      ease: "power2.out",
      onUpdate: () => {
        const formatted = Math.floor(obj.val).toLocaleString("en-IN");
        el.innerText = `${prefix}${formatted}${suffix}`;
      }
    });
  },

  /**
   * Toggle Command Palette (Ctrl + K)
   */
  toggleCommandMenu: (show) => {
    const backdrop = document.getElementById("cmd-palette");
    if (!backdrop) return;

    if (show) {
      backdrop.classList.add("active");
      const input = document.getElementById("cmd-search-input");
      if (input) input.value = "";
      if (window.FinfitApp) window.FinfitApp.renderCommandPalette("");
      if (typeof gsap !== "undefined") {
        gsap.fromTo(
          ".cmd-dialog",
          { opacity: 0, scale: 0.96, y: -12 },
          { opacity: 1, scale: 1, y: 0, duration: 0.2, ease: "power2.out" }
        );
      }
    } else {
      backdrop.classList.remove("active");
    }
  }
};
