/* ==========================================================================
   FarmGate Market — shop.js  (Marketplace page)
   Sidebar filters (search, category, max price, organic, sale, rating),
   sorting, grid/list view, removable filter pills and a mobile toggle.
   Depends on: products.js, cart.js (createProductCard)
   ========================================================================== */

"use strict";

document.addEventListener("DOMContentLoaded", function () {
  const grid = document.getElementById("product-grid");
  if (!grid) return;

  const el = {
    search: document.getElementById("search"),
    sort: document.getElementById("sort"),
    price: document.getElementById("max-price"),
    priceOut: document.getElementById("max-price-out"),
    organic: document.getElementById("organic-only"),
    sale: document.getElementById("sale-only"),
    topRated: document.getElementById("top-rated"),
    count: document.getElementById("results-count"),
    pills: document.getElementById("active-filters"),
    sidebar: document.getElementById("shop-sidebar"),
    sidebarToggle: document.querySelector(".filter-toggle"),
    catButtons: document.querySelectorAll(".cat-btn"),
    viewButtons: document.querySelectorAll(".view-btn")
  };

  // Category counts include products farmers have listed from their dashboard
  el.catButtons.forEach(function (btn) {
    const count = btn.querySelector(".cat-count");
    const cat = btn.dataset.category;
    if (count) count.textContent = PRODUCTS.filter(function (p) { return cat === "all" || p.category === cat; }).length;
  });

  const MAX_PRICE = Number(el.price.max);
  const state = { search: "", category: "all", maxPrice: MAX_PRICE, organic: false, sale: false, topRated: false, sort: "featured" };

  // Links such as shop.html?category=fruits open with that category selected,
  // and shop.html?q=honey (the dashboard search) opens with a search
  const query = new URLSearchParams(window.location.search);
  const fromUrl = query.get("category");
  if (fromUrl && CATEGORY_NAMES[fromUrl]) state.category = fromUrl;
  if (query.get("q")) {
    state.search = query.get("q").trim();
    el.search.value = query.get("q").trim();
  }

  /** Products that match every active filter, sorted. */
  function filteredProducts() {
    const term = state.search.toLowerCase();
    const sorters = {
      "price-asc": function (a, b) { return a.price - b.price; },
      "price-desc": function (a, b) { return b.price - a.price; },
      "name": function (a, b) { return a.name.localeCompare(b.name); },
      "rating": function (a, b) { return b.rating - a.rating; },
      "featured": function (a, b) { return Number(b.featured) - Number(a.featured); }
    };

    return PRODUCTS.filter(function (p) {
      return (!term || (p.name + " " + p.farm + " " + CATEGORY_NAMES[p.category]).toLowerCase().includes(term)) &&
        (state.category === "all" || p.category === state.category) &&
        p.price <= state.maxPrice &&
        (!state.organic || p.organic) &&
        (!state.sale || p.oldPrice) &&
        (!state.topRated || p.rating >= 4.7);
    }).sort(sorters[state.sort] || sorters.featured);
  }

  /** One removable pill per active filter. */
  function renderPills() {
    const pills = [];
    if (state.search) pills.push(["search", "“" + state.search + "”"]);
    if (state.category !== "all") pills.push(["category", CATEGORY_NAMES[state.category]]);
    if (state.maxPrice < MAX_PRICE) pills.push(["maxPrice", "Up to " + formatPrice(state.maxPrice)]);
    if (state.organic) pills.push(["organic", "Organic"]);
    if (state.sale) pills.push(["sale", "On sale"]);
    if (state.topRated) pills.push(["topRated", "4.7★ and above"]);

    el.pills.innerHTML = pills.map(function (p) {
      return '<span class="filter-pill">' + p[1] + '<button type="button" data-clear="' + p[0] + '" aria-label="Remove filter ' + p[1] + '">×</button></span>';
    }).join("");
  }

  function render() {
    const list = filteredProducts();
    grid.innerHTML = "";

    if (!list.length) {
      grid.innerHTML =
        '<div class="empty-state"><h3>No products found</h3>' +
        "<p>Try a different search word or remove a filter.</p>" +
        '<button class="btn btn--outline btn--sm" type="button" id="reset-filters">Clear all filters</button></div>';
    } else {
      list.forEach(function (p, i) {
        const card = createProductCard(p);
        card.classList.add("is-entering");
        card.style.setProperty("--i", Math.min(i, 8));
        grid.appendChild(card);
      });
    }

    el.count.innerHTML = "Showing <strong>" + list.length + "</strong> of " + PRODUCTS.length + " products";
    el.catButtons.forEach(function (btn) {
      btn.setAttribute("aria-pressed", String(btn.dataset.category === state.category));
    });
    renderPills();
  }

  function resetFilters() {
    Object.assign(state, { search: "", category: "all", maxPrice: MAX_PRICE, organic: false, sale: false, topRated: false });
    syncInputs();
    render();
    el.search.focus();
  }

  /** Make the form controls match the state (after pill removal or reset). */
  function syncInputs() {
    el.search.value = state.search;
    el.price.value = state.maxPrice;
    el.priceOut.textContent = formatPrice(state.maxPrice);
    el.organic.checked = state.organic;
    el.sale.checked = state.sale;
    el.topRated.checked = state.topRated;
  }

  /* ---------- Events ---------- */
  let typingTimer;
  el.search.addEventListener("input", function () {
    clearTimeout(typingTimer);
    typingTimer = setTimeout(function () {
      state.search = el.search.value.trim();
      render();
    }, 200);
  });
  document.getElementById("shop-filters").addEventListener("submit", function (e) { e.preventDefault(); });

  el.catButtons.forEach(function (btn) {
    btn.addEventListener("click", function () {
      state.category = btn.dataset.category;
      render();
    });
  });

  el.price.addEventListener("input", function () {
    state.maxPrice = Number(el.price.value);
    el.priceOut.textContent = formatPrice(state.maxPrice);
    render();
  });

  [["organic", el.organic], ["sale", el.sale], ["topRated", el.topRated]].forEach(function (pair) {
    pair[1].addEventListener("change", function () {
      state[pair[0]] = pair[1].checked;
      render();
    });
  });

  el.sort.addEventListener("change", function () {
    state.sort = el.sort.value;
    render();
  });

  // Grid / list view
  el.viewButtons.forEach(function (btn) {
    btn.addEventListener("click", function () {
      grid.classList.toggle("is-list", btn.dataset.view === "list");
      el.viewButtons.forEach(function (b) { b.setAttribute("aria-pressed", String(b === btn)); });
    });
  });

  // Remove a single filter pill, or reset everything
  document.addEventListener("click", function (e) {
    const clear = e.target.closest("[data-clear]");
    if (clear) {
      const key = clear.dataset.clear;
      state[key] = key === "category" ? "all" : key === "maxPrice" ? MAX_PRICE : key === "search" ? "" : false;
      syncInputs();
      render();
    }
    if (e.target.closest("#reset-filters")) resetFilters();
  });

  // Mobile: show / hide the sidebar
  el.sidebarToggle.addEventListener("click", function () {
    const open = el.sidebar.classList.toggle("is-open");
    el.sidebarToggle.setAttribute("aria-expanded", String(open));
    el.sidebarToggle.lastChild.textContent = open ? " Hide filters" : " Show filters";
  });

  syncInputs();
  render();
});
