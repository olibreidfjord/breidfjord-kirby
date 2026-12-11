// Works mega menu (December 2026). Hovering or focusing WORKS in the header
// opens the panel from mega-menu.twig; it closes shortly after the pointer
// leaves both the WORKS link and the panel, on Escape, or when the page
// scrolls. The cover preview follows the hovered category. The motion is
// CSS (.mega in index.css); this only toggles .is-open.

const OPEN_DELAY = 120; // ms of hover before opening (hover intent)
const CLOSE_DELAY = 200; // ms grace after leaving, so overshooting doesn't close it

let teardown = null;

export function initMegaMenu() {
  // Turbo keeps this module alive across visits: drop the last page's setup.
  if (teardown) {
    teardown();
    teardown = null;
  }

  const trigger = document.querySelector("[data-mega-trigger]");
  const panel = document.querySelector("[data-mega-panel]");
  if (!trigger || !panel) return;
  const link = trigger.querySelector("a");
  if (!link) return;
  const header = panel.closest(".site-header");
  const preview = panel.querySelector("[data-mega-preview]");
  const canHover = window.matchMedia("(hover: hover) and (pointer: fine) and (min-width: 1024px)");

  let isOpen = false;
  let openTimer = 0;
  let closeTimer = 0;

  link.setAttribute("aria-controls", panel.id);
  link.setAttribute("aria-expanded", "false");

  const setOpen = (open) => {
    clearTimeout(openTimer);
    clearTimeout(closeTimer);
    if (open === isOpen) return;
    isOpen = open;
    panel.classList.toggle("is-open", open);
    header?.classList.toggle("mega-open", open);
    link.setAttribute("aria-expanded", String(open));
  };

  const scheduleOpen = () => {
    clearTimeout(closeTimer);
    if (isOpen) return;
    clearTimeout(openTimer);
    openTimer = setTimeout(() => setOpen(true), OPEN_DELAY);
  };

  const scheduleClose = () => {
    clearTimeout(openTimer);
    clearTimeout(closeTimer);
    closeTimer = setTimeout(() => setOpen(false), CLOSE_DELAY);
  };

  const onEnter = () => canHover.matches && scheduleOpen();
  const onLeave = () => canHover.matches && scheduleClose();
  const onFocusIn = () => canHover.matches && setOpen(true);
  const onFocusOut = (event) => {
    const next = event.relatedTarget;
    if (next && (trigger.contains(next) || panel.contains(next))) return;
    scheduleClose();
  };
  const onKey = (event) => {
    if (event.key === "Escape" && isOpen) {
      setOpen(false);
      link.focus();
    }
  };
  const onScroll = () => {
    if (isOpen && !panel.contains(document.activeElement)) setOpen(false);
  };
  const onCover = (event) => {
    const item = event.target.closest("[data-mega-cover]");
    if (!item || !preview) return;
    const src = item.dataset.megaCover;
    if (preview.getAttribute("src") === src) return;
    preview.style.opacity = "0";
    const next = new Image();
    next.onload = () => {
      if (item.matches(":hover, :focus")) {
        preview.src = src;
      }
      preview.style.opacity = "1";
    };
    next.src = src;
  };

  trigger.addEventListener("pointerenter", onEnter);
  trigger.addEventListener("pointerleave", onLeave);
  panel.addEventListener("pointerenter", onEnter);
  panel.addEventListener("pointerleave", onLeave);
  trigger.addEventListener("focusin", onFocusIn);
  trigger.addEventListener("focusout", onFocusOut);
  panel.addEventListener("focusin", onFocusIn);
  panel.addEventListener("focusout", onFocusOut);
  panel.addEventListener("pointerover", onCover);
  panel.addEventListener("focusin", onCover);
  document.addEventListener("keydown", onKey);
  window.addEventListener("scroll", onScroll, { passive: true });

  teardown = () => {
    clearTimeout(openTimer);
    clearTimeout(closeTimer);
    document.removeEventListener("keydown", onKey);
    window.removeEventListener("scroll", onScroll);
  };
}
