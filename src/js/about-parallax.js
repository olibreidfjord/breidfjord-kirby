// About page depth parallax (December 2026, about-scenes.twig). Each
// image drifts against the scroll at a rate set by its depth: "back"
// images lag behind the page (seem further away), "front" images run
// ahead of it (seem nearer), "middle" ones barely move. Uses the CSS
// `translate` property so the fade-in on `transform` is unaffected.
//
// Below lg (stacked images, phones and tablets) the drift is gentler.
// Off with reduced motion.

const RATES = { back: 0.14, middle: 0.04, front: -0.12 }; // px per px from viewport centre
const SMALL_SCALE = 0.4; // below lg
const MAX_SHIFT = 160; // px, either direction

let items = [];
let scale = 1;
let ticking = false;
let listening = false;

function update() {
  ticking = false;
  const vh = window.innerHeight;
  const mid = vh / 2;
  for (const { el, rate } of items) {
    const rect = el.getBoundingClientRect();
    if (rect.bottom < -300 || rect.top > vh + 300) continue;
    const fromMid = rect.top + rect.height / 2 - mid;
    const shift = Math.max(-MAX_SHIFT, Math.min(MAX_SHIFT, -fromMid * rate * scale));
    el.style.translate = `0 ${shift.toFixed(1)}px`;
  }
}

function request() {
  if (!ticking) {
    ticking = true;
    requestAnimationFrame(update);
  }
}

function measure() {
  scale = window.matchMedia("(min-width: 1024px)").matches ? 1 : SMALL_SCALE;
  request();
}

export function initAboutParallax() {
  items.forEach(({ el }) => (el.style.translate = ""));
  items = [];

  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  document.querySelectorAll(".scene[data-depth]").forEach((el) => {
    const rate = RATES[el.dataset.depth] ?? 0;
    if (rate) items.push({ el, rate });
  });
  if (!items.length) return;

  if (!listening) {
    window.addEventListener("scroll", request, { passive: true });
    window.addEventListener("resize", measure);
    listening = true;
  }
  measure();
}
