/* ==========================================================================
   FarmGate Market — hero.js  (Home page)
   Full-screen background carousel:
   - Left / right arrow buttons and dot navigation
   - Autoplay every 7 seconds with a progress bar in the active dot
   - Pauses on hover, on keyboard focus and when the tab is hidden
   - Keyboard arrows and touch swipe
   - Text animation is pure CSS: adding .is-active to a slide makes its
     headline words rise in one by one (see components.css §3)
   ========================================================================== */

"use strict";

document.addEventListener("DOMContentLoaded", function () {
  const hero = document.getElementById("hero");
  if (!hero) return;

  const slides = Array.from(hero.querySelectorAll(".hero-slide"));
  const prevBtn = hero.querySelector(".hero-arrow--prev");
  const nextBtn = hero.querySelector(".hero-arrow--next");
  const dotsWrap = hero.querySelector(".hero-dots");
  const DELAY = 7000;
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  let current = 0;
  let timer = null;
  let paused = false;

  hero.style.setProperty("--hero-delay", DELAY + "ms");

  // Build one dot per slide (the inner span is the progress fill)
  const dots = slides.map(function (_, i) {
    const dot = document.createElement("button");
    dot.type = "button";
    dot.className = "hero-dot";
    dot.setAttribute("aria-label", "Go to slide " + (i + 1));
    dot.innerHTML = "<span></span>";
    dot.addEventListener("click", function () { goTo(i); });
    dotsWrap.appendChild(dot);
    return dot;
  });

  /**
   * Show slide number `index` (wraps around at both ends).
   * Inactive slides are hidden from screen readers and keyboard users.
   */
  function goTo(index) {
    current = (index + slides.length) % slides.length;

    slides.forEach(function (slide, i) {
      const active = i === current;
      slide.classList.toggle("is-active", active);
      slide.setAttribute("aria-hidden", String(!active));
      slide.querySelectorAll("a").forEach(function (link) {
        if (active) link.removeAttribute("tabindex");
        else link.setAttribute("tabindex", "-1");
      });
    });

    dots.forEach(function (dot, i) {
      dot.classList.toggle("is-done", i < current);
      if (i === current) {
        dot.setAttribute("aria-current", "true");
        // Restart the progress animation on the active dot
        const fill = dot.firstElementChild;
        fill.style.animation = "none";
        void fill.offsetWidth;
        fill.style.animation = "";
      } else {
        dot.removeAttribute("aria-current");
      }
    });

    restart();
  }

  function next() { goTo(current + 1); }
  function prev() { goTo(current - 1); }

  function restart() {
    clearTimeout(timer);
    if (!paused && !reduceMotion) timer = setTimeout(next, DELAY);
  }

  function pause() {
    paused = true;
    hero.classList.add("is-paused");
    clearTimeout(timer);
  }

  function resume() {
    paused = false;
    hero.classList.remove("is-paused");
    goTo(current); // restarts timer and progress bar
  }

  prevBtn.addEventListener("click", prev);
  nextBtn.addEventListener("click", next);

  hero.addEventListener("mouseenter", pause);
  hero.addEventListener("mouseleave", resume);
  hero.addEventListener("focusin", pause);
  hero.addEventListener("focusout", function (e) {
    if (!hero.contains(e.relatedTarget)) resume();
  });

  hero.addEventListener("keydown", function (e) {
    if (e.key === "ArrowLeft") prev();
    if (e.key === "ArrowRight") next();
  });

  // Stop the timer while the browser tab is in the background
  document.addEventListener("visibilitychange", function () {
    if (document.hidden) clearTimeout(timer);
    else restart();
  });

  // Swipe on touch screens
  let startX = 0;
  hero.addEventListener("touchstart", function (e) {
    startX = e.changedTouches[0].clientX;
  }, { passive: true });
  hero.addEventListener("touchend", function (e) {
    const distance = e.changedTouches[0].clientX - startX;
    if (Math.abs(distance) > 50) {
      if (distance < 0) next();
      else prev();
    }
  });

  if (reduceMotion) hero.classList.add("is-paused");
  goTo(0);
});
