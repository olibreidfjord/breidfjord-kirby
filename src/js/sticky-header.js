import { state } from "./state";

// Site header (December 2026): hides while scrolling down, comes back as
// soon as you scroll up. Stays visible near the top of the page, while the
// mobile menu is open, and while something in the header has keyboard
// focus. The slide itself is CSS (.site-header.is-hidden in index.css).
//
// Lenis smooth scroll fires many small scroll events, so the distance is
// measured from where the current scroll direction began, not per event.
const THRESHOLD = 8; // px in one direction before the header reacts

export function initStickyHeader() {
  state.stickyHeader = document.querySelector(".site-header");
  if (!state.stickyHeader) return;
  state.stickyHeader.classList.remove("is-hidden");
  state.headerDirection = 0;
  state.headerAnchor = window.scrollY;
}

export function updateStickyHeader() {
  const header = state.stickyHeader;
  if (!header) return;

  const y = window.scrollY;
  const delta = y - state.windowOffset;

  if (
    y <= header.offsetHeight ||
    state.isMobileMenuOpen ||
    header.contains(document.activeElement)
  ) {
    header.classList.remove("is-hidden");
    state.headerDirection = 0;
    state.headerAnchor = y;
    return;
  }

  if (delta === 0) return;
  const direction = delta > 0 ? 1 : -1;
  if (direction !== state.headerDirection) {
    state.headerDirection = direction;
    state.headerAnchor = state.windowOffset;
  }

  if (Math.abs(y - state.headerAnchor) < THRESHOLD) return;
  header.classList.toggle("is-hidden", direction > 0);
}
