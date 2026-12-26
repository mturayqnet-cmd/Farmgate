/* ==========================================================================
   FarmGate Market — slider.js  (Home page)
   Testimonial carousel: prev/next buttons, dots, keyboard arrows,
   swipe on touch screens, autoplay that pauses on hover/focus.
   ========================================================================== */

"use strict";

document.addEventListener("DOMContentLoaded", function () {
  document.querySelectorAll("[data-slider]").forEach(initSlider);
});

function initSlider(slider) {
  const track = slider.querySelector(".slider-track");
  const slides = slider.querySelectorAll(".slide");
  const dotsWrap = slider.querySelector(".slider-dots");
  const prevBtn = slider.querySelector("[data-slider-prev]");
  const nextBtn = slider.querySelector("[data-slider-next]");
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let current = 0;
  let autoplay;

  // Build one dot per slide
  slides.forEach(function (_, i) {
    const dot = document.createElement("button");
    dot.type = "button";
    dot.className = "slider-dot";
    dot.setAttribute("aria-label", "Show testimonial " + (i + 1));
    dot.addEventListener("click", function () { goTo(i); restart(); });
    dotsWrap.appendChild(dot);
  });
  const dots = dotsWrap.querySelectorAll(".slider-dot");

  /** Move to slide number i (wraps around at both ends). */
  function goTo(i) {
    current = (i + slides.length) % slides.length;
    track.style.transform = "translateX(-" + current * 100 + "%)";
    slides.forEach(function (slide, n) {
      slide.setAttribute("aria-hidden", String(n !== current));
    });
    dots.forEach(function (dot, n) {
      if (n === current) dot.setAttribute("aria-current", "true");
      else dot.removeAttribute("aria-current");
    });
  }

  function start() {
    if (reduceMotion) return;
    autoplay = setInterval(function () { goTo(current + 1); }, 6000);
  }
  function stop() { clearInterval(autoplay); }
  function restart() { stop(); start(); }

  prevBtn.addEventListener("click", function () { goTo(current - 1); restart(); });
  nextBtn.addEventListener("click", function () { goTo(current + 1); restart(); });

  slider.addEventListener("keydown", function (event) {
    if (event.key === "ArrowLeft") { goTo(current - 1); restart(); }
    if (event.key === "ArrowRight") { goTo(current + 1); restart(); }
  });

  // Pause while the user is reading or using the controls
  slider.addEventListener("mouseenter", stop);
  slider.addEventListener("mouseleave", start);
  slider.addEventListener("focusin", stop);
  slider.addEventListener("focusout", start);

  // Swipe support
  let touchStartX = 0;
  slider.addEventListener("touchstart", function (e) {
    touchStartX = e.changedTouches[0].clientX;
  }, { passive: true });
  slider.addEventListener("touchend", function (e) {
    const distance = e.changedTouches[0].clientX - touchStartX;
    if (Math.abs(distance) > 50) {
      goTo(distance < 0 ? current + 1 : current - 1);
      restart();
    }
  });

  goTo(0);
  start();
}
