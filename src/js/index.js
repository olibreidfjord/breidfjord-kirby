import { initState, updateState } from "./state";
import { initStickyHeader, updateStickyHeader } from "./sticky-header";
import { initMobileMenu } from "./mobile-menu";
import { initMasonry } from "./masonry";
import { initSmoothScroll } from "./smooth-scroll";
import { initHeroParallax } from "./hero-parallax";
import { initLightbox } from "./lightbox";
import { initFeaturedScroll } from "./featured-scroll";
import { initHomeParallax } from "./home-parallax";
import { initMegaMenu } from "./mega-menu";
import { initAboutParallax } from "./about-parallax";

// Page

document.addEventListener("turbo:load", initPage);

function initPage() {
  // State
  initState();

  // Sticky header
  initStickyHeader();

  // Responsive images
  document.querySelectorAll("img[data-srcset]").forEach((el) => {
    el.setAttribute("sizes", `${el.clientWidth}px`);
    el.setAttribute("srcset", el.dataset.srcset);
  });


  // Mobile menu
  initMobileMenu();

  // Project gallery masonry
  initMasonry();
}

document.addEventListener("DOMContentLoaded", function () {
  if (typeof Turbo !== "undefined") return;
  initPage();
});

// Events

window.addEventListener("scroll", function () {
  updateStickyHeader();
  updateState();
});

// Smooth scroll (Lenis)
document.addEventListener('turbo:load', initSmoothScroll)
document.addEventListener('DOMContentLoaded', function () {
  if (typeof Turbo !== 'undefined') return
  initSmoothScroll()
})

// Hero parallax
document.addEventListener('turbo:load', initHeroParallax)
document.addEventListener('DOMContentLoaded', function () {
  if (typeof Turbo !== 'undefined') return
  initHeroParallax()
})

// Lightbox (project gallery)
document.addEventListener('turbo:load', initLightbox)
document.addEventListener('DOMContentLoaded', function () {
  if (typeof Turbo !== 'undefined') return
  initLightbox()
})

// Works mega menu (header)
document.addEventListener('turbo:load', initMegaMenu)
document.addEventListener('DOMContentLoaded', function () {
  if (typeof Turbo !== 'undefined') return
  initMegaMenu()
})

// Home section parallax
document.addEventListener('turbo:load', initHomeParallax)
document.addEventListener('DOMContentLoaded', function () {
  if (typeof Turbo !== 'undefined') return
  initHomeParallax()
})

// About page depth parallax (scattered layout)
document.addEventListener('turbo:load', initAboutParallax)
document.addEventListener('DOMContentLoaded', function () {
  if (typeof Turbo !== 'undefined') return
  initAboutParallax()
})

// Links to other websites open in a new tab (December 2026): social
// links, links in page text, anything whose host isn't this site. Links
// within the site, mailto: and tel: stay as they are. Turbo leaves
// target="_blank" links alone.
function initExternalLinks() {
  document.querySelectorAll('a[href]').forEach((a) => {
    const url = new URL(a.getAttribute('href'), location.href)
    if (!/^https?:$/.test(url.protocol) || url.host === location.host) return
    a.target = '_blank'
    const rel = new Set((a.rel || '').split(/\s+/).filter(Boolean))
    rel.add('noopener')
    a.rel = [...rel].join(' ')
  })
}
document.addEventListener('turbo:load', initExternalLinks)
document.addEventListener('DOMContentLoaded', function () {
  if (typeof Turbo !== 'undefined') return
  initExternalLinks()
})

// Featured works pinned row (home)
document.addEventListener('turbo:load', initFeaturedScroll)
document.addEventListener('DOMContentLoaded', function () {
  if (typeof Turbo !== 'undefined') return
  initFeaturedScroll()
})

// Fade-in-on-scroll — shared by .section-intro and .masonry-item (each
// selector's own CSS drives what actually fades/staggers; this just
// toggles the trigger class via IntersectionObserver).
// `once`: stay visible after the first reveal. Intros use it with a 0
// threshold, because a tall intro (the whole About text) can never show
// 15% of itself on screen and would otherwise stay half-faded.
function initFadeObserver(selector, { threshold = 0.15, once = false } = {}) {
  const items = document.querySelectorAll(selector)
  if (!items.length) return

  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    items.forEach((item) => item.classList.add('is-visible'))
    return
  }

  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (once) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible')
          observer.unobserve(entry.target)
        }
        return
      }
      entry.target.classList.toggle('is-visible', entry.isIntersecting)
    })
  }, { threshold, rootMargin: '0px 0px -10% 0px' })

  items.forEach((item) => observer.observe(item))
}

// Arriving by a Turbo page swap, the page transition already reveals the
// page, so the intros show at once instead of fading a second time. The
// class goes on <html> before the new page renders (html persists across
// Turbo visits); a full page load starts without it and still fades.
document.addEventListener('turbo:before-render', () => {
  document.documentElement.classList.add('arrived-by-transition')
})

function initFades() {
  if (document.documentElement.classList.contains('arrived-by-transition')) {
    document.querySelectorAll('.section-intro').forEach((el) => el.classList.add('is-visible'))
  }
  initFadeObserver('.section-intro', { threshold: 0, once: true })
  initFadeObserver('.section-intro-aside', { threshold: 0.15, once: true })
  initFadeObserver('.masonry-item')
  initFadeObserver('.scene', { threshold: 0.1, once: true })
}

document.addEventListener('turbo:load', initFades)
document.addEventListener('DOMContentLoaded', function () {
  if (typeof Turbo !== 'undefined') return
  initFades()
})