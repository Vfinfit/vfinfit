// ============================================================
// Glass Design System — interaction layer
// Everything CSS can't do alone: cursor-tracked specular highlight on
// card hover, and the morphing nav-item indicator pill. Pure vanilla JS,
// no dependencies, additive-only (never touches app.js's render logic).
// ============================================================

(function () {
  "use strict";

  const prefersReducedMotion = () =>
    window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // ---------------------------------------------------------------
  // Cursor-tracked specular highlight on .card-panel (desktop/pointer only —
  // mousemove never fires on touch, so kiosk/mobile just skip this for free).
  // Sets --mx/--my (0-100%) consumed by the .card-panel::after radial
  // gradient in css/styles.css.
  // ---------------------------------------------------------------
  function initCardSpecular() {
    if (!window.matchMedia("(hover: hover)").matches) return;

    document.addEventListener("mousemove", (e) => {
      const card = e.target.closest && e.target.closest(".card-panel");
      if (!card) return;
      const rect = card.getBoundingClientRect();
      const mx = ((e.clientX - rect.left) / rect.width) * 100;
      const my = ((e.clientY - rect.top) / rect.height) * 100;
      card.style.setProperty("--mx", `${mx}%`);
      card.style.setProperty("--my", `${my}%`);
    }, { passive: true });
  }

  // ---------------------------------------------------------------
  // Morphing nav-item indicator — a single .nav-pill-indicator element that
  // slides/resizes to sit behind whichever .nav-item currently has .active,
  // instead of each item carrying its own static highlight (iOS tab-bar
  // style). #sidebar-nav's children are re-rendered per role by app.js, so
  // this uses a MutationObserver rather than hooking into that render code
  // directly — stays correct across role switches without touching app.js.
  // ---------------------------------------------------------------
  function initNavPill() {
    const navStack = document.getElementById("sidebar-nav");
    if (!navStack || navStack.parentElement.classList.contains("nav-stack") === false) {
      // sidebar-nav's parent IS .nav-stack in dashboard.html; guard kept
      // simple in case markup changes.
    }
    const stack = document.querySelector(".nav-stack");
    if (!stack) return;

    let pill = stack.querySelector(".nav-pill-indicator");
    if (!pill) {
      pill = document.createElement("div");
      pill.className = "nav-pill-indicator";
      stack.insertBefore(pill, stack.firstChild);
    }

    function positionPill(instant) {
      const active = stack.querySelector(".nav-item.active");
      if (!active) {
        pill.classList.remove("ready");
        return;
      }
      const stackRect = stack.getBoundingClientRect();
      const itemRect = active.getBoundingClientRect();
      const x = itemRect.left - stackRect.left;
      const y = itemRect.top - stackRect.top;

      if (instant || prefersReducedMotion()) {
        pill.style.transition = "none";
      } else {
        pill.style.transition = "";
      }
      pill.style.width = `${itemRect.width}px`;
      pill.style.height = `${itemRect.height}px`;
      pill.style.transform = `translate(${x}px, ${y}px)`;
      pill.classList.add("ready");
      active.classList.add("pill-ready");

      if (instant) {
        // Force layout so the "instant" no-transition jump commits before
        // any later positioned call re-enables transitions.
        void pill.offsetHeight;
        pill.style.transition = "";
      }
    }

    // First paint: position instantly (no slide-in from origin on load).
    positionPill(true);

    const observer = new MutationObserver(() => positionPill(false));
    observer.observe(stack, { attributes: true, attributeFilter: ["class"], subtree: true, childList: true });

    window.addEventListener("resize", () => positionPill(true), { passive: true });
  }

  function boot() {
    initCardSpecular();
    initNavPill();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();
