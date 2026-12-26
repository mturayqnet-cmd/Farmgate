/* ==========================================================================
   FarmGate Market — home.js  (Home page)
   1. Featured products with filter tabs (animated re-render)
   2. "Deal of the week" countdown to Sunday 23:59
   Depends on: products.js, cart.js (createProductCard)
   ========================================================================== */

"use strict";

document.addEventListener("DOMContentLoaded", function () {
  initFeaturedProducts();
  initCountdown();
});

/* 1. FEATURED PRODUCTS --------------------------------------------------- */
function initFeaturedProducts() {
  const grid = document.getElementById("featured-products");
  if (!grid) return;
  const tabs = document.querySelectorAll(".filter-tab");
  const MAX = 8;

  function render(category) {
    const list = PRODUCTS.filter(function (p) {
      return category === "all" ? true : p.category === category;
    })
      // Featured items first, then the rest
      .sort(function (a, b) { return Number(b.featured) - Number(a.featured); })
      .slice(0, MAX);

    grid.innerHTML = "";
    list.forEach(function (product, i) {
      const card = createProductCard(product);
      card.classList.add("is-entering");
      card.style.setProperty("--i", i);
      grid.appendChild(card);
    });

    tabs.forEach(function (tab) {
      tab.setAttribute("aria-pressed", String(tab.dataset.filter === category));
    });
  }

  tabs.forEach(function (tab) {
    tab.addEventListener("click", function () { render(tab.dataset.filter); });
  });

  render("all");
}

/* 2. COUNTDOWN ----------------------------------------------------------- */
function initCountdown() {
  const box = document.getElementById("countdown");
  if (!box) return;

  const out = {
    days: box.querySelector("[data-unit='days']"),
    hours: box.querySelector("[data-unit='hours']"),
    minutes: box.querySelector("[data-unit='minutes']"),
    seconds: box.querySelector("[data-unit='seconds']")
  };

  /** The deal ends next Sunday at 23:59:59 (local time). */
  function endOfWeek() {
    const end = new Date();
    const daysToSunday = (7 - end.getDay()) % 7;
    end.setDate(end.getDate() + daysToSunday);
    end.setHours(23, 59, 59, 999);
    return end;
  }

  let deadline = endOfWeek();
  const pad = function (n) { return String(n).padStart(2, "0"); };

  function tick() {
    let ms = deadline - Date.now();
    if (ms <= 0) {
      deadline = endOfWeek(); // a new weekly deal starts
      ms = deadline - Date.now();
    }
    const totalSeconds = Math.floor(ms / 1000);
    out.days.textContent = Math.floor(totalSeconds / 86400);
    out.hours.textContent = pad(Math.floor((totalSeconds % 86400) / 3600));
    out.minutes.textContent = pad(Math.floor((totalSeconds % 3600) / 60));
    out.seconds.textContent = pad(totalSeconds % 60);
  }

  tick();
  setInterval(tick, 1000);
}
