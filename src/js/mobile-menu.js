import { animate, stagger } from "animejs";
import { state } from "./state.js";

// Mobile menu (December 2026; markup in mobile-menu.twig). The burger opens
// it; WORKS slides in a second panel with the Works groups; Back slides it
// out. Closing (burger, Escape or following a link) resets to the main panel.

export function initMobileMenu() {
  state.isMobileMenuOpen = false;

  const mobileMenu = document.getElementById("mobile-menu");
  const mobileMenuToggle = document.getElementById("mobile-menu-toggle");
  if (!mobileMenu || !mobileMenuToggle) return;

  const defaultProps = {
    easing: "easeInOutQuad",
    duration: 150,
  };

  const burgerSvg = mobileMenuToggle.querySelector("svg");
  const burgerLine1 = burgerSvg.querySelector("line:nth-child(1)");
  const burgerLine2 = burgerSvg.querySelector("line:nth-child(2)");
  const burgerLine3 = burgerSvg.querySelector("line:nth-child(3)");

  const menuOverlay = document.getElementById("mobile-menu-overlay");
  const mainPanel = mobileMenu.querySelector("[data-mm-main]");
  const subPanel = mobileMenu.querySelector("[data-mm-sub]");
  const openButton = mobileMenu.querySelector("[data-mm-open]");
  const backButton = mobileMenu.querySelector("[data-mm-back]");
  const mainItems = mobileMenu.querySelectorAll("[data-mm-main] .mm-item, [data-mm-main] .mm-social");

  mobileMenuToggle.setAttribute("aria-controls", "mobile-menu");
  mobileMenuToggle.setAttribute("aria-expanded", "false");

  function showSub(show) {
    if (!subPanel) return;
    mobileMenu.classList.toggle("is-sub-open", show);
    subPanel.setAttribute("aria-hidden", String(!show));
    mainPanel?.setAttribute("aria-hidden", String(show));
    openButton?.setAttribute("aria-expanded", String(show));
    if (show) {
      subPanel.scrollTop = 0;
      backButton?.focus({ preventScroll: true });
    } else {
      openButton?.focus({ preventScroll: true });
    }
  }

  function animateIn() {
    animate(burgerLine1, { x1: 3, x2: 21, y1: 3, y2: 21, ...defaultProps });
    animate(burgerLine2, { x1: 12, x2: 12, opacity: 0, ...defaultProps });
    animate(burgerLine3, { x1: 3, x2: 21, y1: 21, y2: 3, ...defaultProps });
    animate(menuOverlay, { opacity: [0, 1], ...defaultProps, duration: 100 });
    animate(mainItems, {
      translateY: [10, 0],
      opacity: [0, 1],
      delay: stagger(50, { start: 50 }),
      ...defaultProps,
      duration: 200,
    });
  }

  function animateOut(cb) {
    animate(burgerLine1, { x1: 2, x2: 22, y1: 6, y2: 6, ...defaultProps });
    animate(burgerLine2, { x1: 2, x2: 22, opacity: 1, ...defaultProps });
    animate(burgerLine3, { x1: 2, x2: 22, y1: 18, y2: 18, ...defaultProps });
    animate(menuOverlay, { opacity: 0, delay: 150, ...defaultProps, onComplete: cb });
    animate(mainItems, { translateY: -10, opacity: 0, delay: stagger(20), ...defaultProps, duration: 50 });
  }

  function open() {
    mobileMenu.removeAttribute("hidden");
    document.body.style.overflow = "hidden";
    animateIn();
    state.isMobileMenuOpen = true;
    mobileMenuToggle.setAttribute("aria-expanded", "true");
  }

  function close() {
    document.body.style.removeProperty("overflow");
    animateOut(function () {
      mobileMenu.setAttribute("hidden", "");
      mobileMenu.classList.remove("is-sub-open");
      subPanel?.setAttribute("aria-hidden", "true");
      mainPanel?.removeAttribute("aria-hidden");
      openButton?.setAttribute("aria-expanded", "false");
    });
    state.isMobileMenuOpen = false;
    mobileMenuToggle.setAttribute("aria-expanded", "false");
  }

  mobileMenuToggle.addEventListener("click", () => {
    if (!state.isMobileMenuOpen) open();
    else close();
  });

  openButton?.addEventListener("click", () => showSub(true));
  backButton?.addEventListener("click", () => showSub(false));

  // Close on link click (the new page loads behind it)
  mobileMenu.addEventListener("click", (e) => {
    if (!e.target.closest("a")) return;
    close();
  });

  // Escape: back out of the Works panel first, then close
  mobileMenu.addEventListener("keydown", (e) => {
    if (e.key !== "Escape") return;
    if (mobileMenu.classList.contains("is-sub-open")) showSub(false);
    else {
      close();
      mobileMenuToggle.focus();
    }
  });
}
