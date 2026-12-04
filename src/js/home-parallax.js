// Home page section parallax (December 2026). Elements drift slightly
// against the scroll, each at its own rate, so the intro and the About
// block gain a little depth. Uses the CSS `translate` property, which
// adds to `transform` rather than replacing it, so the intro fade-in
// (which animates `transform`) is unaffected.
//
// Large screens with a fine pointer only; off with reduced motion. The
// pinned Selected works row and the hero have their own motion and are
// left alone.

const LAYERS = [
  // selector, rate (px of drift per px from the viewport centre)
  [".home-intro .section-intro-heading", 0.04],
  [".home-intro .section-intro-body", 0.08],
  [".about-block > :first-child", 0.1], // photo
  [".about-block > :last-child", 0.05], // text + pill
];
const MAX_SHIFT = 48; // px, either direction

let items = [];
let ticking = false;
let listening = false;

function update() {
  ticking = false;
  const mid = window.innerHeight / 2;
  for (const { el, rate } of items) {
    const rect = el.getBoundingClientRect();
    if (rect.bottom < -200 || rect.top > window.innerHeight + 200) continue;
    const fromMid = rect.top + rect.height / 2 - mid;
    const shift = Math.max(-MAX_SHIFT, Math.min(MAX_SHIFT, -fromMid * rate));
    el.style.translate = `0 ${shift.toFixed(1)}px`;
  }
}

function request() {
  if (!ticking) {
    ticking = true;
    requestAnimationFrame(update);
  }
}

export function initHomeParallax() {
  items.forEach(({ el }) => (el.style.translate = ""));
  items = [];

  const wide = window.matchMedia("(min-width: 1024px) and (pointer: fine)").matches;
  const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!wide || still) return;

  for (const [selector, rate] of LAYERS) {
    document.querySelectorAll(selector).forEach((el) => items.push({ el, rate }));
  }
  if (!items.length) return;

  if (!listening) {
    window.addEventListener("scroll", request, { passive: true });
    window.addEventListener("resize", request);
    listening = true;
  }
  request();
}
