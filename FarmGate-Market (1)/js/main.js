/* ==========================================================================
   FarmGate Market — main.js
   Site-wide features loaded on every page:
   1. Mobile navigation (hamburger menu)
   2. Light / dark theme toggle (saved in localStorage)
   3. Header shadow on scroll + back-to-top button
   4. Scroll-reveal animations
   5. Animated statistic counters
   6. Toast notifications (used by other scripts)
   7. Newsletter form (validated, sent to the FarmGate inbox)
   8. Footer year
   ========================================================================== */

"use strict";

/** Shared email pattern (also used by form-validation.js) */
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i;

/* 6. TOAST — defined first so every script can call showToast() -------- */
let toastTimer;

/**
 * Show a short message at the bottom of the screen.
 * @param {string} message - text to display
 */
function showToast(message) {
  const toast = document.getElementById("toast");
  if (!toast) return;
  toast.textContent = message;
  toast.classList.add("is-visible");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(function () {
    toast.classList.remove("is-visible");
  }, 2800);
}

document.addEventListener("DOMContentLoaded", function () {
  initMobileNav();
  initThemeToggle();
  initScrollEffects();
  initReveal();
  initCounters();
  initNewsletter();

  const year = document.getElementById("year");
  if (year) year.textContent = new Date().getFullYear();
});

/* 1. MOBILE NAVIGATION -------------------------------------------------- */
function initMobileNav() {
  const toggle = document.querySelector(".menu-toggle");
  const nav = document.getElementById("primary-nav");
  if (!toggle || !nav) return;

  function setOpen(isOpen) {
    nav.classList.toggle("is-open", isOpen);
    toggle.setAttribute("aria-expanded", String(isOpen));
    toggle.setAttribute("aria-label", isOpen ? "Close menu" : "Open menu");
  }

  toggle.addEventListener("click", function () {
    setOpen(toggle.getAttribute("aria-expanded") !== "true");
  });

  // Close when a link is chosen, when Escape is pressed, or on desktop resize
  nav.addEventListener("click", function (event) {
    if (event.target.closest("a")) setOpen(false);
  });

  document.addEventListener("keydown", function (event) {
    if (event.key === "Escape" && nav.classList.contains("is-open")) {
      setOpen(false);
      toggle.focus();
    }
  });

  window.matchMedia("(min-width: 1024px)").addEventListener("change", function (mq) {
    if (mq.matches) setOpen(false);
  });
}

/* 2. THEME TOGGLE ------------------------------------------------------- */
function initThemeToggle() {
  const buttons = document.querySelectorAll(".theme-toggle"); // header + phone menu + dashboard
  if (!buttons.length) return;
  const root = document.documentElement;

  function applyTheme(theme) {
    if (theme === "dark") {
      root.setAttribute("data-theme", "dark");
    } else {
      root.removeAttribute("data-theme");
    }
    const isDark = theme === "dark";
    buttons.forEach(function (button) {
      button.setAttribute("aria-pressed", String(isDark));
      button.setAttribute("aria-label", isDark ? "Switch to light mode" : "Switch to dark mode");
    });
  }

  applyTheme(root.getAttribute("data-theme") === "dark" ? "dark" : "light");

  buttons.forEach(function (button) {
    button.addEventListener("click", function () {
      const next = root.getAttribute("data-theme") === "dark" ? "light" : "dark";
      applyTheme(next);
      try {
        localStorage.setItem("fg-theme", next);
      } catch (e) {
        /* storage blocked (private mode): theme still changes for this visit */
      }
    });
  });
}

/* 3. HEADER SHADOW + BACK TO TOP --------------------------------------- */
function initScrollEffects() {
  const header = document.querySelector(".site-header");
  const backToTop = document.querySelector(".back-to-top");

  function onScroll() {
    const y = window.scrollY;
    if (header) header.classList.toggle("is-scrolled", y > 10);
    if (backToTop) backToTop.classList.toggle("is-visible", y > 600);
  }

  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  if (backToTop) {
    backToTop.addEventListener("click", function () {
      window.scrollTo({ top: 0, behavior: "smooth" });
      document.getElementById("main").focus({ preventScroll: true });
    });
  }
}

/* 4. SCROLL REVEAL ------------------------------------------------------ */
function initReveal() {
  const items = document.querySelectorAll(".reveal");
  if (!items.length) return;

  // Older browsers: just show everything
  if (!("IntersectionObserver" in window)) {
    items.forEach(function (el) { el.classList.add("is-revealed"); });
    return;
  }

  const observer = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (entry.isIntersecting) {
        entry.target.classList.add("is-revealed");
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.15 });

  items.forEach(function (el, index) {
    el.style.transitionDelay = (index % 4) * 90 + "ms"; // gentle stagger
    observer.observe(el);
  });
}

/* 5. ANIMATED COUNTERS -------------------------------------------------- */
function initCounters() {
  const counters = document.querySelectorAll("[data-count]");
  if (!counters.length) return;

  function animate(el) {
    const target = Number(el.dataset.count);
    const suffix = el.dataset.suffix || "";
    const duration = 1600;
    const start = performance.now();

    function frame(now) {
      const progress = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3); // ease-out
      el.textContent = Math.round(target * eased).toLocaleString() + suffix;
      if (progress < 1) requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }

  if (!("IntersectionObserver" in window)) {
    counters.forEach(animate);
    return;
  }

  const observer = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (entry.isIntersecting) {
        animate(entry.target);
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.5 });

  counters.forEach(function (el) { observer.observe(el); });
}

/* 7. NEWSLETTER FORM ---------------------------------------------------- */
function initNewsletter() {
  const form = document.getElementById("newsletter-form");
  if (!form) return;
  const input = form.querySelector("input[type='email']");
  const msg = document.getElementById("newsletter-msg");

  form.addEventListener("submit", function (event) {
    event.preventDefault();
    const value = input.value.trim();
    msg.classList.remove("is-success");

    if (value === "") {
      msg.textContent = "Please enter your email address.";
      input.setAttribute("aria-invalid", "true");
      input.focus();
    } else if (!EMAIL_PATTERN.test(value)) {
      msg.textContent = "That email doesn't look right. Try name@example.com";
      input.setAttribute("aria-invalid", "true");
      input.focus();
    } else {
      input.removeAttribute("aria-invalid");
      const button = form.querySelector("button[type='submit']");
      button.disabled = true;
      msg.textContent = "Subscribing…";
      // Sends the address to the FarmGate inbox (js/account.js)
      sendToInbox("New newsletter subscriber", { "Email": value, "Wants": "Weekly harvest prices" })
        .then(function () {
          msg.textContent = "Thanks! You'll get harvest prices every Monday.";
          msg.classList.add("is-success");
          form.reset();
        })
        .catch(function () {
          // Pages opened from a folder can't reach the mail service: use the email app instead
          window.location.href = inboxMailto("Subscribe me to FarmGate harvest prices", { "Email": value });
          msg.textContent = "Your email app has opened. Press send to finish subscribing.";
          msg.classList.add("is-success");
        })
        .finally(function () { button.disabled = false; });
    }
  });
}
