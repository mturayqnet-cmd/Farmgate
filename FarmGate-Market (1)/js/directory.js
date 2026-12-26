/* ==========================================================================
   FarmGate Market — directory.js  (community.html)
   1. Read filters from the URL (?type=farmer or ?type=retailer)
   2. Filter by type, search text and area; sort by rating, reviews,
      distance or name
   3. Draw the result cards and the region map; hovering a card lights up
      its pin, and hovering a pin lights up its card
   Depends on: products.js, profiles.js
   ========================================================================== */

"use strict";

(function () {
  const results = document.getElementById("dir-results");
  if (!results) return;

  const typeButtons = document.querySelectorAll("[data-dir-type]");
  const search = document.getElementById("dir-search");
  const areaSelect = document.getElementById("dir-area");
  const sortSelect = document.getElementById("dir-sort");
  const countText = document.getElementById("dir-count");
  const map = document.getElementById("dir-map");
  const resetBtn = document.getElementById("dir-reset");

  const state = {
    type: ["farmer", "retailer"].indexOf(new URLSearchParams(location.search).get("type")) !== -1
      ? new URLSearchParams(location.search).get("type") : "all",
    query: "",
    area: "",
    sort: "rating"
  };

  /* ---------- Summary numbers in the banner strip ---------- */
  function fillSummary() {
    let ratings = 0;
    let weighted = 0;
    PROFILES.forEach(function (p) {
      const s = ratingSummary(p);
      ratings += s.total;
      weighted += s.average * s.total;
    });
    setText("sum-farmers", FARMERS.length);
    setText("sum-retailers", RETAILERS.length);
    setText("sum-rating", (weighted / ratings).toFixed(1));
    setText("sum-ratings", ratings.toLocaleString());
  }

  function setText(id, value) {
    const el = document.getElementById(id);
    if (el) el.textContent = value;
  }

  /* ---------- Area options and type counts ---------- */
  function fillAreas() {
    const areas = [];
    PROFILES.forEach(function (p) {
      if (areas.indexOf(p.area) === -1) areas.push(p.area);
    });
    areas.sort().forEach(function (area) {
      const option = document.createElement("option");
      option.value = area;
      option.textContent = area;
      areaSelect.appendChild(option);
    });
  }

  function fillTypeCounts() {
    setText("count-all", PROFILES.length);
    setText("count-farmer", FARMERS.length);
    setText("count-retailer", RETAILERS.length);
  }

  /* ---------- Filtering ---------- */
  function searchText(p) {
    return [p.name, p.owner, p.area, p.tagline, p.stallType || "", TYPE_LABELS[p.type]]
      .concat(profileFoods(p).map(function (f) { return f.name; }))
      .concat(p.extras || [])
      .join(" ").toLowerCase();
  }

  function filtered() {
    const words = state.query.toLowerCase().split(/\s+/).filter(Boolean);
    const list = PROFILES.filter(function (p) {
      if (state.type !== "all" && p.type !== state.type) return false;
      if (state.area && p.area !== state.area) return false;
      const text = searchText(p);
      return words.every(function (w) { return text.indexOf(w) !== -1; });
    });

    const sorters = {
      rating: function (a, b) { return ratingSummary(b).average - ratingSummary(a).average; },
      reviews: function (a, b) { return ratingSummary(b).total - ratingSummary(a).total; },
      distance: function (a, b) { return mapDistance(a, CITY_CENTRE) - mapDistance(b, CITY_CENTRE); },
      name: function (a, b) { return a.name.localeCompare(b.name); }
    };
    return list.sort(sorters[state.sort]);
  }

  /* ---------- Drawing ---------- */
  function render() {
    const list = filtered();
    results.innerHTML = "";

    if (!list.length) {
      results.innerHTML = '<div class="empty-state"><h3>No profiles match</h3>' +
        "<p>Try another word, choose a different area or show both farmers and retailers.</p>" +
        '<button class="btn btn--outline btn--sm" type="button" data-dir-clear>Clear filters</button></div>';
    }

    list.forEach(function (profile, i) {
      const card = createProfileCard(profile);
      card.style.animationDelay = Math.min(i, 8) * 45 + "ms";
      results.appendChild(card);
    });

    const label = state.type === "farmer" ? "farmer" : state.type === "retailer" ? "street retailer" : "profile";
    countText.innerHTML = "Showing <strong>" + list.length + "</strong> " + label + (list.length === 1 ? "" : "s") +
      (state.area ? " in " + escapeHtml(state.area) : "") +
      (state.query ? " matching “" + escapeHtml(state.query) + "”" : "");

    resetBtn.hidden = !(state.query || state.area || state.type !== "all");
    drawMap(list);
  }

  function drawMap(list) {
    map.innerHTML = regionMapSVG({
      pins: PROFILES,
      label: "Map showing where each farm and street retailer is"
    });
    const visible = list.map(function (p) { return p.id; });
    map.querySelectorAll("[data-pin]").forEach(function (pin) {
      const shown = visible.indexOf(pin.dataset.pin) !== -1;
      pin.classList.toggle("is-dimmed", !shown);
      if (!shown) pin.setAttribute("tabindex", "-1");
    });
  }

  function syncButtons() {
    typeButtons.forEach(function (btn) {
      btn.setAttribute("aria-pressed", String(btn.dataset.dirType === state.type));
    });
  }

  /** Keep the address bar in step so a filtered view can be shared. */
  function syncUrl() {
    const url = new URL(location.href);
    if (state.type === "all") url.searchParams.delete("type");
    else url.searchParams.set("type", state.type);
    history.replaceState(null, "", url);
  }

  function clearFilters() {
    state.type = "all";
    state.query = "";
    state.area = "";
    search.value = "";
    areaSelect.value = "";
    syncButtons();
    syncUrl();
    render();
  }

  /* ---------- Card ↔ pin highlighting ---------- */
  function highlight(id, on) {
    const pin = map.querySelector('[data-pin="' + id + '"]');
    const card = results.querySelector('[data-profile-id="' + id + '"]');
    if (pin) {
      pin.classList.toggle("is-active", on);
      if (on) pin.parentNode.appendChild(pin); // bring to front
    }
    if (card) card.classList.toggle("is-highlighted", on);
  }

  function onCardHover(event) {
    const card = event.target.closest(".profile-card");
    if (!card || card.contains(event.relatedTarget)) return;
    highlight(card.dataset.profileId, event.type === "mouseover" || event.type === "focusin");
  }

  function onPinHover(event) {
    const pin = event.target.closest("[data-pin]");
    if (!pin || pin.contains(event.relatedTarget)) return;
    const card = results.querySelector('[data-profile-id="' + pin.dataset.pin + '"]');
    if (card) card.classList.toggle("is-highlighted", event.type === "mouseover" || event.type === "focusin");
  }

  /* ---------- Start ---------- */
  fillSummary();
  fillAreas();
  fillTypeCounts();
  syncButtons();
  render();

  typeButtons.forEach(function (btn) {
    btn.addEventListener("click", function () {
      state.type = btn.dataset.dirType;
      syncButtons();
      syncUrl();
      render();
    });
  });

  let searchTimer;
  search.addEventListener("input", function () {
    clearTimeout(searchTimer);
    searchTimer = setTimeout(function () {
      state.query = search.value.trim();
      render();
    }, 150);
  });

  areaSelect.addEventListener("change", function () {
    state.area = areaSelect.value;
    render();
  });

  sortSelect.addEventListener("change", function () {
    state.sort = sortSelect.value;
    render();
  });

  resetBtn.addEventListener("click", clearFilters);
  results.addEventListener("click", function (event) {
    if (event.target.closest("[data-dir-clear]")) clearFilters();
  });

  ["mouseover", "mouseout", "focusin", "focusout"].forEach(function (type) {
    results.addEventListener(type, onCardHover);
    map.addEventListener(type, onPinHover);
  });
})();
