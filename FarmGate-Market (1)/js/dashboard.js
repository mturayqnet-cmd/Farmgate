/* ==========================================================================
   FarmGate Market — dashboard.js  (dashboard.html)
   One page, three dashboards. Each role gets its own layout and tools:
   - Farmer   "Farm HQ"        green sidebar: products, orders, earnings,
                                farm profile
   - Retailer "Stall Manager"  amber icon rail: today, buy stock, stall menu,
                                orders, stall profile
   - Buyer    "My Market"      top navigation: home, orders, favourites
   1. Start: sign-in check, shell, navigation (#section in the address)
   2. Building blocks: cards, empty states, dialogs, chart, photo picker
   3. Shared sections: orders, favourites, settings
   4. Farmer sections
   5. Retailer sections
   6. Buyer sections
   7. Events
   Depends on: products.js, account.js, profiles.js, plans.js (farmer
   plans, payments and verification), main.js, cart.js
   ========================================================================== */

"use strict";

(function () {
  const root = document.getElementById("dash-root");
  if (!root) return;

  let user = currentUser();
  if (!user) {
    location.replace("login.html?next=" + encodeURIComponent("dashboard.html" + location.hash));
    return;
  }
  const role = user.role;
  const info = ROLE_INFO[role];

  /* ======================================================================
     1. START
     ====================================================================== */

  const PATHS = {
    grid: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
    home: '<path d="M3 11l9-8 9 8"/><path d="M5 10v10h14V10"/><path d="M10 20v-6h4v6"/>',
    leaf: '<path d="M5 19C5 10 10 4 20 4c0 10-6 15-15 15z"/><path d="M5 19l8-8"/>',
    box: '<path d="M21 8l-9-5-9 5 9 5 9-5z"/><path d="M3 8v8l9 5 9-5V8"/><path d="M12 13v8"/>',
    chart: '<path d="M3 3v18h18"/><path d="M7 15v3M12 10v8M17 6v12"/>',
    store: '<path d="M3 9l1.5-5h15L21 9"/><path d="M3 9a3 3 0 0 0 6 0 3 3 0 0 0 6 0 3 3 0 0 0 6 0"/><path d="M5 12v8h14v-8"/><path d="M10 20v-5h4v5"/>',
    cog: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M4.2 4.2l2.1 2.1M17.7 17.7l2.1 2.1M2 12h3M19 12h3M4.2 19.8l2.1-2.1M17.7 6.3l2.1-2.1"/>',
    cart: '<path d="M3 4h2l2.4 11.2a2 2 0 0 0 2 1.6h7.7a2 2 0 0 0 2-1.5L21 8H6"/><circle cx="10" cy="20.5" r="1.3"/><circle cx="17" cy="20.5" r="1.3"/>',
    basket: '<path d="M4 10h16l-1.6 9.1a2 2 0 0 1-2 1.6H7.6a2 2 0 0 1-2-1.6z"/><path d="M8.5 10L12 4l3.5 6"/>',
    list: '<path d="M9 6h12M9 12h12M9 18h12"/><circle cx="4" cy="6" r="1.2"/><circle cx="4" cy="12" r="1.2"/><circle cx="4" cy="18" r="1.2"/>',
    heart: '<path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8l1 1.1L12 21l7.8-7.5 1-1.1a5.5 5.5 0 0 0 0-7.8z"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    edit: '<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/>',
    trash: '<path d="M3 6h18"/><path d="M8 6V4h8v2"/><path d="M19 6l-1 14H6L5 6"/>',
    eye: '<path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8S1 12 1 12z"/><circle cx="12" cy="12" r="3"/>',
    eyeOff: '<path d="M17.9 17.9A10.5 10.5 0 0 1 12 20c-7 0-11-8-11-8a19 19 0 0 1 5.1-5.9M9.9 4.2A10 10 0 0 1 12 4c7 0 11 8 11 8a19 19 0 0 1-2.2 3.2"/><path d="M1 1l22 22"/>',
    bell: '<path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.7 21a2 2 0 0 1-3.4 0"/>',
    phone: '<path d="M5 3h4l2 5-2.5 1.5a11 11 0 0 0 6 6L16 13l5 2v4a2 2 0 0 1-2 2A17 17 0 0 1 3 5a2 2 0 0 1 2-2z"/>',
    pin: '<path d="M12 21s7-6.2 7-12a7 7 0 0 0-14 0c0 5.8 7 12 7 12z"/><circle cx="12" cy="9" r="2.5"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
    check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
    x: '<path d="M6 6l12 12M18 6L6 18"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/>',
    upload: '<path d="M12 16V4M7 9l5-5 5 5"/><path d="M4 16v4h16v-4"/>',
    star: '<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/>',
    truck: '<path d="M3 6h11v10H3z"/><path d="M14 10h4l3 3v3h-7"/><circle cx="7" cy="18" r="2"/><circle cx="17" cy="18" r="2"/>',
    wallet: '<path d="M3 7a2 2 0 0 1 2-2h13v4"/><path d="M3 7v10a2 2 0 0 0 2 2h15V9H5a2 2 0 0 1-2-2z"/><circle cx="16" cy="14" r="1.3"/>',
    tag: '<path d="M20.6 13.4l-7.2 7.2a2 2 0 0 1-2.8 0L3 13V3h10l7.6 7.6a2 2 0 0 1 0 2.8z"/><circle cx="7.5" cy="7.5" r="1.5"/>',
    users: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0"/><path d="M16 4.5a3.5 3.5 0 0 1 0 7M18 14a6 6 0 0 1 3.5 6"/>',
    external: '<path d="M14 3h7v7"/><path d="M10 14L21 3"/><path d="M21 14v7H3V3h7"/>',
    trend: '<path d="M3 17l6-6 4 4 8-8"/><path d="M14 7h7v7"/>',
    percent: '<path d="M19 5L5 19"/><circle cx="6.5" cy="6.5" r="2.5"/><circle cx="17.5" cy="17.5" r="2.5"/>',
    logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="M16 17l5-5-5-5M21 12H9"/>',
    camera: '<path d="M4 8h3l2-3h6l2 3h3v12H4z"/><circle cx="12" cy="13.5" r="3.5"/>',
    lock: '<rect x="4" y="10" width="16" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>',
    shield: '<path d="M12 3l8 3v6c0 4.5-3.4 8.3-8 9-4.6-.7-8-4.5-8-9V6z"/><path d="M8.5 12l2.5 2.5 4.5-5"/>',
    calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
    receipt: '<path d="M5 3h14v18l-3-2-2 2-2-2-2 2-2-2-3 2z"/><path d="M9 8h6M9 12h6M9 16h3"/>',
    layers: '<path d="M12 3l9 5-9 5-9-5z"/><path d="M3 13l9 5 9-5"/>',
    sparkle: '<path d="M12 3v4M12 17v4M3 12h4M17 12h4M5.6 5.6l2.8 2.8M15.6 15.6l2.8 2.8M5.6 18.4l2.8-2.8M15.6 8.4l2.8-2.8"/>'
  };

  function ic(name) {
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (PATHS[name] || "") + "</svg>";
  }

  /** Google's "G", for members who sign in with Google. */
  const GOOGLE_G = '<svg viewBox="0 0 48 48" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/><path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/><path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/><path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/></svg>';

  /** Spinner on a dialog's submit button while Supabase answers. */
  function setSubmitting(form, busy) {
    const btn = form.querySelector("[type=submit]");
    if (!btn) return;
    if (busy) {
      btn.dataset.idle = btn.innerHTML;
      btn.innerHTML = '<span class="spinner" aria-hidden="true"></span><span>Please wait…</span>';
      btn.classList.add("is-loading");
    } else if (btn.dataset.idle !== undefined) {
      btn.innerHTML = btn.dataset.idle;
      delete btn.dataset.idle;
      btn.classList.remove("is-loading");
    }
    btn.disabled = busy;
  }

  const NAV = {
    farmer: [
      { id: "overview", label: "Overview", icon: "grid" },
      { id: "products", label: "My harvests", icon: "leaf" },
      { id: "orders", label: "Orders", icon: "box" },
      { id: "earnings", label: "Earnings", icon: "chart" },
      { id: "plan", label: "Subscription", icon: "wallet", extra: true },
      { id: "verify", label: "Verification", icon: "shield", extra: true },
      { id: "profile", label: "Farm profile", icon: "store" },
      { id: "settings", label: "Settings", icon: "cog", extra: true }
    ],
    retailer: [
      { id: "overview", label: "Today", icon: "grid" },
      { id: "stock", label: "Buy stock", icon: "cart" },
      { id: "menu", label: "My menu", icon: "list" },
      { id: "orders", label: "Orders", icon: "box" },
      { id: "favourites", label: "Favourites", icon: "heart", extra: true },
      { id: "profile", label: "Stall profile", icon: "store" },
      { id: "settings", label: "Settings", icon: "cog", extra: true }
    ],
    buyer: [
      { id: "overview", label: "Home", icon: "home" },
      { id: "orders", label: "My orders", icon: "box" },
      { id: "favourites", label: "Favourites", icon: "heart" },
      { id: "settings", label: "Settings", icon: "cog" }
    ]
  };

  const ui = { productFilter: "all", productQuery: "", orderFilter: role === "farmer" ? "requested" : "all", stockCategory: "all", stockQuery: "", planCycle: "monthly" };

  document.body.classList.add("dash-page", "dash-page--" + role);
  root.innerHTML = shellHTML();
  const content = document.getElementById("dash-content");

  function shellHTML() {
    const nav = '<nav class="dash-nav" aria-label="' + info.dashboard + ' sections"><ul>' + NAV[role].map(function (item) {
      return "<li" + (item.extra ? ' class="dash-nav-extra"' : "") + '><a href="#' + item.id + '" data-nav="' + item.id + '">' +
        ic(item.icon) + '<span class="dash-nav-label">' + item.label + '</span><span class="dash-nav-badge" data-badge="' + item.id + '" hidden></span></a></li>';
    }).join("") + "</ul></nav>";

    const brand = '<a class="dash-brand" href="index.html" aria-label="FarmGate Market home">' + POP_ICONS.logo +
      '<span class="dash-brand-text">Farm<span>Gate</span><small>' + info.dashboard + "</small></span></a>";

    const actions = '<div class="dash-actions">' +
      '<a class="dash-link" href="shop.html">' + ic("basket") + "<span>Marketplace</span></a>" +
      '<button class="icon-btn theme-toggle" type="button" aria-label="Switch to dark mode" aria-pressed="false">' +
        '<svg class="icon-moon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/></svg>' +
        '<svg class="icon-sun" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="4.5"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg></button>' +
      '<div class="dash-notes"><button class="icon-btn dash-bell" type="button" aria-expanded="false" aria-controls="notes-panel" aria-label="Notifications">' + ic("bell") +
        '<span class="dash-bell-count" hidden></span></button>' +
        '<div class="notes-panel" id="notes-panel" hidden><div class="notes-head"><strong>Notifications</strong>' +
        '<button class="text-btn" type="button" data-action="notes-read">Mark all as read</button></div><ul class="notes-list" id="notes-list"></ul></div></div>' +
      '<button class="icon-btn cart-toggle" type="button" aria-label="Open basket" aria-controls="cart-drawer" aria-expanded="false">' + ic("cart") +
        '<span class="cart-count" aria-hidden="true" hidden>0</span></button>' +
      '<a class="icon-btn account-btn" href="login.html" aria-label="Account">' + ic("users") + "</a>" +
      "</div>";

    const heading = '<div class="dash-heading"><p class="dash-greeting">' + greeting() + ", " + escapeHtml(firstNameOf(user.name)) + "</p>" +
      '<h1 id="dash-title" tabindex="-1">Overview</h1></div>';

    if (role === "buyer") {
      return '<div class="dash dash--buyer">' +
        '<header class="dash-header"><div class="dash-container dash-header-inner">' + brand + nav + actions + "</div></header>" +
        '<main id="main" class="dash-main" tabindex="-1"><div class="dash-container">' + heading + '<div id="dash-content" class="dash-content"></div></div></main></div>';
    }

    const publicLink = user.business ? '<a class="dash-side-link" href="profile.html?id=' + encodeURIComponent(user.business.slug) + '">' + ic("external") + "View my public profile</a>" : "";
    return '<div class="dash dash--' + role + '">' +
      '<aside class="dash-sidebar">' + brand + nav +
        '<div class="dash-side-foot">' + publicLink +
          '<div class="dash-help">' + ic("phone") + '<p><strong>Need help?</strong>Call the FarmGate team<br><a href="tel:' + SITE.phoneLink + '">' + SITE.phone + "</a></p></div>" +
        "</div></aside>" +
      '<div class="dash-body"><header class="dash-topbar">' +
        '<a class="dash-brand dash-brand--mobile" href="index.html" aria-label="FarmGate Market home">' + POP_ICONS.logo + "</a>" + heading + actions +
      "</header>" +
      '<main id="main" class="dash-main" tabindex="-1"><div id="dash-content" class="dash-content"></div></main></div></div>';
  }

  const SECTIONS = {
    farmer: { overview: farmerOverview, products: farmerProducts_, orders: farmerOrders, earnings: farmerEarnings, plan: farmerPlan, verify: farmerVerify, profile: farmProfile, settings: settings },
    retailer: { overview: retailerOverview, stock: retailerStock, menu: retailerMenu, orders: buyerOrders, favourites: favourites, profile: stallProfile, settings: settings },
    buyer: { overview: buyerOverview, orders: buyerOrders, favourites: favourites, settings: settings }
  }[role];

  function currentSection() {
    const id = location.hash.slice(1);
    return NAV[role].some(function (n) { return n.id === id; }) ? id : "overview";
  }

  /** Draw the current section. */
  function render(moveFocus) {
    user = currentUser() || user;
    const id = currentSection();
    const item = NAV[role].find(function (n) { return n.id === id; });
    document.getElementById("dash-title").textContent = id === "overview" ? info.dashboard : item.label;
    document.title = item.label + " · " + info.dashboard + " | FarmGate Market";
    root.querySelectorAll("[data-nav]").forEach(function (a) {
      if (a.dataset.nav === id) a.setAttribute("aria-current", "page");
      else a.removeAttribute("aria-current");
    });
    content.innerHTML = SECTIONS[id]();
    hydrate();
    if (typeof startCountdowns === "function") startCountdowns();
    updateBadges();
    renderNotes();
    if (moveFocus) {
      window.scrollTo(0, 0);
      document.getElementById("dash-title").focus({ preventScroll: true });
    }
  }

  /** Put real product and profile cards into placeholders. */
  function hydrate() {
    content.querySelectorAll("[data-product-cards]").forEach(function (el) {
      el.dataset.productCards.split(",").filter(Boolean).forEach(function (id) {
        const p = getProduct(id);
        if (p) el.appendChild(createProductCard(p));
      });
    });
    content.querySelectorAll("[data-profile-cards]").forEach(function (el) {
      el.dataset.profileCards.split(",").filter(Boolean).forEach(function (id) {
        const p = getProfile(id);
        if (p) el.appendChild(createProfileCard(p));
      });
    });
    content.querySelectorAll("img").forEach(function (img) {
      img.addEventListener("error", function () { this.style.visibility = "hidden"; });
    });
    if (role === "retailer" && currentSection() === "overview") updatePlanner();
  }

  function updateBadges() {
    const counts = {};
    if (role === "farmer") {
      counts.orders = sellerParts().filter(function (x) { return x.part.status === "requested"; }).length;
    } else {
      counts.orders = ordersForBuyer(user.id).filter(function (o) { return ["requested", "confirmed", "ready"].indexOf(orderStatus(o)) !== -1; }).length;
    }
    root.querySelectorAll("[data-badge]").forEach(function (b) {
      const n = counts[b.dataset.badge] || 0;
      b.hidden = !n;
      b.textContent = n;
    });
  }

  /* ---------- Notifications ---------- */
  function renderNotes() {
    const notes = notesFor(user.id);
    const unread = notes.filter(function (n) { return !n.read; }).length;
    const count = root.querySelector(".dash-bell-count");
    count.hidden = !unread;
    count.textContent = unread > 9 ? "9+" : unread;
    document.getElementById("notes-list").innerHTML = notes.length
      ? notes.slice(0, 12).map(function (n) {
          return '<li class="' + (n.read ? "" : "is-unread") + '"><a href="' + escapeHtml(n.link) + '">' + escapeHtml(n.text) +
            "<time>" + timeAgo(n.at) + "</time></a></li>";
        }).join("")
      : '<li class="notes-empty">' + ic("bell") + "You're all caught up.</li>";
  }

  /* ======================================================================
     2. BUILDING BLOCKS
     ====================================================================== */

  function money(v) {
    return formatPrice(v);
  }

  function fmtDate(iso, withTime) {
    const d = new Date(iso);
    const date = d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
    return withTime ? date + ", " + d.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" }) : date;
  }

  function timeAgo(iso) {
    const s = Math.max(1, Math.round((Date.now() - new Date(iso).getTime()) / 1000));
    if (s < 60) return "Just now";
    if (s < 3600) return Math.floor(s / 60) + " min ago";
    if (s < 86400) return Math.floor(s / 3600) + " h ago";
    if (s < 604800) return Math.floor(s / 86400) + " d ago";
    return fmtDate(iso);
  }

  function sectionHead(title, text, actions) {
    return '<header class="dash-section-head"><div><h2>' + title + "</h2>" + (text ? "<p>" + text + "</p>" : "") + "</div>" +
      (actions ? '<div class="dash-section-actions">' + actions + "</div>" : "") + "</header>";
  }

  function stat(icon, label, value, note, tone) {
    return '<article class="stat-card' + (tone ? " stat-card--" + tone : "") + '"><span class="stat-card-icon">' + ic(icon) + "</span>" +
      '<div><p class="stat-card-label">' + label + '</p><p class="stat-card-value">' + value + "</p>" +
      (note ? '<p class="stat-card-note">' + note + "</p>" : "") + "</div></article>";
  }

  function empty(icon, title, text, action) {
    return '<div class="dash-empty"><span class="dash-empty-icon">' + ic(icon) + "</span><h3>" + title + "</h3><p>" + text + "</p>" + (action || "") + "</div>";
  }

  function pill(status) {
    return '<span class="order-pill order-pill--' + status + '">' + ORDER_STATUS[status] + "</span>";
  }

  function card(title, body, extraClass, headAction) {
    return '<section class="dash-card' + (extraClass ? " " + extraClass : "") + '">' +
      (title ? '<header class="dash-card-head"><h3>' + title + "</h3>" + (headAction || "") + "</header>" : "") + body + "</section>";
  }

  function chips(group, current, options) {
    return '<div class="dash-chips" role="group" aria-label="Filter">' + options.map(function (o) {
      return '<button class="filter-chip" type="button" data-action="filter" data-group="' + group + '" data-value="' + o[0] + '" aria-pressed="' + (o[0] === current) + '">' +
        o[1] + (o[2] !== undefined ? ' <span class="chip-count">' + o[2] + "</span>" : "") + "</button>";
    }).join("") + "</div>";
  }

  function checklist(items) {
    const done = items.filter(function (i) { return i.done; }).length;
    if (done === items.length) return "";
    return card("Get set up", '<div class="setup-progress"><span style="width:' + Math.round(done / items.length * 100) + '%"></span></div>' +
      '<p class="setup-count">' + done + " of " + items.length + " done</p>" +
      '<ol class="setup-list">' + items.map(function (i) {
        return '<li class="' + (i.done ? "is-done" : "") + '"><span class="setup-tick">' + ic(i.done ? "check" : i.icon) + "</span>" +
          "<div><strong>" + i.title + "</strong><p>" + i.text + "</p></div>" +
          (!i.done && i.href ? '<a class="btn btn--outline btn--sm" href="' + i.href + '">' + i.cta + "</a>" : "") + "</li>";
      }).join("") + "</ol>", "setup-card");
  }

  /* Bar chart: one series, so no legend; the card title names it. Hover or
     focus a bar for its value; a hidden table carries the same data. */
  function barChart(points, label) {
    const W = 640, H = 240, L = 58, R = 10, T = 16, B = 34;
    const plotW = W - L - R, plotH = H - T - B;
    const top = niceMax(Math.max.apply(null, points.map(function (p) { return p.value; })));
    const step = plotW / points.length;
    const barW = Math.min(46, step - 2 - step * 0.3);
    let svg = '<svg class="bar-chart" viewBox="0 0 ' + W + " " + H + '" role="img" aria-label="' + escapeHtml(label) + '">';
    for (let i = 0; i <= 4; i++) {
      const y = T + plotH - (plotH * i) / 4;
      svg += '<line class="chart-grid" x1="' + L + '" x2="' + (W - R) + '" y1="' + y + '" y2="' + y + '"/>' +
        '<text class="chart-axis" x="' + (L - 10) + '" y="' + (y + 4) + '" text-anchor="end">' + shortMoney((top * i) / 4) + "</text>";
    }
    points.forEach(function (p, i) {
      const x = L + step * i + (step - barW) / 2;
      const h = (plotH * p.value) / top;
      const y = T + plotH - h;
      svg += '<g class="chart-bar" tabindex="0" data-label="' + escapeHtml(p.full || p.label) + '" data-value="' + escapeHtml(money(p.value)) + '">' +
        "<title>" + escapeHtml((p.full || p.label) + ": " + money(p.value)) + "</title>" +
        '<rect class="chart-hit" x="' + (L + step * i) + '" y="' + T + '" width="' + step + '" height="' + plotH + '"/>' +
        (h >= 1 ? '<path class="chart-mark" d="' + roundedTop(x, y, barW, h, 4) + '"/>' : "") +
        '<text class="chart-axis" x="' + (x + barW / 2) + '" y="' + (H - 12) + '" text-anchor="middle">' + escapeHtml(p.label) + "</text></g>";
    });
    svg += '<line class="chart-base" x1="' + L + '" x2="' + (W - R) + '" y1="' + (T + plotH) + '" y2="' + (T + plotH) + '"/></svg>';
    const table = '<table class="visually-hidden"><caption>' + escapeHtml(label) + "</caption><tbody>" +
      points.map(function (p) { return "<tr><th scope=\"row\">" + escapeHtml(p.full || p.label) + "</th><td>" + money(p.value) + "</td></tr>"; }).join("") + "</tbody></table>";
    return '<div class="chart">' + svg + '<div class="chart-tip" hidden></div>' + table + "</div>";
  }

  function roundedTop(x, y, w, h, r) {
    r = Math.min(r, h, w / 2);
    return "M" + x + " " + (y + h) + "V" + (y + r) + "Q" + x + " " + y + " " + (x + r) + " " + y + "H" + (x + w - r) +
      "Q" + (x + w) + " " + y + " " + (x + w) + " " + (y + r) + "V" + (y + h) + "Z";
  }

  function niceMax(v) {
    if (!v) return 1000;
    const p = Math.pow(10, Math.floor(Math.log10(v)));
    const n = v / p;
    return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10) * p;
  }

  function shortMoney(v) {
    if (v >= 1000) return "Le " + (Math.round(v / 100) / 10).toLocaleString("en-US") + "k";
    return "Le " + Math.round(v);
  }

  /** Revenue per day for the last 7 days, or per month for the last 6 months. */
  function revenueSeries(parts, mode) {
    const now = new Date();
    const points = [];
    if (mode === "days") {
      for (let i = 6; i >= 0; i--) {
        const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i);
        points.push({ key: d.toDateString(), label: d.toLocaleDateString("en-GB", { weekday: "short" }), full: d.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "short" }), value: 0 });
      }
      parts.forEach(function (x) {
        const key = new Date(x.order.createdAt).toDateString();
        const point = points.find(function (p) { return p.key === key; });
        if (point) point.value += partTotal(x.part);
      });
    } else {
      for (let i = 5; i >= 0; i--) {
        const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
        points.push({ key: d.getFullYear() + "-" + d.getMonth(), label: d.toLocaleDateString("en-GB", { month: "short" }), full: d.toLocaleDateString("en-GB", { month: "long", year: "numeric" }), value: 0 });
      }
      parts.forEach(function (x) {
        const d = new Date(x.order.createdAt);
        const point = points.find(function (p) { return p.key === d.getFullYear() + "-" + d.getMonth(); });
        if (point) point.value += partTotal(x.part);
      });
    }
    return points;
  }

  /* ---------- Dialog with a form ---------- */
  /**
   * @param {string} title
   * @param {string} body - form fields
   * @param {function} onSubmit - (form) => true to close, false to keep open
   * @param {string} submitLabel
   */
  function openForm(title, body, onSubmit, submitLabel, danger, closeLabel) {
    const dialog = document.createElement("dialog");
    dialog.className = "dash-dialog";
    dialog.setAttribute("aria-labelledby", "dash-dialog-title");
    dialog.innerHTML = '<form class="form" novalidate>' +
      '<header class="dash-dialog-head"><h2 id="dash-dialog-title">' + title + '</h2><button class="icon-btn" type="button" data-close aria-label="Close">' + ic("x") + "</button></header>" +
      '<div class="dash-dialog-body">' + body + "</div>" +
      '<footer class="dash-dialog-foot"><button class="btn btn--outline" type="button" data-close>' + (closeLabel || "Cancel") + "</button>" +
      '<button class="btn ' + (danger ? "btn--danger" : "btn--primary") + '" type="submit">' + (submitLabel || "Save") + "</button></footer></form>";
    document.body.appendChild(dialog);
    const form = dialog.querySelector("form");
    dialog.querySelectorAll("[data-close]").forEach(function (b) { b.addEventListener("click", function () { dialog.close(); }); });
    dialog.addEventListener("close", function () { dialog.remove(); });
    form.addEventListener("submit", function (event) {
      event.preventDefault();
      if (onSubmit(form) !== false) dialog.close();
    });
    dialog.showModal();
    const first = form.querySelector(".dash-dialog-body input:not([type=hidden]):not([type=radio]):not([type=file]), .dash-dialog-body select, .dash-dialog-body textarea");
    if (first) first.focus();
    return dialog;
  }

  function confirmAction(title, text, label, onYes) {
    openForm(title, "<p>" + text + "</p>", function () { onYes(); return true; }, label, true);
  }

  /** One labelled form field. */
  function field(id, label, control, hint, wide) {
    return '<div class="form-group' + (wide ? " form-group--wide" : "") + '"><label for="' + id + '">' + label + "</label>" + control +
      (hint ? '<p class="hint">' + hint + "</p>" : "") + '<p class="error-message" id="' + id + '-error" aria-live="polite"></p></div>';
  }

  function input(id, name, value, attrs) {
    return '<input class="input" id="' + id + '" name="' + name + '" value="' + escapeHtml(value === undefined || value === null ? "" : value) + '" ' + (attrs || 'type="text"') + ">";
  }

  function select(id, name, options, current) {
    return '<select class="select" id="' + id + '" name="' + name + '">' + options.map(function (o) {
      return '<option value="' + escapeHtml(o[0]) + '"' + (String(o[0]) === String(current) ? " selected" : "") + ">" + escapeHtml(o[1]) + "</option>";
    }).join("") + "</select>";
  }

  /** Show errors on a form: { fieldId: message }. Returns true when there are none. */
  function showErrors(form, errors) {
    form.querySelectorAll(".error-message").forEach(function (e) { e.textContent = ""; });
    form.querySelectorAll(".has-error").forEach(function (g) { g.classList.remove("has-error"); });
    const ids = Object.keys(errors).filter(function (k) { return errors[k]; });
    ids.forEach(function (id) {
      const el = form.querySelector("#" + id + "-error");
      if (el) {
        el.textContent = errors[id];
        el.closest(".form-group").classList.add("has-error");
      }
    });
    if (ids.length) {
      const first = form.querySelector("#" + ids[0]);
      if (first) first.focus();
    }
    return !ids.length;
  }

  /* ---------- Photos: choose one of ours or upload your own ---------- */
  const PRODUCT_PHOTOS = PRODUCTS.filter(function (p) { return !p.isListing; }).map(function (p) { return p.photo; }).concat([
    "photo-1621459555843-9a77f1d03fae", "photo-1464226184884-fa280b87c399", "photo-1610832958506-aa56368176cf",
    "photo-1551754655-cd27e38d2076", "photo-1582722872445-44dc5f7e3c8f", "photo-1557800636-894a64c1696f",
    "photo-1540420773420-3366772f4999", "photo-1597362925123-77861d3fbac7", "photo-1518977676601-b53f82aba655",
    "photo-1783553642630-792e38bf992a", "photo-1558642452-9d2a7deb7f62", "photo-1600271886742-f049cd451bba"
  ]);

  function photoPicker(name, current, choices, label) {
    const isUpload = current && current.indexOf("data:") === 0;
    return '<fieldset class="photo-picker"><legend>' + label + "</legend>" +
      '<div class="photo-picker-top"><img class="photo-preview" src="' + photoUrl(current || choices[0], 600) + '" alt="Selected photo">' +
      '<div><label class="btn btn--outline btn--sm photo-upload">' + ic("upload") + "Upload a photo" +
      '<input type="file" accept="image/*" data-photo-upload="' + name + '"></label>' +
      '<p class="hint">JPG or PNG. We resize it for you.</p><p class="error-message" data-photo-error></p></div></div>' +
      '<p class="hint">Or choose one of ours:</p><div class="photo-grid">' + choices.map(function (id, i) {
        const checked = current ? current === id : i === 0;
        return '<label class="photo-choice"><input type="radio" name="' + name + '-choice" value="' + id + '"' + (checked ? " checked" : "") + ">" +
          '<img src="' + photoUrl(id, 300) + '" alt="" loading="lazy"></label>';
      }).join("") + "</div>" +
      '<input type="hidden" name="' + name + '" value="' + escapeHtml(isUpload ? current : current || choices[0]) + '"></fieldset>';
  }

  /** Read an image file and shrink it so it fits in browser storage. */
  function readPhoto(file, max) {
    return new Promise(function (resolve, reject) {
      if (!file || !/^image\//.test(file.type)) return reject(new Error("Please choose an image file."));
      const reader = new FileReader();
      reader.onload = function () {
        const img = new Image();
        img.onload = function () {
          const scale = Math.min(1, max / Math.max(img.width, img.height));
          const canvas = document.createElement("canvas");
          canvas.width = Math.round(img.width * scale);
          canvas.height = Math.round(img.height * scale);
          canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);
          resolve(canvas.toDataURL("image/jpeg", 0.8));
        };
        img.onerror = function () { reject(new Error("That image couldn't be opened.")); };
        img.src = reader.result;
      };
      reader.onerror = function () { reject(new Error("That file couldn't be read.")); };
      reader.readAsDataURL(file);
    });
  }

  // Photo picker events (inside dialogs and section forms)
  document.addEventListener("change", function (event) {
    const t = event.target;
    const picker = t.closest(".photo-picker");
    if (!picker) return;
    const hidden = picker.querySelector("input[type=hidden]");
    const preview = picker.querySelector(".photo-preview");
    if (t.type === "radio") {
      hidden.value = t.value;
      preview.src = photoUrl(t.value, 600);
    }
    if (t.matches("[data-photo-upload]")) {
      const error = picker.querySelector("[data-photo-error]");
      error.textContent = "";
      readPhoto(t.files[0], 900).then(function (data) {
        hidden.value = data;
        preview.src = data;
        picker.querySelectorAll("input[type=radio]").forEach(function (r) { r.checked = false; });
      }).catch(function (e) { error.textContent = e.message; });
    }
  });

  /** Save with a friendly message if the browser storage is full. */
  function saved(ok, message) {
    if (ok) showToast(message);
    else showToast("Couldn't save: your browser storage is full. Try a smaller photo.");
    return ok;
  }

  /* ======================================================================
     3. SHARED SECTIONS
     ====================================================================== */

  /* ---------- Orders (buyer and retailer view) ---------- */
  function buyerOrders() {
    const orders = ordersForBuyer(user.id);
    const groups = {
      all: orders,
      active: orders.filter(function (o) { return ["requested", "confirmed", "ready"].indexOf(orderStatus(o)) !== -1; }),
      completed: orders.filter(function (o) { return orderStatus(o) === "completed"; }),
      cancelled: orders.filter(function (o) { return ["cancelled", "declined"].indexOf(orderStatus(o)) !== -1; })
    };
    const list = groups[ui.orderFilter] || orders;
    return sectionHead(role === "retailer" ? "Stock orders" : "My orders",
        "Every order you place in the marketplace. We call to confirm, then you collect from " + hubName(user.hub) + ".",
        '<a class="btn btn--primary btn--sm" href="' + (role === "retailer" ? "#stock" : "shop.html") + '">' + ic("plus") + "New order</a>") +
      (orders.length ? chips("orderFilter", ui.orderFilter, [["all", "All", orders.length], ["active", "Active", groups.active.length], ["completed", "Collected", groups.completed.length], ["cancelled", "Cancelled", groups.cancelled.length]]) : "") +
      (list.length
        ? '<div class="order-list">' + list.map(buyerOrderCard).join("") + "</div>"
        : orders.length
          ? empty("box", "Nothing here", "No orders match this filter.", "")
          : empty("box", "No orders yet", "When you place an order from your basket it appears here, with live updates from each farm.",
              '<a class="btn btn--primary" href="' + (role === "retailer" ? "#stock" : "shop.html") + '">' + (role === "retailer" ? "Buy stock" : "Shop the market") + "</a>"));
  }

  function tracker(status) {
    if (status === "cancelled" || status === "declined") {
      return '<p class="order-stopped">' + ic("x") + (status === "cancelled" ? "You cancelled this order." : "The farm couldn't fill this order. You have not been charged.") + "</p>";
    }
    const step = ORDER_STEPS.indexOf(status);
    return '<ol class="tracker" aria-label="Order progress: ' + ORDER_STATUS[status] + '">' + ORDER_STEPS.map(function (s, i) {
      const state = i < step || status === "completed" ? "is-done" : i === step ? "is-current" : "";
      return '<li class="' + state + '"><span class="tracker-dot">' + (state === "is-done" ? ic("check") : "") + "</span>" + ORDER_STATUS[s] + "</li>";
    }).join("") + "</ol>";
  }

  function itemRows(items) {
    return '<ul class="order-items">' + items.map(function (i) {
      return '<li><img src="' + photoUrl(i.photo, 120) + '" alt="" width="44" height="44"><span><strong>' + escapeHtml(i.name) + "</strong>" +
        i.qty + " " + escapeHtml(i.unit) + " × " + money(i.price) + "</span><b>" + money(i.price * i.qty) + "</b></li>";
    }).join("") + "</ul>";
  }

  function buyerOrderCard(order) {
    const status = orderStatus(order);
    const canCancel = order.parts.some(function (p) { return p.status === "requested"; });
    return '<article class="order-card">' +
      '<header class="order-card-head"><div><h3>Order ' + order.id + "</h3><p>" + fmtDate(order.createdAt, true) + " · Pickup at " + hubName(order.hub) + "</p></div>" + pill(status) + "</header>" +
      tracker(status) +
      order.parts.map(function (part) {
        return '<div class="order-part"><div class="order-part-head"><a href="profile.html?id=' + encodeURIComponent(part.farmId) + '">' + ic("leaf") + escapeHtml(part.farm) + "</a>" + pill(part.status) + "</div>" +
          itemRows(part.items) +
          (part.status === "requested" && !part.sellerId ? '<p class="order-note">' + ic("phone") + "The FarmGate team will call you to confirm.</p>" : "") + "</div>";
      }).join("") +
      '<footer class="order-card-foot"><p>Subtotal ' + money(order.subtotal) + " · Delivery " + (order.delivery ? money(order.delivery) : "Free") +
        " · <strong>Total " + money(order.total) + "</strong></p>" +
        '<div class="order-actions">' +
          (canCancel ? '<button class="btn btn--outline btn--sm" type="button" data-action="cancel-order" data-order="' + order.id + '">Cancel order</button>' : "") +
          '<button class="btn btn--primary btn--sm" type="button" data-action="reorder" data-order="' + order.id + '">' + ic("cart") + "Order again</button>" +
        "</div></footer></article>";
  }

  /* ---------- Favourites: saved products + followed farms and stalls ---------- */
  function favourites() {
    const saved = wishlist.filter(function (id) { return getProduct(id); });
    const following = readStore("fg-following", []).filter(function (id) { return getProfile(id); });
    return sectionHead("Favourites", "Products you've saved with the heart, and the farms and stalls you follow.", '<a class="btn btn--outline btn--sm" href="shop.html">' + ic("basket") + "Browse the market</a>") +
      card("Saved products <span class=\"chip-count\">" + saved.length + "</span>",
        saved.length ? '<div class="product-grid dash-product-grid" data-product-cards="' + saved.join(",") + '"></div>'
          : empty("heart", "No saved products yet", "Tap the heart on any product in the marketplace to save it here.", '<a class="btn btn--primary btn--sm" href="shop.html">Find something fresh</a>')) +
      card("Farms &amp; stalls you follow <span class=\"chip-count\">" + following.length + "</span>",
        following.length ? '<div class="profile-grid profile-grid--3" data-profile-cards="' + following.join(",") + '"></div>'
          : empty("users", "You're not following anyone yet", "Open a farmer or street retailer profile and tap the heart to follow them.", '<a class="btn btn--primary btn--sm" href="community.html">Meet the farmers</a>'));
  }

  /* ---------- Settings ---------- */
  function settings() {
    const hubOptions = Object.keys(HUBS).map(function (k) { return [k, HUBS[k].name + " (" + HUBS[k].region + ")"]; });
    const methods = signInMethods(user);
    const signInLabel = methods.supabase
      ? (methods.google && methods.password ? "Google or email" : methods.google ? "Google" : "Email and password") + " · Supabase"
      : "Email and password · this browser";
    // Supabase checks the sign-in email, so it isn't changed here
    const emailAttrs = 'type="email" autocomplete="email"' + (methods.supabase ? " readonly" : "");
    const passwordCard = methods.password
      ? card("Change password",
          '<form class="form" data-form="password" novalidate>' +
            field("pw-current", "Current password", input("pw-current", "current", "", 'type="password" autocomplete="current-password"')) +
            field("pw-new", "New password", input("pw-new", "next", "", 'type="password" autocomplete="new-password"'), "At least 8 characters, with a letter and a number.") +
            field("pw-confirm", "Confirm new password", input("pw-confirm", "confirm", "", 'type="password" autocomplete="new-password"')) +
            '<button class="btn btn--primary" type="submit">Update password</button></form>')
      : card("Password",
          '<div class="signin-note"><span class="signin-note-icon" aria-hidden="true">' + GOOGLE_G + "</span>" +
            "<p>You sign in with <strong>Google</strong>, so there's no FarmGate password to change. Manage your password and 2-step verification in your " +
            '<a href="https://myaccount.google.com/security" target="_blank" rel="noopener">Google Account</a>.</p></div>');
    return sectionHead("Account settings", "Your details, password and account.") +
      '<div class="dash-grid dash-grid--settings">' +
      card("Your details",
        '<form class="form" data-form="account" novalidate>' +
          '<div class="avatar-row">' + avatarHTML(user, 72) + "<div>" +
            '<label class="btn btn--outline btn--sm photo-upload">' + ic("camera") + "Change photo" + '<input type="file" accept="image/*" data-avatar-upload></label>' +
            (user.avatar ? '<button class="text-btn" type="button" data-action="remove-avatar">Remove photo</button>' : "") +
            '<p class="error-message" data-avatar-error></p></div></div>' +
          '<div class="form-row">' + field("set-name", "Full name", input("set-name", "name", user.name, 'type="text" autocomplete="name" maxlength="60"')) +
            field("set-email", "Email address", input("set-email", "email", user.email, emailAttrs), methods.supabase ? "Your sign-in email. It can't be changed here." : "") + "</div>" +
          '<div class="form-row">' + field("set-phone", "Phone number", input("set-phone", "phone", user.phone, 'type="tel" autocomplete="tel"'), "e.g. 088 170 277") +
            field("set-hub", role === "farmer" ? "Drop-off hub" : "Nearest pickup hub", select("set-hub", "hub", hubOptions, user.hub)) + "</div>" +
          '<button class="btn btn--primary" type="submit">Save changes</button></form>') +
      passwordCard +
      card("Your account",
        '<dl class="detail-list"><div><dt>Account type</dt><dd>' + info.label + "</dd></div><div><dt>Member since</dt><dd>" + fmtDate(user.createdAt) + "</dd></div>" +
        "<div><dt>Signs in with</dt><dd>" + signInLabel + "</dd></div>" +
        "<div><dt>Profile saved on</dt><dd>This browser</dd></div></dl>" +
        '<div class="btn-group" style="margin-top:var(--space-md)"><button class="btn btn--outline btn--sm" type="button" data-action="logout">' + ic("logout") + "Log out</button>" +
        '<button class="btn btn--danger btn--sm" type="button" data-action="delete-account">' + ic("trash") + "Delete account</button></div>", "dash-card--danger") +
      "</div>";
  }

  /* ======================================================================
     4. FARMER — FARM HQ
     ====================================================================== */

  function myListings() {
    return loadListings().filter(function (l) { return l.ownerId === user.id; });
  }

  /** This farmer's part of every order: [{ order, part }] */
  function sellerParts() {
    const out = [];
    ordersForSeller(user.id).forEach(function (order) {
      order.parts.forEach(function (part) {
        if (part.sellerId === user.id) out.push({ order: order, part: part });
      });
    });
    return out;
  }

  function myProfile() {
    return userProfiles().find(function (p) { return p.userId === user.id; });
  }

  function farmerOverview() {
    const listings = myListings();
    const parts = sellerParts();
    const open = parts.filter(function (x) { return ["requested", "confirmed", "ready"].indexOf(x.part.status) !== -1; });
    const sold = parts.filter(function (x) { return ["confirmed", "ready", "completed"].indexOf(x.part.status) !== -1; });
    const month = new Date().getMonth();
    const monthRevenue = parts.filter(function (x) { return x.part.status === "completed" && new Date(x.order.createdAt).getMonth() === month; })
      .reduce(function (s, x) { return s + partTotal(x.part); }, 0);
    const profile = myProfile();
    const summary = profile ? ratingSummary(profile) : { total: 0, average: 0 };
    const lowStock = listings.filter(function (l) { return l.active && typeof l.stock === "number" && l.stock <= 10; });
    const series = revenueSeries(sold, "days");
    const waiting = parts.filter(function (x) { return x.part.status === "requested"; });
    const sub = subscriptionOf(user);
    const verification = verificationOf(user);
    const room = listingRoom(user);
    const strength = profileCompleteness();

    return expiredBanner(sub) + '<div class="dash-hero dash-hero--farmer">' +
        '<div><p class="dash-hero-kicker">' + ic("leaf") + escapeHtml(user.business.area) + "</p><h2>" + escapeHtml(user.business.name) + "</h2>" +
        "<p>" + (waiting.length ? waiting.length + (waiting.length === 1 ? " new order is" : " new orders are") + " waiting for you to confirm." : "Everything is up to date. Keep your harvests fresh to win more orders.") + "</p>" +
        '<div class="dash-hero-status">' + planBadge(sub) +
          (sub.plan !== "starter" && sub.status !== "expired" ? '<span class="hero-countdown">' + ic("clock") + "<span>" + (sub.onTrial ? "Trial ends in " : "Renews in ") + countdownHTML(sub.endsAt) + "</span></span>" : "") +
          verifyBadge(verification) + "</div></div>" +
        '<div class="btn-group"><button class="btn btn--accent" type="button" data-action="add-product">' + ic("plus") + "Add a harvest</button>" +
        '<a class="btn btn--light" href="profile.html?id=' + encodeURIComponent(user.business.slug) + '">' + ic("eye") + "View public profile</a></div></div>" +
      checklist([
        { done: true, icon: "check", title: "Create your account", text: "Welcome to FarmGate!" },
        { done: Boolean(user.business.about), icon: "store", title: "Tell buyers about your farm", text: "Add a short story, your farming practices and a cover photo.", href: "#profile", cta: "Edit profile" },
        { done: listings.length > 0, icon: "leaf", title: "List your first harvest", text: "Add a photo, your price and bulk price. It goes live in the marketplace straight away.", href: "#products", cta: "Add a harvest" },
        { done: verification.status === "verified", icon: "shield", title: "Get your farm verified", text: "Upload your ID and proof of farm and pay " + money(VERIFICATION_FEE) + " once for the green badge.", href: "#verify", cta: "Get verified" },
        { done: !sub.onTrial, icon: "wallet", title: "Choose your plan", text: sub.onTrial ? "Your free trial ends in " + Math.ceil(sub.msLeft / 86400000) + " days. Pay monthly or yearly, or move to the free Starter plan." : "", href: "#plan", cta: "See plans" },
        { done: parts.length > 0, icon: "box", title: "Receive your first order", text: "Buyers and street retailers order from the marketplace. You'll get a notification here." }
      ]) +
      '<div class="stat-grid">' +
        stat("wallet", "Earned this month", money(monthRevenue), "From collected orders", "green") +
        stat("box", "Open orders", open.length, waiting.length ? waiting.length + " waiting to confirm" : "None waiting", waiting.length ? "amber" : "") +
        stat("leaf", "Live harvests", room.used + (room.limit === Infinity ? "" : " / " + room.limit), room.limit === Infinity ? "Unlimited on " + PLANS[room.plan].name : PLANS[room.plan].name + " limit", !room.ok ? "amber" : "") +
        stat("star", "Rating", summary.total ? summary.average.toFixed(1) + " / 5" : "New", summary.total ? summary.total + " ratings" : "No ratings yet") +
      "</div>" +
      '<div class="dash-grid">' + planCard(sub) + strengthCard(strength) + "</div>" +
      '<div class="dash-grid">' +
        card("Sales in the last 7 days", sold.length ? barChart(series, "Sales in the last 7 days") :
          empty("chart", "No sales yet", "Your daily sales appear here once buyers order your products.", ""), "", '<a class="text-link" href="#earnings">Earnings ' + ic("arrow") + "</a>") +
        card("Needs your attention", waiting.length
          ? '<ul class="attention-list">' + waiting.slice(0, 4).map(function (x) {
              return "<li><div><strong>" + x.order.id + " · " + escapeHtml(x.order.buyerName) + "</strong><span>" +
                x.part.items.map(function (i) { return i.qty + " " + escapeHtml(i.unit) + " " + escapeHtml(i.name); }).join(", ") + " · " + money(partTotal(x.part)) + "</span></div>" +
                '<button class="btn btn--primary btn--sm" type="button" data-action="part-status" data-order="' + x.order.id + '" data-farm="' + x.part.farmId + '" data-status="confirmed">Confirm</button></li>';
            }).join("") + "</ul>"
          : lowStock.length
            ? '<ul class="attention-list">' + lowStock.slice(0, 4).map(function (l) {
                return "<li><div><strong>" + escapeHtml(l.name) + "</strong><span>Only " + l.stock + " " + escapeHtml(l.unit) + " left</span></div>" +
                  '<button class="btn btn--outline btn--sm" type="button" data-action="edit-product" data-id="' + l.id + '">Update stock</button></li>';
              }).join("") + "</ul>"
            : empty("check", "All clear", "No orders to confirm and no products running low.", "")) +
      "</div>";
  }

  function farmerProducts_() {
    const all = myListings();
    const q = ui.productQuery.toLowerCase();
    const filters = {
      all: all,
      live: all.filter(function (l) { return l.active && !(l.stock <= 0); }),
      hidden: all.filter(function (l) { return !l.active; }),
      soldout: all.filter(function (l) { return typeof l.stock === "number" && l.stock <= 0; })
    };
    const list = (filters[ui.productFilter] || all).filter(function (l) { return !q || l.name.toLowerCase().indexOf(q) !== -1; });

    return sectionHead("My harvests", "Every harvest you list shows in the FarmGate marketplace and on your public farm profile.",
        '<button class="btn btn--outline btn--sm" type="button" data-action="bulk-add">' + ic("layers") + "Add many harvests</button>" +
        '<button class="btn btn--primary btn--sm" type="button" data-action="add-product">' + ic("plus") + "Add a harvest</button>") +
      expiredBanner(subscriptionOf(user)) + usageMeter() +
      (all.length
        ? '<div class="dash-toolbar">' + chips("productFilter", ui.productFilter, [["all", "All", all.length], ["live", "Live", filters.live.length], ["hidden", "Hidden", filters.hidden.length], ["soldout", "Sold out", filters.soldout.length]]) +
            '<div class="search-field dash-search">' + ic("search") + '<label class="visually-hidden" for="product-search">Search my products</label>' +
            '<input class="input" type="search" id="product-search" data-search="productQuery" placeholder="Search my products" value="' + escapeHtml(ui.productQuery) + '"></div></div>' +
          (list.length ? '<div class="listing-grid">' + list.map(listingCard).join("") + "</div>" : empty("search", "No products match", "Try another filter or search word.", ""))
        : empty("leaf", "List your first harvest", "Add a photo, your price per unit and a bulk price for street retailers. Buyers can order it straight away. Got several crops? Add them all at once.",
            '<div class="btn-group"><button class="btn btn--primary" type="button" data-action="add-product">' + ic("plus") + "Add a harvest</button>" +
            '<button class="btn btn--outline" type="button" data-action="bulk-add">' + ic("layers") + "Add many harvests</button></div>"));
  }

  function listingCard(l) {
    const soldOut = typeof l.stock === "number" && l.stock <= 0;
    const state = soldOut ? ["soldout", "Sold out"] : l.active ? ["live", "Live"] : l.pausedByPlan ? ["paused", "Paused: plan limit"] : ["hidden", "Hidden"];
    return '<article class="listing-card">' +
      '<div class="listing-media"><img src="' + photoUrl(l.photo, 600) + '" alt="" loading="lazy"><span class="listing-state listing-state--' + state[0] + '">' + state[1] + "</span></div>" +
      '<div class="listing-body"><p class="listing-cat">' + escapeHtml(CATEGORY_NAMES[l.category] || "") + (l.organic ? " · Organic" : "") + "</p>" +
        "<h3>" + escapeHtml(l.name) + "</h3>" +
        '<p class="listing-price"><strong>' + money(l.price) + "</strong> / " + escapeHtml(l.unit) + (l.oldPrice ? " <del>" + money(l.oldPrice) + "</del>" : "") + "</p>" +
        '<p class="listing-meta">Bulk ' + money(l.bulkPrice) + " from " + l.bulkQty + " " + escapeHtml(l.unit) + "</p>" +
        '<p class="listing-stock' + (l.stock <= 10 ? " is-low" : "") + '">' + ic("box") + (typeof l.stock === "number" ? l.stock + " " + escapeHtml(l.unit) + " in stock" : "Stock not set") + "</p>" +
      "</div>" +
      '<div class="listing-actions">' +
        '<button class="btn btn--outline btn--sm" type="button" data-action="edit-product" data-id="' + l.id + '">' + ic("edit") + "Edit</button>" +
        '<button class="icon-btn" type="button" data-action="toggle-product" data-id="' + l.id + '" aria-label="' + (l.active ? "Hide " : "Show ") + escapeHtml(l.name) + (l.active ? " from" : " in") + ' the marketplace" title="' + (l.active ? "Hide from marketplace" : "Show in marketplace") + '">' + ic(l.active ? "eyeOff" : "eye") + "</button>" +
        '<button class="icon-btn icon-btn--danger" type="button" data-action="delete-product" data-id="' + l.id + '" aria-label="Delete ' + escapeHtml(l.name) + '" title="Delete">' + ic("trash") + "</button>" +
      "</div></article>";
  }

  function productDialog(id) {
    const existing = id ? myListings().find(function (l) { return l.id === id; }) : null;
    const l = existing || { name: "", category: "vegetables", unit: "kg", price: "", oldPrice: "", bulkQty: 10, bulkPrice: "", stock: "", organic: false, desc: "", active: true, photo: null };
    const body =
      photoPicker("photo", l.photo, PRODUCT_PHOTOS, "Product photo") +
      '<div class="form-row">' + field("pf-name", "Product name", input("pf-name", "name", l.name, 'type="text" maxlength="60" placeholder="e.g. Fresh Okra"')) +
        field("pf-category", "Category", select("pf-category", "category", Object.keys(CATEGORY_NAMES).map(function (k) { return [k, CATEGORY_NAMES[k]]; }), l.category)) + "</div>" +
      '<div class="form-row form-row--3">' + field("pf-price", "Price (Le)", input("pf-price", "price", l.price, 'type="number" min="1" step="1" inputmode="numeric"')) +
        field("pf-unit", "Per", select("pf-unit", "unit", PRODUCT_UNITS.map(function (u) { return [u, u]; }), l.unit)) +
        field("pf-old", "Was (optional)", input("pf-old", "oldPrice", l.oldPrice || "", 'type="number" min="1" step="1" inputmode="numeric"'), "Shows a sale badge") + "</div>" +
      '<div class="form-row form-row--3">' + field("pf-bulkqty", "Bulk from", input("pf-bulkqty", "bulkQty", l.bulkQty, 'type="number" min="2" step="1" inputmode="numeric"'), "Quantity for the wholesale price") +
        field("pf-bulkprice", "Bulk price (Le)", input("pf-bulkprice", "bulkPrice", l.bulkPrice, 'type="number" min="1" step="1" inputmode="numeric"'), "Per unit, for street retailers") +
        field("pf-stock", "In stock", input("pf-stock", "stock", l.stock, 'type="number" min="0" step="1" inputmode="numeric"'), "How many units you have") + "</div>" +
      field("pf-desc", "Description", '<textarea class="textarea" id="pf-desc" name="desc" maxlength="200" rows="3" placeholder="What makes it special? When was it picked?">' + escapeHtml(l.desc) + "</textarea>", "10 to 200 characters.", true) +
      '<div class="check-row"><label class="checkbox"><input type="checkbox" name="organic"' + (l.organic ? " checked" : "") + "> <span>Certified organic</span></label>" +
      '<label class="checkbox"><input type="checkbox" name="active"' + (l.active ? " checked" : "") + "> <span>Show in the marketplace</span></label></div>";

    openForm(existing ? "Edit " + escapeHtml(existing.name) : "Add a harvest", body, function (form) {
      const v = function (n) { return form.elements[n].value.trim(); };
      const price = Number(v("price"));
      const oldPrice = v("oldPrice") ? Number(v("oldPrice")) : null;
      const bulkQty = Number(v("bulkQty"));
      const bulkPrice = Number(v("bulkPrice"));
      const stock = v("stock") === "" ? null : Number(v("stock"));
      const ok = showErrors(form, {
        "pf-name": v("name").length < 3 ? "Please enter a product name (at least 3 characters)." : "",
        "pf-price": !(price >= 1) ? "Enter your price in Leones." : "",
        "pf-old": oldPrice !== null && !(oldPrice > price) ? "The old price must be higher than your price." : "",
        "pf-bulkqty": !(bulkQty >= 2 && Number.isInteger(bulkQty)) ? "Enter a whole number of 2 or more." : "",
        "pf-bulkprice": !(bulkPrice >= 1) ? "Enter the bulk price per unit." : bulkPrice >= price ? "The bulk price should be lower than your normal price." : "",
        "pf-stock": stock !== null && !(stock >= 0 && Number.isInteger(stock)) ? "Enter a whole number (0 means sold out)." : "",
        "pf-desc": v("desc").length < 10 ? "Write at least 10 characters about this product." : ""
      });
      if (!ok) return false;
      // Putting a harvest live needs room in the plan
      let goLive = form.elements.active.checked;
      if (goLive && !(existing && existing.active) && !listingRoom(user).ok) {
        goLive = false;
        showToast("Saved as hidden: your plan's limit of live harvests is reached");
      }
      const listings = loadListings();
      const record = Object.assign(existing || { id: "l-" + randomId(""), ownerId: user.id, createdAt: new Date().toISOString() }, {
        name: v("name"), category: v("category"), unit: v("unit"), price: price, oldPrice: oldPrice, bulkQty: bulkQty, bulkPrice: bulkPrice,
        stock: stock, desc: v("desc"), organic: form.elements.organic.checked, active: goLive, pausedByPlan: false,
        photo: form.elements.photo.value, farm: user.business.name, farmId: user.business.slug, updatedAt: new Date().toISOString()
      });
      const i = listings.findIndex(function (x) { return x.id === record.id; });
      if (i === -1) listings.unshift(record);
      else listings[i] = record;
      if (!saved(writeStore(LISTINGS_KEY, listings), existing ? "Harvest updated" : record.name + " is now " + (record.active ? "live in the marketplace" : "saved (hidden)"))) return false;
      refreshCatalogue();
      render();
      return true;
    }, existing ? "Save changes" : "Add harvest");
  }

  /** Keep this page's catalogue in step after a farmer edits their listings. */
  function refreshCatalogue() {
    for (let i = PRODUCTS.length - 1; i >= 0; i--) if (PRODUCTS[i].isListing) PRODUCTS.splice(i, 1);
    loadListings().forEach(function (l) {
      if (l.active && !(typeof l.stock === "number" && l.stock <= 0)) PRODUCTS.push(Object.assign({ rating: 0, reviews: 0, featured: false, isListing: true }, l));
    });
  }

  /* ======================================================================
     4b. FARMER — PLAN, LIMITS, MANY HARVESTS AND VERIFICATION (plans.js)
     ====================================================================== */

  /** After a plan ends: pause the newest live harvests above Starter's limit. */
  function enforcePlanLimit() {
    if (role !== "farmer" || typeof subscriptionOf !== "function") return;
    const sub = subscriptionOf(user);
    if (sub.limit === Infinity) return;
    const listings = loadListings();
    const live = listings.filter(function (l) { return l.ownerId === user.id && l.active; })
      .sort(function (a, b) { return new Date(a.createdAt) - new Date(b.createdAt); });
    const over = live.slice(sub.limit);
    if (!over.length) return;
    over.forEach(function (l) { l.active = false; l.pausedByPlan = true; });
    writeStore(LISTINGS_KEY, listings);
    refreshCatalogue();
    notify(user.id, over.length + (over.length === 1 ? " harvest was" : " harvests were") + " paused: " + PLANS[sub.current].name + " allows " + sub.limit +
      " live harvests. Renew your plan to show them again.", "dashboard.html#plan");
  }

  /** After paying: put harvests paused by the plan limit back on sale. Returns how many. */
  function resumePaused() {
    const listings = loadListings();
    let count = 0;
    listings.forEach(function (l) {
      if (l.ownerId === user.id && l.pausedByPlan) { l.active = true; l.pausedByPlan = false; count++; }
    });
    if (count) { writeStore(LISTINGS_KEY, listings); refreshCatalogue(); }
    return count;
  }

  /** Is there room for `extra` more live harvests? If not, explain and offer plans. */
  function needRoom(extra) {
    const room = listingRoom(user);
    if (room.used + (extra || 1) <= room.limit) return true;
    openForm("You've reached your plan's limit",
      "<p>" + PLANS[room.plan].name + " lets you have <strong>" + room.limit + " live harvests</strong>, and you have " + room.used +
      ". Hide a harvest you're not selling now, or move to <strong>Grower</strong> for unlimited harvests.</p>",
      function () { location.hash = "#plan"; return true; }, "See plans");
    return false;
  }

  function planBadge(sub) {
    const tone = sub.status === "expired" ? "danger" : sub.onTrial ? "amber" : "green";
    return '<span class="plan-badge plan-badge--' + tone + '">' + ic("wallet") + escapeHtml(planLabel(sub)) + "</span>";
  }

  function verifyBadge(v) {
    if (v.status === "verified") return '<span class="verify-badge">' + ic("shield") + "Verified farm</span>";
    return '<a class="verify-badge verify-badge--' + v.status + '" href="#verify">' + ic(v.status === "requested" ? "clock" : "shield") +
      (v.status === "requested" ? "Verification requested" : "Not verified · Get verified") + "</a>";
  }

  function expiredBanner(sub) {
    if (sub.status !== "expired") return "";
    return '<div class="plan-alert" role="status">' + ic("clock") + "<div><strong>Your " + PLANS[sub.plan].name + " plan ended on " + fmtDate(sub.endsAt) + ".</strong> " +
      "Starter's limit of " + PLANS.starter.listings + " live harvests applies until you renew.</div>" +
      '<a class="btn btn--primary btn--sm" href="#plan">Renew</a></div>';
  }

  /** Live harvests against the plan's limit. */
  function usageMeter() {
    const room = listingRoom(user);
    const sub = subscriptionOf(user);
    const unlimited = room.limit === Infinity;
    return '<div class="usage' + (!unlimited && !room.ok ? " is-full" : "") + '">' +
      '<div class="usage-top"><span>' + ic("leaf") + "<strong>" + room.used + "</strong>" + (unlimited ? " live harvests · unlimited on " : " of " + room.limit + " live harvests on ") +
      PLANS[room.plan].name + (sub.onTrial ? " (free trial)" : "") + "</span>" +
      '<a class="text-link" href="#plan">' + (sub.current === "starter" ? "Upgrade for unlimited" : "Manage plan") + " " + ic("arrow") + "</a></div>" +
      (unlimited ? "" : '<div class="usage-bar" role="progressbar" aria-valuemin="0" aria-valuemax="' + room.limit + '" aria-valuenow="' + room.used + '" aria-label="Live harvests">' +
        '<span style="width:' + Math.min(100, Math.round(room.used / room.limit * 100)) + '%"></span></div>') + "</div>";
  }

  /** How complete the farm's public profile is: { pct, missing } */
  function profileCompleteness() {
    const b = user.business || {};
    const items = [
      ["Profile photo", Boolean(user.avatar)], ["Farm story", Boolean(b.about)], ["Cover photo", Boolean(b.cover)],
      ["How you farm", Boolean(b.practices && b.practices.length)], ["Farm size", Boolean(b.size)],
      ["A harvest listed", myListings().length > 0], ["Verified farm", verificationOf(user).status === "verified"]
    ];
    const done = items.filter(function (i) { return i[1]; }).length;
    return { pct: Math.round(done / items.length * 100), missing: items.filter(function (i) { return !i[1]; }).map(function (i) { return i[0]; }) };
  }

  function planCard(sub) {
    const live = sub.plan !== "starter" && sub.status !== "expired";
    return card("Your plan",
      '<div class="plan-mini">' + planBadge(sub) +
        (live ? '<p class="plan-mini-label">' + (sub.onTrial ? "Free trial ends in" : "Renews in") + "</p>" + countdownHTML(sub.endsAt, true) +
          '<p class="plan-mini-date">' + ic("calendar") + fmtDate(sub.endsAt) + "</p>"
          : '<p class="plan-mini-label">' + (sub.status === "expired" ? "Ended on " + fmtDate(sub.endsAt) + ". Starter limits apply." : "Free plan: up to " + PLANS.starter.listings + " live harvests.") + "</p>") +
        usageMeter() +
        '<a class="btn btn--primary btn--sm" href="#plan">' + (sub.onTrial ? "Choose a plan" : sub.status === "expired" ? "Renew now" : "Manage plan") + "</a>" +
      "</div>", "plan-card");
  }

  function strengthCard(strength) {
    return card("Profile strength",
      '<div class="strength-meter"><div class="strength-ring" style="--pct:' + strength.pct + '"><span>' + strength.pct + "%</span></div>" +
        "<div><p>" + (strength.missing.length ? "Complete your profile so buyers trust you. Still to do:" : "Your profile is complete. Great work!") + "</p>" +
        (strength.missing.length ? '<ul class="strength-missing">' + strength.missing.map(function (m) { return "<li>" + m + "</li>"; }).join("") + "</ul>" : "") +
        '<div class="btn-group"><a class="btn btn--outline btn--sm" href="#profile">' + ic("edit") + "Edit farm profile</a>" +
        '<a class="btn btn--outline btn--sm" href="#settings">' + ic("cog") + "Settings</a></div></div></div>", "strength-card");
  }

  /* ---------- Add many harvests at once ---------- */
  function bulkRow(n) {
    const photo = PRODUCT_PHOTOS[n % PRODUCT_PHOTOS.length];
    const cats = Object.keys(CATEGORY_NAMES).map(function (k) { return '<option value="' + k + '">' + escapeHtml(CATEGORY_NAMES[k]) + "</option>"; }).join("");
    const units = PRODUCT_UNITS.map(function (u) { return '<option value="' + u + '">' + u + "</option>"; }).join("");
    return '<tr data-row="' + n + '">' +
      '<td><label class="bulk-photo" title="Upload a photo"><input type="file" accept="image/*" data-bulk-photo aria-label="Upload a photo for harvest ' + (n + 1) + '">' +
        '<img src="' + photoUrl(photo, 160) + '" alt=""><span class="bulk-photo-icon">' + ic("camera") + "</span></label>" +
        '<input type="hidden" name="photo-' + n + '" value="' + photo + '"></td>' +
      '<td><label class="visually-hidden" for="bk-name-' + n + '">Harvest ' + (n + 1) + " name</label>" +
        '<input class="input" id="bk-name-' + n + '" name="name-' + n + '" maxlength="60" placeholder="e.g. Fresh okra"></td>' +
      '<td><label class="visually-hidden" for="bk-cat-' + n + '">Category</label><select class="select" id="bk-cat-' + n + '" name="category-' + n + '">' + cats + "</select></td>" +
      '<td><label class="visually-hidden" for="bk-price-' + n + '">Price in Leones</label><input class="input" id="bk-price-' + n + '" name="price-' + n + '" type="number" min="1" step="1" inputmode="numeric" placeholder="Le"></td>' +
      '<td><label class="visually-hidden" for="bk-unit-' + n + '">Per</label><select class="select" id="bk-unit-' + n + '" name="unit-' + n + '">' + units + "</select></td>" +
      '<td><label class="visually-hidden" for="bk-stock-' + n + '">In stock</label><input class="input" id="bk-stock-' + n + '" name="stock-' + n + '" type="number" min="0" step="1" inputmode="numeric" placeholder="Qty"></td>' +
      '<td><button class="icon-btn" type="button" data-bulk-remove aria-label="Remove harvest ' + (n + 1) + '">' + ic("x") + "</button></td></tr>";
  }

  function bulkHarvestDialog() {
    const room = listingRoom(user);
    const free = room.limit === Infinity ? 20 : room.limit - room.used;
    if (free <= 0) return needRoom();
    let next = 0;
    const rows = [];
    for (let i = 0; i < Math.min(3, free); i++) rows.push(bulkRow(next++));
    const body = '<p class="hint">Fill in one row per crop. Empty rows are skipped. The bulk price for street retailers is set 15% below your price (from 10 units); you can change it later.' +
      (room.limit === Infinity ? "" : " Your plan has room for <strong>" + free + "</strong> more live harvests.") + "</p>" +
      '<div class="bulk-wrap"><table class="bulk-table"><thead><tr><th scope="col">Photo</th><th scope="col">Harvest</th><th scope="col">Category</th><th scope="col">Price (Le)</th><th scope="col">Per</th><th scope="col">In stock</th><th scope="col"><span class="visually-hidden">Remove</span></th></tr></thead>' +
      "<tbody>" + rows.join("") + "</tbody></table></div>" +
      '<button class="btn btn--outline btn--sm" type="button" data-bulk-more>' + ic("plus") + "Add another harvest</button>" +
      '<div class="form-group"><input type="hidden" id="bk-all"><p class="error-message" id="bk-all-error" aria-live="polite"></p></div>';
    const dialog = openForm("Add many harvests", body, function (form) {
      const filled = Array.from(form.querySelectorAll("tbody tr")).map(function (tr) {
        const n = tr.dataset.row;
        const val = function (name) { return form.elements[name + "-" + n].value.trim(); };
        return { tr: tr, name: val("name"), category: val("category"), price: Number(val("price")), priceText: val("price"), unit: val("unit"), stock: val("stock"), photo: val("photo") };
      }).filter(function (r) { return r.name || r.priceText || r.stock; });
      form.querySelectorAll("tbody tr").forEach(function (tr) { tr.classList.remove("has-error"); });
      let problem = "";
      filled.forEach(function (r) {
        const bad = r.name.length < 3 ? "a name (3+ letters)" : !(r.price >= 1) ? "a price" : r.stock !== "" && !(Number(r.stock) >= 0 && Number.isInteger(Number(r.stock))) ? "a whole number in stock" : "";
        if (bad) { r.tr.classList.add("has-error"); if (!problem) problem = "Row " + (Number(r.tr.dataset.row) + 1) + " needs " + bad + "."; }
      });
      if (!filled.length) problem = "Fill in at least one harvest.";
      if (!problem && filled.length > listingRoom(user).limit - listingRoom(user).used) problem = "Your plan has room for " + (listingRoom(user).limit - listingRoom(user).used) + " more live harvests. Remove some rows or upgrade.";
      if (!showErrors(form, { "bk-all": problem })) return false;
      const now = new Date().toISOString();
      const listings = loadListings();
      filled.forEach(function (r) {
        listings.unshift({
          id: "l-" + randomId(""), ownerId: user.id, createdAt: now, updatedAt: now,
          name: r.name, category: r.category, unit: r.unit, price: r.price, oldPrice: null,
          bulkQty: 10, bulkPrice: Math.max(1, Math.round(r.price * 0.85)), stock: r.stock === "" ? null : Number(r.stock),
          desc: "Fresh " + r.name.toLowerCase() + " from " + user.business.name + ".", organic: false, active: true, pausedByPlan: false,
          photo: r.photo, farm: user.business.name, farmId: user.business.slug
        });
      });
      if (!saved(writeStore(LISTINGS_KEY, listings), filled.length + (filled.length === 1 ? " harvest is" : " harvests are") + " now live in the marketplace")) return false;
      refreshCatalogue();
      render();
      return true;
    }, "Add harvests");
    dialog.classList.add("dash-dialog--wide");

    dialog.addEventListener("click", function (event) {
      if (event.target.closest("[data-bulk-more]")) {
        const tbody = dialog.querySelector("tbody");
        if (tbody.children.length >= free) return showToast(room.limit === Infinity ? "Add up to 20 at a time" : "That's all your plan has room for");
        tbody.insertAdjacentHTML("beforeend", bulkRow(next++));
        tbody.lastElementChild.querySelector("input.input").focus();
      }
      const remove = event.target.closest("[data-bulk-remove]");
      if (remove && dialog.querySelectorAll("tbody tr").length > 1) remove.closest("tr").remove();
    });
    dialog.addEventListener("change", function (event) {
      if (!event.target.matches("[data-bulk-photo]")) return;
      const tr = event.target.closest("tr");
      readPhoto(event.target.files[0], 900).then(function (data) {
        tr.querySelector('input[type="hidden"]').value = data;
        tr.querySelector(".bulk-photo img").src = data;
      }).catch(function (e) { showToast(e.message); });
    });
  }

  /* ---------- Subscription ---------- */
  function farmerPlan() {
    const sub = subscriptionOf(user);
    const cycle = ui.planCycle;
    const live = sub.plan !== "starter" && sub.status !== "expired";
    const statusText = sub.status === "expired"
      ? "Ended on " + fmtDate(sub.endsAt) + ". You're on Starter's limits until you renew."
      : sub.onTrial ? "Your free trial gives you everything in Grower. Choose monthly or yearly before it ends, or move to the free Starter plan."
        : sub.plan === "starter" ? "Free forever, with up to " + PLANS.starter.listings + " live harvests and a " + PLANS.starter.fee + "% fee per sale."
          : "Paid " + CYCLES[sub.cycle].label.toLowerCase() + ". Pay again any time: the new period starts when this one ends.";

    const tiles = Object.keys(PLANS).map(function (key) {
      const plan = PLANS[key];
      const price = plan[cycle];
      const isCurrent = sub.plan === key && sub.status !== "expired";
      let action;
      if (key === "starter") {
        action = sub.plan === "starter" ? '<button class="btn btn--outline btn--block" type="button" disabled>Your current plan</button>'
          : '<button class="btn btn--outline btn--block" type="button" data-action="starter-plan">Switch to Starter</button>';
      } else {
        const verb = isCurrent && !sub.onTrial ? "Renew" : isCurrent && sub.onTrial ? "Keep " + plan.name : "Choose " + plan.name;
        action = '<button class="btn ' + (plan.popular ? "btn--primary" : "btn--outline") + ' btn--block" type="button" data-action="pay-plan" data-plan="' + key + '" data-cycle="' + cycle + '">' +
          verb + " · " + money(price) + "</button>";
      }
      return '<article class="plan-tile' + (plan.popular ? " plan-tile--popular" : "") + (isCurrent ? " is-current" : "") + '">' +
        (plan.popular ? '<span class="plan-tile-flag">Most popular</span>' : "") + (isCurrent ? '<span class="plan-tile-current">' + ic("check") + (sub.onTrial ? "On free trial" : "Current") + "</span>" : "") +
        "<h3>" + plan.name + "</h3>" +
        '<p class="plan-tile-price"><strong>' + (price ? money(price) : "Free") + "</strong>" + (price ? "<small>/ " + CYCLES[cycle].per + "</small>" : "") + "</p>" +
        (cycle === "yearly" && price ? '<p class="plan-tile-save">Save ' + money(plan.monthly * 12 - price) + " a year</p>" : '<p class="plan-tile-save">&nbsp;</p>') +
        '<p class="plan-tile-fee">+ ' + plan.fee + "% per sale</p>" +
        '<ul class="plan-tile-perks">' + plan.perks.map(function (perk) { return "<li>" + ic("check") + perk + "</li>"; }).join("") + "</ul>" +
        action + "</article>";
    }).join("");

    const payments = allPayments();
    return sectionHead("Subscription", "Choose how you sell on FarmGate. Pay monthly or yearly by Orange Money or Afrimoney.") +
      expiredBanner(sub) +
      '<section class="dash-card plan-status plan-status--' + sub.status + '">' +
        '<div class="plan-status-main"><p class="plan-status-kicker">Your plan</p><h3>' + PLANS[sub.plan].name + " " + planBadge(sub) + "</h3>" +
          "<p>" + statusText + "</p>" + usageMeter() + "</div>" +
        '<div class="plan-status-clock">' + (live
          ? "<p>" + (sub.onTrial ? "Free trial ends in" : "Renews in") + "</p>" + countdownHTML(sub.endsAt, true) + '<p class="plan-status-date">' + ic("calendar") + fmtDate(sub.endsAt, true) + "</p>"
          : sub.status === "expired" ? '<p>Ended on</p><strong class="plan-status-big">' + fmtDate(sub.endsAt) + "</strong>"
            : '<p>Price</p><strong class="plan-status-big">Free</strong><p class="plan-status-date">No end date</p>') + "</div>" +
      "</section>" +
      '<div class="plan-toolbar">' + chips("planCycle", cycle, [["monthly", "Monthly"], ["yearly", "Yearly · 2 months free"]]) + "</div>" +
      '<div class="plan-tiles">' + tiles + "</div>" +
      card("Payments and receipts", payments.length
        ? '<div class="table-wrap"><table class="pay-table"><thead><tr><th scope="col">Receipt</th><th scope="col">Date</th><th scope="col">For</th><th scope="col">Paid with</th><th scope="col">Amount</th><th scope="col"><span class="visually-hidden">Open</span></th></tr></thead><tbody>' +
          payments.map(function (p) {
            return "<tr><td><strong>" + p.id + "</strong></td><td>" + fmtDate(p.paidAt) + "</td><td>" + paymentFor(p) + "</td><td>" + escapeHtml(p.method) + " · " + escapeHtml(p.txn) + "</td>" +
              "<td>" + money(p.amount) + '</td><td><button class="btn btn--outline btn--sm" type="button" data-action="show-receipt" data-id="' + p.id + '">' + ic("receipt") + "Receipt</button></td></tr>";
          }).join("") + "</tbody></table></div>"
        : empty("receipt", "No payments yet", "Your receipts appear here after you pay for a plan or for verification.", ""));
  }

  /** Every payment: plans and verification, newest first. */
  function allPayments() {
    const list = subscriptionOf(user).payments.slice();
    const v = verificationOf(user);
    if (v.payment) list.push(v.payment);
    return list.sort(function (a, b) { return new Date(b.paidAt) - new Date(a.paidAt); });
  }

  function paymentFor(p) {
    return p.kind === "verification" ? "Farm verification" : PLANS[p.plan].name + " · " + CYCLES[p.cycle].label.toLowerCase();
  }

  /** Live ✓/✗ checks while the farmer fills in a payment (and documents). */
  function wireChecks(dialog, read) {
    wireFileInputs(dialog);
    const box = dialog.querySelector("[data-eligibility]");
    const update = function (event) {
      if (event && event.target.id && event.target.getAttribute("aria-invalid") === "true") {
        const err = dialog.querySelector("#" + event.target.id + "-error");
        if (err) err.textContent = "";
        event.target.removeAttribute("aria-invalid");
        const group = event.target.closest(".form-group");
        if (group) group.classList.remove("has-error");
      }
      box.innerHTML = eligibilityHTML(read(), "Eligibility check");
    };
    dialog.addEventListener("input", update);
    dialog.addEventListener("change", update);
    update();
  }

  /** Show ✓/✗ results as field errors. Returns true when every check passed. */
  function applyChecks(form, prefix, checks) {
    const errors = {};
    checks.forEach(function (c) { if (!c.skipped) errors[prefix + "-" + c.field] = c.ok ? "" : c.text + "."; });
    form.querySelector("[data-eligibility]").innerHTML = eligibilityHTML(checks, "Eligibility check");
    Object.keys(errors).forEach(function (id) {
      const el = form.querySelector("#" + id);
      if (el) { if (errors[id]) el.setAttribute("aria-invalid", "true"); else el.removeAttribute("aria-invalid"); }
    });
    return showErrors(form, errors);
  }

  function payPlanDialog(planKey, cycle) {
    const plan = PLANS[planKey];
    const amount = plan[cycle];
    const sub = subscriptionOf(user);
    const carryOn = sub.plan === planKey && sub.msLeft > 0;
    const body = '<div class="pay-summary"><div><p class="pay-summary-label">You pay</p><p class="pay-summary-amount">' + money(amount) + "<small>/ " + CYCLES[cycle].per + "</small></p></div>" +
      "<div><p><strong>" + plan.name + "</strong> · " + CYCLES[cycle].label.toLowerCase() + "</p><p>" +
      (carryOn ? "Starts when your current period ends (" + fmtDate(sub.endsAt) + "), so you don't lose any days." : "Starts today.") + "</p></div></div>" +
      paymentFieldsHTML("pp", amount, user.business.name) + '<div data-eligibility aria-live="polite"></div>';
    const dialog = openForm("Pay for " + plan.name, body, function (form) {
      const payment = readPayment(form, "pp", amount);
      if (!applyChecks(form, "pp", paymentChecks(payment))) return false;
      const result = paySubscription(user, Object.assign(payment, { plan: planKey, cycle: cycle }));
      if (!result) { showToast("Couldn't save: your browser storage is full."); return false; }
      user = result.user;
      const resumed = resumePaused();
      showToast(plan.name + " is active. Receipt " + result.payment.id + (resumed ? ". " + resumed + " paused harvests are live again" : ""));
      render();
      setTimeout(function () { receiptDialog(result.payment, true); }, 60);
      return true;
    }, "Confirm payment");
    wireChecks(dialog, function () { return paymentChecks(readPayment(dialog, "pp", amount)); });
  }

  /** A printable receipt. */
  function receiptDialog(p, fresh) {
    const rows = [["Receipt no.", p.id], ["Date", fmtDate(p.paidAt, true)], ["Billed to", escapeHtml(user.name) + " · " + escapeHtml(user.business.name)],
      ["For", paymentFor(p)], p.periodEnd ? ["Period", fmtDate(p.periodStart) + " – " + fmtDate(p.periodEnd)] : null,
      ["Paid with", escapeHtml(p.method)], ["Transaction ID", escapeHtml(p.txn)], ["Receipt uploaded", p.receipt ? escapeHtml(p.receipt.name) : "—"]].filter(Boolean);
    const body = (fresh ? '<p class="receipt-thanks">' + ic("check") + "Payment accepted. Thank you!</p>" : "") +
      '<div class="receipt" id="receipt-print">' +
        '<div class="receipt-head">' + POP_ICONS.logo + '<div><strong>FarmGate Market</strong><span>12 Wallace Johnson Street, Freetown · ' + SITE.phone + "</span></div>" +
          '<span class="receipt-paid">Paid</span></div>' +
        '<dl class="receipt-lines">' + rows.map(function (r) { return "<div><dt>" + r[0] + "</dt><dd>" + r[1] + "</dd></div>"; }).join("") + "</dl>" +
        '<p class="receipt-total"><span>Total</span><strong>' + money(p.amount) + "</strong></p>" +
        '<p class="receipt-note">Checked automatically on ' + fmtDate(p.paidAt) + ". The FarmGate team has a copy. Keep this receipt for your records.</p>" +
      "</div>";
    openForm("Receipt " + p.id, body, function () {
      document.body.classList.add("printing-receipt");
      window.print();
      document.body.classList.remove("printing-receipt");
      return false;
    }, ic("receipt") + "Print or save as PDF", false, "Close");
  }

  /* ---------- Verification ---------- */
  function farmerVerify() {
    const v = verificationOf(user);
    const docs = (v.documents || []).map(function (d) {
      return "<li>" + ic("check") + "<span><strong>" + escapeHtml(d.kind) + "</strong>" + escapeHtml(d.name) + " · " + fileSize(d.size) + "</span></li>";
    }).join("");
    const benefits = '<ul class="verify-benefits">' +
      ["A green <strong>Verified farm</strong> badge on your profile and products", "Buyers and street retailers trust you and order more", "Shown first in the marketplace and the farm directory"]
        .map(function (b) { return "<li>" + ic("check") + "<span>" + b + "</span></li>"; }).join("") + "</ul>";
    let main;
    if (v.status === "verified") {
      main = '<section class="dash-card verify-hero verify-hero--done"><span class="verify-hero-icon">' + ic("shield") + "</span>" +
        "<div><h3>Your farm is verified</h3><p>Since " + fmtDate(v.verifiedAt) + ". Your green badge is live on your public profile.</p>" +
        '<div class="btn-group"><a class="btn btn--outline btn--sm" href="profile.html?id=' + encodeURIComponent(user.business.slug) + '">' + ic("eye") + "See my badge</a>" +
        (v.payment ? '<button class="btn btn--outline btn--sm" type="button" data-action="show-receipt" data-id="' + v.payment.id + '">' + ic("receipt") + "Receipt</button>" : "") + "</div></div></section>";
    } else if (v.status === "requested") {
      main = '<section class="dash-card verify-hero verify-hero--waiting"><span class="verify-hero-icon">' + ic("clock") + "</span>" +
        "<div><h3>Verification requested</h3><p>We have your documents (" + fmtDate(v.submittedAt) + "). The FarmGate team will message you the payment details, or you can pay " +
        money(VERIFICATION_FEE) + " now and be verified straight away.</p>" +
        '<button class="btn btn--primary btn--sm" type="button" data-action="verify-now">' + ic("wallet") + "Pay " + money(VERIFICATION_FEE) + " now</button></div></section>";
    } else {
      main = '<section class="dash-card verify-hero"><span class="verify-hero-icon">' + ic("shield") + "</span>" +
        "<div><h3>Get your farm verified</h3><p>Upload your ID and proof of your farm, and pay " + money(VERIFICATION_FEE) + " once by mobile money. We check everything straight away.</p>" +
        benefits + '<button class="btn btn--primary" type="button" data-action="verify-now">' + ic("shield") + "Get verified</button></div></section>";
    }
    return sectionHead("Verification", "Verified farms show buyers they're real, local and trusted.") + main +
      '<div class="dash-grid">' +
        card("How it works", '<ol class="verify-steps"><li><strong>Upload your documents</strong>National ID or passport, and proof of your farm.</li>' +
          "<li><strong>Pay " + money(VERIFICATION_FEE) + " once</strong>By Orange Money or Afrimoney, then upload the receipt.</li>" +
          "<li><strong>We check it</strong>File types, sizes, the amount and the transaction ID. Eligible farms are verified at once.</li></ol>") +
        card("Your documents", docs ? '<ul class="doc-list">' + docs + "</ul>" : empty("upload", "No documents yet", "They appear here after you send them. Only the file names are kept on this device.", "")) +
      "</div>";
  }

  function verifyDialog() {
    const v = verificationOf(user);
    const haveDocs = v.status === "requested" && v.documents && v.documents.length;
    const body = (haveDocs ? '<p class="hint">We already have your documents. Add them again only if they have changed.</p>' : "") +
      '<h4 class="verify-heading"><span>1</span>Your documents</h4>' + documentFieldsHTML("vd") +
      '<h4 class="verify-heading"><span>2</span>Pay ' + money(VERIFICATION_FEE) + ", once</h4>" + paymentFieldsHTML("vd", VERIFICATION_FEE, user.business.name) +
      '<div data-eligibility aria-live="polite"></div>';
    const checksNow = function (root) {
      const docs = readDocuments(root, "vd");
      const reuse = haveDocs && !docs.id && !docs.proof;
      return { reuse: reuse, docs: docs, payment: readPayment(root, "vd", VERIFICATION_FEE),
        checks: (reuse ? [] : documentChecks(docs)).concat(paymentChecks(readPayment(root, "vd", VERIFICATION_FEE))) };
    };
    const dialog = openForm("Get your farm verified", body, function (form) {
      const now = checksNow(form);
      if (!applyChecks(form, "vd", now.checks)) return false;
      const verification = now.reuse
        ? { status: "verified", documents: v.documents, payment: paymentRecord("verification", VERIFICATION_FEE, now.payment),
            checks: now.checks.map(function (c) { return c.text; }), submittedAt: v.submittedAt, verifiedAt: new Date().toISOString() }
        : makeVerification(now.docs, now.payment);
      const updated = saveVerification(user, verification);
      if (!updated) { showToast("Couldn't save: your browser storage is full."); return false; }
      user = updated;
      refreshAccountMenu();
      showToast("Your farm is verified. Congratulations!");
      render();
      setTimeout(function () { receiptDialog(verification.payment, true); }, 60);
      return true;
    }, "Verify my farm");
    wireChecks(dialog, function () { return checksNow(dialog).checks; });
  }

  function farmerOrders() {
    const parts = sellerParts();
    const by = function (s) { return parts.filter(function (x) { return x.part.status === s; }); };
    const filter = ui.orderFilter;
    const list = filter === "all" ? parts : by(filter);
    return sectionHead("Orders", "Orders for your products. Confirm them, bring the produce to " + hubName(user.hub) + ", then mark them ready.") +
      (parts.length ? chips("orderFilter", filter, [["requested", "New", by("requested").length], ["confirmed", "Confirmed", by("confirmed").length], ["ready", "Ready at hub", by("ready").length], ["completed", "Collected", by("completed").length], ["declined", "Declined", by("declined").length], ["all", "All", parts.length]]) : "") +
      (list.length
        ? '<div class="order-list">' + list.map(sellerOrderCard).join("") + "</div>"
        : parts.length
          ? empty("check", "Nothing in this list", filter === "requested" ? "No new orders to confirm right now." : "No orders with this status.", "")
          : empty("box", "No orders yet", "When buyers and street retailers order your products, they appear here and you get a notification.",
              '<a class="btn btn--primary" href="#products">Check your products</a>'));
  }

  function sellerOrderCard(x) {
    const o = x.order;
    const p = x.part;
    const next = {
      requested: '<button class="btn btn--outline btn--sm" type="button" data-action="part-status" data-order="' + o.id + '" data-farm="' + p.farmId + '" data-status="declined">Decline</button>' +
        '<button class="btn btn--primary btn--sm" type="button" data-action="part-status" data-order="' + o.id + '" data-farm="' + p.farmId + '" data-status="confirmed">' + ic("check") + "Confirm order</button>",
      confirmed: '<button class="btn btn--primary btn--sm" type="button" data-action="part-status" data-order="' + o.id + '" data-farm="' + p.farmId + '" data-status="ready">' + ic("truck") + "Mark ready at hub</button>",
      ready: '<button class="btn btn--primary btn--sm" type="button" data-action="part-status" data-order="' + o.id + '" data-farm="' + p.farmId + '" data-status="completed">' + ic("check") + "Mark collected</button>"
    }[p.status] || "";
    return '<article class="order-card">' +
      '<header class="order-card-head"><div><h3>Order ' + o.id + "</h3><p>" + fmtDate(o.createdAt, true) + "</p></div>" + pill(p.status) + "</header>" +
      '<div class="order-buyer">' + ic("users") + "<div><strong>" + escapeHtml(o.buyerName) + "</strong> · " + ROLE_INFO[o.buyerRole].label +
        '<span><a href="tel:' + escapeHtml(o.buyerPhone.replace(/[^\d+]/g, "")) + '">' + escapeHtml(o.buyerPhone) + "</a> · Pickup at " + hubName(o.hub) + "</span></div></div>" +
      itemRows(p.items) +
      '<footer class="order-card-foot"><p><strong>Your total ' + money(partTotal(p)) + "</strong></p><div class=\"order-actions\">" + next + "</div></footer></article>";
  }

  function farmerEarnings() {
    const parts = sellerParts();
    const done = parts.filter(function (x) { return x.part.status === "completed"; });
    const pending = parts.filter(function (x) { return ["confirmed", "ready"].indexOf(x.part.status) !== -1; });
    const total = done.reduce(function (s, x) { return s + partTotal(x.part); }, 0);
    const pendingTotal = pending.reduce(function (s, x) { return s + partTotal(x.part); }, 0);
    const FEE = 0.06;
    return sectionHead("Earnings", "Money from collected orders. FarmGate's Starter plan fee is 6% per sale.") +
      '<div class="stat-grid">' +
        stat("wallet", "Total earned", money(total), done.length + " collected orders", "green") +
        stat("clock", "On its way", money(pendingTotal), pending.length + " confirmed or ready", "amber") +
        stat("percent", "FarmGate fee (6%)", money(Math.round(total * FEE)), "Taken from collected orders") +
        stat("trend", "Your payout", money(total - Math.round(total * FEE)), "Paid within 48 hours by mobile money") +
      "</div>" +
      card("Collected sales, last 6 months", done.length ? barChart(revenueSeries(done, "months"), "Collected sales in the last 6 months")
        : empty("chart", "No collected orders yet", "Your monthly earnings chart appears after your first order is collected.", "")) +
      (done.length ? card("Collected orders",
        '<div class="table-wrap"><table class="dash-table"><thead><tr><th scope="col">Order</th><th scope="col">Date</th><th scope="col">Buyer</th><th scope="col">Sale</th><th scope="col">Fee</th><th scope="col">Payout</th></tr></thead><tbody>' +
        done.map(function (x) {
          const t = partTotal(x.part);
          return "<tr><td>" + x.order.id + "</td><td>" + fmtDate(x.order.createdAt) + "</td><td>" + escapeHtml(x.order.buyerName) + "</td><td>" + money(t) + "</td><td>" + money(Math.round(t * FEE)) + "</td><td><strong>" + money(t - Math.round(t * FEE)) + "</strong></td></tr>";
        }).join("") + "</tbody></table></div>") : "");
  }

  function farmProfile() {
    const b = user.business;
    const profile = myProfile();
    return sectionHead("Farm profile", "This is what buyers see on your public profile page and in the farmer directory.",
        '<a class="btn btn--outline btn--sm" href="profile.html?id=' + encodeURIComponent(b.slug) + '">' + ic("external") + "View public profile</a>") +
      '<div class="dash-grid dash-grid--profile">' +
      card("", '<form class="form" data-form="farm" novalidate>' +
        '<div class="form-row">' + field("fp-name", "Farm name", input("fp-name", "name", b.name, 'type="text" maxlength="50"')) +
          field("fp-area", "Farming area", select("fp-area", "area", MAP_ZONES.map(function (z) { return [z.name, z.name]; }), b.area)) + "</div>" +
        field("fp-tagline", "Tagline", input("fp-tagline", "tagline", b.tagline, 'type="text" maxlength="70" placeholder="e.g. Organic vegetables from the valley"'), "One short line under your farm name.", true) +
        '<div class="form-row form-row--3">' + field("fp-address", "Farm address", input("fp-address", "address", b.address, 'type="text" maxlength="80"')) +
          field("fp-size", "Farm size", input("fp-size", "size", b.size, 'type="text" maxlength="40" placeholder="e.g. 5 hectares"')) +
          field("fp-since", "Farming since", input("fp-since", "since", b.since, 'type="number" min="1950" max="' + new Date().getFullYear() + '" step="1"')) + "</div>" +
        field("fp-about", "About your farm", '<textarea class="textarea" id="fp-about" name="about" rows="4" maxlength="600" placeholder="Tell buyers your story: what you grow, how and where.">' + escapeHtml(b.about || "") + "</textarea>", "", true) +
        '<div class="form-row">' + field("fp-practices", "How you farm", '<textarea class="textarea" id="fp-practices" name="practices" rows="3" placeholder="One per line, e.g. No synthetic pesticides">' + escapeHtml((b.practices || []).join("\n")) + "</textarea>", "One per line") +
          field("fp-extras", "Also grows (pre-order)", '<textarea class="textarea" id="fp-extras" name="extras" rows="3" placeholder="One per line, e.g. Okra">' + escapeHtml((b.extras || []).join("\n")) + "</textarea>", "One per line") + "</div>" +
        '<label class="checkbox"><input type="checkbox" name="organic"' + (b.organic ? " checked" : "") + "> <span>We are certified organic</span></label>" +
        photoPicker("cover", b.cover, COVER_CHOICES.farmer, "Cover photo") +
        '<button class="btn btn--primary" type="submit">Save farm profile</button></form>') +
      card("Preview", profile ? '<div class="profile-preview" data-profile-cards="' + profile.id + '"></div>' : "", "preview-card") +
      "</div>";
  }

  /* ======================================================================
     5. RETAILER — STALL MANAGER
     ====================================================================== */

  function myOrders() {
    return ordersForBuyer(user.id);
  }

  function retailerOverview() {
    const b = user.business;
    const orders = myOrders();
    const menu = loadMenu(user.id);
    const month = new Date().getMonth();
    const live = orders.filter(function (o) { return ["cancelled", "declined"].indexOf(orderStatus(o)) === -1; });
    const spend = live.filter(function (o) { return new Date(o.createdAt).getMonth() === month; }).reduce(function (s, o) { return s + o.total; }, 0);
    let savings = 0;
    live.forEach(function (o) {
      o.parts.forEach(function (part) {
        part.items.forEach(function (i) {
          const p = getProduct(i.id);
          if (p && i.price < p.price) savings += (p.price - i.price) * i.qty;
        });
      });
    });
    const margins = menu.filter(function (m) { return m.cost > 0 && m.price > 0; }).map(function (m) { return (m.price - m.cost) / m.price; });
    const avgMargin = margins.length ? Math.round(margins.reduce(function (a, c) { return a + c; }, 0) / margins.length * 100) : null;
    const status = openStatus(b.hours || { days: MON_TO_SAT, open: "07:00", close: "18:00" });
    const hub = HUBS[user.hub] || HUBS.central;
    const ready = orders.filter(function (o) { return o.parts.some(function (p) { return p.status === "ready"; }); });
    const suppliers = [];
    orders.forEach(function (o) { o.parts.forEach(function (p) { if (suppliers.indexOf(p.farmId) === -1 && getProfile(p.farmId)) suppliers.push(p.farmId); }); });
    const suggested = suppliers.length ? suppliers : topRated(FARMERS).slice(0, 3).map(function (f) { return f.id; });

    return '<div class="dash-hero dash-hero--retailer">' +
        '<div><p class="dash-hero-kicker"><span class="status-pill' + (status.open ? " is-open" : "") + '">' + status.text + (status.detail ? " · " + status.detail : "") + "</span></p>" +
        "<h2>" + escapeHtml(b.name) + "</h2><p>" + escapeHtml(b.stallType || "Street stall") + " · " + escapeHtml(b.area) + ". Wholesale prices apply automatically at bulk quantities.</p></div>" +
        '<div class="btn-group"><a class="btn btn--dark" href="#stock">' + ic("cart") + "Buy stock</a>" +
        '<a class="btn btn--light-dark" href="#menu">' + ic("list") + "Update my menu</a></div></div>" +
      checklist([
        { done: true, icon: "check", title: "Create your account", text: "Welcome to FarmGate!" },
        { done: Boolean(b.address && b.landmark), icon: "store", title: "Add your stall details", text: "Opening hours, address and how customers can find you.", href: "#profile", cta: "Stall profile" },
        { done: menu.length > 0, icon: "list", title: "Build your menu", text: "Add what you sell and your prices. It shows on your public stall page.", href: "#menu", cta: "Add items" },
        { done: orders.length > 0, icon: "cart", title: "Place your first stock order", text: "Buy at the bulk quantity to unlock wholesale prices.", href: "#stock", cta: "Buy stock" }
      ]) +
      '<div class="stat-grid">' +
        stat("cart", "Stock bought this month", money(spend), live.length + " orders in total", "amber") +
        stat("tag", "Saved with bulk prices", money(savings), "Compared with retail", "green") +
        stat("list", "Items on your menu", menu.filter(function (m) { return m.active; }).length, menu.length + " in total") +
        stat("percent", "Average margin", avgMargin === null ? "—" : avgMargin + "%", avgMargin === null ? "Add costs to your menu" : "Across your menu") +
      "</div>" +
      '<div class="dash-grid">' +
        card("Profit planner", plannerHTML(), "planner-card") +
        card("Next pickup", '<div class="pickup-card"><p class="pickup-hub">' + ic("pin") + "<span><strong>" + hub.name + "</strong>" + hub.address + "</span></p>" +
          '<p class="pickup-hours">' + ic("clock") + "Open daily " + formatTime(hub.open) + " – " + formatTime(hub.close) + "</p>" +
          (ready.length ? '<p class="pickup-ready">' + ic("check") + ready.length + (ready.length === 1 ? " order is" : " orders are") + " ready to collect</p>"
            : '<p class="pickup-none">Nothing waiting at the hub right now.</p>') +
          '<a class="text-link" href="#orders">See my orders ' + ic("arrow") + "</a></div>") +
      "</div>" +
      card(suppliers.length ? "Your farmers" : "Top-rated farms to buy from", '<div class="profile-grid profile-grid--3" data-profile-cards="' + suggested.slice(0, 3).join(",") + '"></div>');
  }

  function plannerHTML() {
    return '<form class="form planner" data-form="planner" novalidate>' +
      '<div class="form-row">' + field("pl-product", "Product", select("pl-product", "product", PRODUCTS.map(function (p) { return [p.id, p.name + " (" + money(p.price) + " / " + p.unit + ")"]; }), "tomato")) +
        field("pl-qty", "Quantity", input("pl-qty", "qty", 20, 'type="number" min="1" step="1" inputmode="numeric"')) + "</div>" +
      field("pl-sell", "Your selling price per unit (Le)", input("pl-sell", "sell", "", 'type="number" min="0" step="1" inputmode="numeric"')) +
      '<dl class="planner-results"><div><dt>Cost</dt><dd data-pl="cost">—</dd></div><div><dt>Sales if sold out</dt><dd data-pl="revenue">—</dd></div>' +
      '<div class="is-profit"><dt>Profit</dt><dd data-pl="profit">—</dd></div></dl>' +
      '<p class="planner-note" data-pl="note"></p>' +
      '<button class="btn btn--primary btn--sm" type="button" data-action="planner-add">' + ic("cart") + "Add to basket</button></form>";
  }

  function updatePlanner(changedProduct) {
    const form = content.querySelector("[data-form=planner]");
    if (!form) return;
    const p = getProduct(form.elements.product.value);
    const qty = Math.max(0, Math.floor(Number(form.elements.qty.value) || 0));
    if (changedProduct || form.elements.sell.value === "") form.elements.sell.value = Math.round(p.price * 1.35);
    const sell = Number(form.elements.sell.value) || 0;
    const unit = unitPriceFor(p, qty);
    const cost = unit * qty;
    const revenue = sell * qty;
    form.querySelector("[data-pl=cost]").textContent = money(cost);
    form.querySelector("[data-pl=revenue]").textContent = money(revenue);
    form.querySelector("[data-pl=profit]").textContent = (revenue - cost < 0 ? "−" : "") + money(Math.abs(revenue - cost));
    form.querySelector("[data-pl=note]").textContent = qty >= p.bulkQty
      ? "Bulk price applied: " + money(p.bulkPrice) + " per " + p.unit + "."
      : "Buy " + (p.bulkQty - qty) + " more " + p.unit + " for the bulk price of " + money(p.bulkPrice) + ".";
  }

  function retailerStock() {
    const q = ui.stockQuery.toLowerCase();
    const list = PRODUCTS.filter(function (p) {
      return (ui.stockCategory === "all" || p.category === ui.stockCategory) &&
        (!q || (p.name + " " + p.farm).toLowerCase().indexOf(q) !== -1);
    });
    const last = myOrders()[0];
    return sectionHead("Buy stock", "Order at or above the bulk quantity and the wholesale price applies automatically. Collect from " + hubName(user.hub) + ".",
        last ? '<button class="btn btn--outline btn--sm" type="button" data-action="reorder" data-order="' + last.id + '">' + ic("cart") + "Repeat last order</button>" : "") +
      '<div class="dash-toolbar">' + chips("stockCategory", ui.stockCategory, [["all", "All"]].concat(Object.keys(CATEGORY_NAMES).map(function (k) { return [k, CATEGORY_NAMES[k]]; }))) +
        '<div class="search-field dash-search">' + ic("search") + '<label class="visually-hidden" for="stock-search">Search products</label>' +
        '<input class="input" type="search" id="stock-search" data-search="stockQuery" placeholder="Search products or farms" value="' + escapeHtml(ui.stockQuery) + '"></div></div>' +
      (list.length ? '<div class="stock-grid">' + list.map(stockCard).join("") + "</div>" : empty("search", "No products match", "Try another category or search word.", ""));
  }

  function stockCard(p) {
    const saving = (p.price - p.bulkPrice) * p.bulkQty;
    return '<article class="stock-card" data-stock="' + p.id + '">' +
      '<img src="' + photoUrl(p.photo, 400) + '" alt="" loading="lazy">' +
      '<div class="stock-body"><p class="listing-cat">' + escapeHtml(p.farm) + "</p><h3>" + escapeHtml(p.name) + "</h3>" +
        '<p class="stock-prices"><span>Retail <del>' + money(p.price) + "</del></span><strong>" + money(p.bulkPrice) + "</strong> / " + escapeHtml(p.unit) + " from " + p.bulkQty + "</p>" +
        '<div class="stock-buy"><div class="stepper"><button type="button" data-action="step" data-step="-1" aria-label="Less">−</button>' +
          '<input type="number" min="1" step="1" value="' + p.bulkQty + '" data-qty aria-label="Quantity of ' + escapeHtml(p.name) + " in " + escapeHtml(p.unit) + '">' +
          '<button type="button" data-action="step" data-step="1" aria-label="More">+</button></div>' +
          '<button class="btn btn--primary btn--sm" type="button" data-action="stock-add" data-id="' + p.id + '">' + ic("cart") + "Add</button></div>" +
        '<p class="stock-line" data-line>' + money(p.bulkPrice * p.bulkQty) + " · you save " + money(saving) + "</p>" +
      "</div></article>";
  }

  function updateStockLine(cardEl) {
    const p = getProduct(cardEl.dataset.stock);
    const qty = Math.max(1, Math.floor(Number(cardEl.querySelector("[data-qty]").value) || 1));
    const unit = unitPriceFor(p, qty);
    const save = (p.price - unit) * qty;
    cardEl.querySelector("[data-line]").textContent = money(unit * qty) + (save > 0 ? " · you save " + money(save) : " · " + (p.bulkQty - qty) + " more for the bulk price");
  }

  function retailerMenu() {
    const menu = loadMenu(user.id);
    return sectionHead("My stall menu", "What you sell and your street prices. Items marked “On my page” show on your public stall profile.",
        '<button class="btn btn--primary btn--sm" type="button" data-action="add-menu">' + ic("plus") + "Add item</button>") +
      (menu.length
        ? '<div class="table-wrap"><table class="dash-table menu-table"><thead><tr><th scope="col">Item</th><th scope="col">Price</th><th scope="col">Your cost</th><th scope="col">Margin</th><th scope="col">On my page</th><th scope="col"><span class="visually-hidden">Actions</span></th></tr></thead><tbody>' +
          menu.map(function (m) {
            const p = getProduct(m.product);
            const margin = m.cost > 0 && m.price > 0 ? Math.round((m.price - m.cost) / m.price * 100) : null;
            const tone = margin === null ? "" : margin >= 30 ? "good" : margin >= 15 ? "ok" : "low";
            return "<tr><td><div class=\"menu-cell\">" + (p ? '<img src="' + photoUrl(p.photo, 120) + '" alt="" width="44" height="44">' : "") +
              "<span><strong>" + escapeHtml(m.label) + "</strong>" + (p ? escapeHtml(p.farm) : "") + "</span></div></td>" +
              "<td>" + money(m.price) + " / " + escapeHtml(m.unit) + "</td><td>" + (m.cost ? money(m.cost) : "—") + "</td>" +
              "<td>" + (margin === null ? "—" : '<span class="margin margin--' + tone + '">' + margin + "%</span>") + "</td>" +
              '<td><button class="switch" type="button" role="switch" aria-checked="' + Boolean(m.active) + '" data-action="toggle-menu" data-id="' + m.id + '"><span class="visually-hidden">Show ' + escapeHtml(m.label) + " on my page</span></button></td>" +
              '<td class="row-actions"><button class="icon-btn" type="button" data-action="edit-menu" data-id="' + m.id + '" aria-label="Edit ' + escapeHtml(m.label) + '">' + ic("edit") + "</button>" +
              '<button class="icon-btn icon-btn--danger" type="button" data-action="delete-menu" data-id="' + m.id + '" aria-label="Delete ' + escapeHtml(m.label) + '">' + ic("trash") + "</button></td></tr>";
          }).join("") + "</tbody></table></div>"
        : empty("list", "Build your menu", "Add the items you sell, your price and what each costs you. We work out your margin and show the menu on your stall page.",
            '<button class="btn btn--primary" type="button" data-action="add-menu">' + ic("plus") + "Add your first item</button>"));
  }

  function menuDialog(id) {
    const menu = loadMenu(user.id);
    const existing = id ? menu.find(function (m) { return m.id === id; }) : null;
    const first = PRODUCTS[0];
    const m = existing || { product: first.id, label: "", unit: first.unit, price: "", cost: first.bulkPrice, active: true };
    const body =
      field("mf-product", "Made with / sourced from", select("mf-product", "product", PRODUCTS.map(function (p) { return [p.id, p.name + " · " + p.farm]; }), m.product), "Links your item to the farm that grows it.", true) +
      '<div class="form-row">' + field("mf-label", "Name on your menu", input("mf-label", "label", m.label, 'type="text" maxlength="40" placeholder="e.g. Roasted maize cob"')) +
        field("mf-unit", "Sold per", input("mf-unit", "unit", m.unit, 'type="text" maxlength="30" placeholder="e.g. cob, cup, heap"')) + "</div>" +
      '<div class="form-row">' + field("mf-price", "Your price (Le)", input("mf-price", "price", m.price, 'type="number" min="1" step="1" inputmode="numeric"')) +
        field("mf-cost", "What it costs you (Le)", input("mf-cost", "cost", m.cost, 'type="number" min="0" step="1" inputmode="numeric"'), "Per item sold, used for your margin") + "</div>" +
      '<label class="checkbox"><input type="checkbox" name="active"' + (m.active ? " checked" : "") + "> <span>Show on my public stall page</span></label>";
    openForm(existing ? "Edit menu item" : "Add a menu item", body, function (form) {
      const v = function (n) { return form.elements[n].value.trim(); };
      const price = Number(v("price"));
      const cost = v("cost") === "" ? 0 : Number(v("cost"));
      const ok = showErrors(form, {
        "mf-label": v("label").length < 2 ? "Please enter a name for this item." : "",
        "mf-unit": !v("unit") ? "How do you sell it? e.g. cup, heap, piece." : "",
        "mf-price": !(price >= 1) ? "Enter your price in Leones." : "",
        "mf-cost": !(cost >= 0) ? "Enter a cost of 0 or more." : ""
      });
      if (!ok) return false;
      const record = Object.assign(existing || { id: "m-" + randomId("") }, { product: v("product"), label: v("label"), unit: v("unit"), price: price, cost: cost, active: form.elements.active.checked });
      const i = menu.findIndex(function (x) { return x.id === record.id; });
      if (i === -1) menu.push(record);
      else menu[i] = record;
      if (!saved(saveMenu(user.id, menu), existing ? "Menu item updated" : record.label + " added to your menu")) return false;
      render();
      return true;
    }, existing ? "Save changes" : "Add item");
    // Fill sensible defaults when the product changes (new items only)
    if (!existing) {
      const form = document.querySelector(".dash-dialog form");
      form.elements.product.addEventListener("change", function () {
        const p = getProduct(this.value);
        form.elements.cost.value = p.bulkPrice;
        form.elements.unit.value = p.unit;
        if (!form.elements.label.value) form.elements.label.placeholder = p.name;
      });
    }
  }

  function stallProfile() {
    const b = user.business;
    const hours = b.hours || { days: MON_TO_SAT, open: "07:00", close: "18:00" };
    const payments = b.payment || ["Cash", "Mobile money"];
    const profile = myProfile();
    const types = ["Market stall", "Kiosk", "Mobile cart", "Juice cart", "Street grill", "Food stand", "Fruit barrow"];
    return sectionHead("Stall profile", "Your public stall page: where to find you, when you're open and how customers can pay.",
        '<a class="btn btn--outline btn--sm" href="profile.html?id=' + encodeURIComponent(b.slug) + '">' + ic("external") + "View public page</a>") +
      '<div class="dash-grid dash-grid--profile">' +
      card("", '<form class="form" data-form="stall" novalidate>' +
        '<div class="form-row">' + field("sp-name", "Stall name", input("sp-name", "name", b.name, 'type="text" maxlength="50"')) +
          field("sp-type", "Type of stall", select("sp-type", "stallType", types.map(function (t) { return [t, t]; }), b.stallType)) + "</div>" +
        field("sp-tagline", "Tagline", input("sp-tagline", "tagline", b.tagline, 'type="text" maxlength="70" placeholder="e.g. Fresh juice pressed in front of you"'), "", true) +
        '<div class="form-row">' + field("sp-area", "Area", select("sp-area", "area", Object.keys(AREA_POSITIONS).map(function (a) { return [a, a]; }), b.area)) +
          field("sp-address", "Address", input("sp-address", "address", b.address, 'type="text" maxlength="80" placeholder="e.g. Stall 9, Row B, Big Market, Freetown"')) + "</div>" +
        field("sp-landmark", "How customers find you", input("sp-landmark", "landmark", b.landmark, 'type="text" maxlength="100" placeholder="e.g. Blue umbrella opposite the bus stop"'), "", true) +
        '<fieldset class="day-picker"><legend>Open on</legend>' + [1, 2, 3, 4, 5, 6, 0].map(function (d) {
          return '<label><input type="checkbox" name="days" value="' + d + '"' + (hours.days.indexOf(d) !== -1 ? " checked" : "") + "><span>" + DAY_NAMES[d].slice(0, 3) + "</span></label>";
        }).join("") + "</fieldset>" +
        '<div class="form-row">' + field("sp-open", "Opens", input("sp-open", "open", hours.open, 'type="time"')) + field("sp-close", "Closes", input("sp-close", "close", hours.close, 'type="time"')) + "</div>" +
        '<fieldset class="day-picker"><legend>Payment</legend>' + ["Cash", "Mobile money", "Card"].map(function (p) {
          return '<label><input type="checkbox" name="payment" value="' + p + '"' + (payments.indexOf(p) !== -1 ? " checked" : "") + "><span>" + p + "</span></label>";
        }).join("") + "</fieldset>" +
        field("sp-about", "About your stall", '<textarea class="textarea" id="sp-about" name="about" rows="4" maxlength="600" placeholder="Tell customers what you sell and what makes your stall special.">' + escapeHtml(b.about || "") + "</textarea>", "", true) +
        photoPicker("cover", b.cover, COVER_CHOICES.retailer, "Cover photo") +
        '<button class="btn btn--primary" type="submit">Save stall profile</button></form>') +
      card("Preview", profile ? '<div class="profile-preview" data-profile-cards="' + profile.id + '"></div>' : "", "preview-card") +
      "</div>";
  }

  /* ======================================================================
     6. BUYER — MY MARKET
     ====================================================================== */

  function buyerOverview() {
    const orders = myOrders();
    const active = orders.filter(function (o) { return ["requested", "confirmed", "ready"].indexOf(orderStatus(o)) !== -1; });
    const spent = orders.filter(function (o) { return ["cancelled", "declined"].indexOf(orderStatus(o)) === -1; }).reduce(function (s, o) { return s + o.total; }, 0);
    const following = readStore("fg-following", []).filter(function (id) { return getProfile(id); });
    const hub = HUBS[user.hub] || HUBS.central;

    // Picked for you: categories you've bought before first, then the best rated
    const boughtCats = [];
    orders.forEach(function (o) { o.parts.forEach(function (p) { p.items.forEach(function (i) { const prod = getProduct(i.id); if (prod && boughtCats.indexOf(prod.category) === -1) boughtCats.push(prod.category); }); }); });
    const picks = PRODUCTS.slice().sort(function (a, b) {
      return (boughtCats.indexOf(b.category) !== -1) - (boughtCats.indexOf(a.category) !== -1) || b.rating - a.rating;
    }).slice(0, 4).map(function (p) { return p.id; });
    const stalls = RETAILERS.slice().sort(function (a, b) { return mapDistance(a, hub) - mapDistance(b, hub); }).slice(0, 3).map(function (r) { return r.id; });

    return '<div class="dash-hero dash-hero--buyer" style="--hero-image:url(\'' + photoUrl("photo-1488459716781-31db52582fe9", 1600) + '\')">' +
        "<div><h2>What would you like today?</h2><p>Fresh produce from " + FARMERS.length + " local farms, ready at " + hub.name + ".</p>" +
        '<form class="hero-search" action="shop.html" method="get" role="search"><label class="visually-hidden" for="hero-q">Search the market</label>' +
          ic("search") + '<input class="input" type="search" id="hero-q" name="q" placeholder="Search tomatoes, eggs, honey…"><button class="btn btn--accent" type="submit">Search</button></form>' +
        '<p class="hero-chips">' + Object.keys(CATEGORY_NAMES).slice(0, 5).map(function (k) { return '<a href="shop.html?category=' + k + '">' + CATEGORY_NAMES[k] + "</a>"; }).join("") + "</p></div></div>" +
      '<div class="stat-grid">' +
        stat("box", "Orders", orders.length, active.length ? active.length + " on the way" : "None active", "blue") +
        stat("wallet", "Total spent", money(spent), "Across all orders") +
        stat("heart", "Saved products", wishlist.filter(function (id) { return getProduct(id); }).length, '<a href="#favourites">See favourites</a>', "rose") +
        stat("users", "Following", following.length, following.length === 1 ? "farm or stall" : "farms and stalls") +
      "</div>" +
      '<div class="dash-grid">' +
        card("Active orders", active.length
          ? '<div class="mini-orders">' + active.slice(0, 3).map(function (o) {
              const status = orderStatus(o);
              return '<a class="mini-order" href="#orders"><div class="mini-order-head"><strong>' + o.id + "</strong>" + pill(status) + "</div>" +
                tracker(status) + "<span>" + o.parts.map(function (p) { return escapeHtml(p.farm); }).join(", ") + " · " + money(o.total) + "</span></a>";
            }).join("") + "</div>"
          : empty("truck", "No active orders", "Fill your basket in the marketplace and track every order here.", '<a class="btn btn--primary btn--sm" href="shop.html">Start shopping</a>'),
          "", '<a class="text-link" href="#orders">All orders ' + ic("arrow") + "</a>") +
        card("Your pickup hub", '<div class="pickup-card"><p class="pickup-hub">' + ic("pin") + "<span><strong>" + hub.name + "</strong>" + hub.address + "</span></p>" +
          '<p class="pickup-hours">' + ic("clock") + "Open daily " + formatTime(hub.open) + " – " + formatTime(hub.close) + "</p>" +
          '<p class="pickup-none">Free delivery on orders over ' + money(SITE.freeDeliveryFrom) + ".</p>" +
          '<a class="text-link" href="#settings">Change hub ' + ic("arrow") + "</a></div>") +
      "</div>" +
      card("Picked for you", '<div class="product-grid dash-product-grid" data-product-cards="' + picks.join(",") + '"></div>', "", '<a class="text-link" href="shop.html">Marketplace ' + ic("arrow") + "</a>") +
      card("Street stalls near " + hub.name, '<div class="profile-grid profile-grid--3" data-profile-cards="' + stalls.join(",") + '"></div>', "", '<a class="text-link" href="community.html?type=retailer">All stalls ' + ic("arrow") + "</a>");
  }

  /* ======================================================================
     7. EVENTS
     ====================================================================== */

  root.addEventListener("click", function (event) {
    const t = event.target.closest("[data-action]");
    if (!t) return;
    const a = t.dataset.action;

    if (a === "filter") {
      ui[t.dataset.group] = t.dataset.value;
      render();
    } else if (a === "add-product") {
      if (needRoom()) productDialog();
    } else if (a === "bulk-add") {
      bulkHarvestDialog();
    } else if (a === "pay-plan") {
      payPlanDialog(t.dataset.plan, t.dataset.cycle);
    } else if (a === "starter-plan") {
      confirmAction("Switch to the free Starter plan?", "Starter is free with up to " + PLANS.starter.listings + " live harvests and a " + PLANS.starter.fee +
        "% fee per sale. If you have more live harvests, the newest ones are paused. Any time left on a paid plan ends now.", "Switch to Starter", function () {
        const updated = chooseStarter(user);
        if (!updated) return showToast("Couldn't save: your browser storage is full.");
        user = updated;
        enforcePlanLimit();
        showToast("You're on the free Starter plan");
        render();
      });
    } else if (a === "show-receipt") {
      const payment = allPayments().find(function (p) { return p.id === t.dataset.id; });
      if (payment) receiptDialog(payment);
    } else if (a === "verify-now") {
      verifyDialog();
    } else if (a === "edit-product") {
      productDialog(t.dataset.id);
    } else if (a === "toggle-product") {
      const listings = loadListings();
      const l = listings.find(function (x) { return x.id === t.dataset.id; });
      if (!l.active && !needRoom()) return;
      l.active = !l.active;
      l.pausedByPlan = false;
      saved(writeStore(LISTINGS_KEY, listings), l.name + (l.active ? " is live in the marketplace" : " is hidden from the marketplace"));
      refreshCatalogue();
      render();
    } else if (a === "delete-product") {
      const l = myListings().find(function (x) { return x.id === t.dataset.id; });
      confirmAction("Delete " + escapeHtml(l.name) + "?", "It will be removed from the marketplace and your profile. Orders already placed are kept.", "Delete product", function () {
        writeStore(LISTINGS_KEY, loadListings().filter(function (x) { return x.id !== l.id; }));
        refreshCatalogue();
        showToast(l.name + " deleted");
        render();
      });
    } else if (a === "part-status") {
      const labels = { confirmed: "Order confirmed. The buyer has been notified.", ready: "Marked ready at the hub. The buyer has been notified.", completed: "Order collected. Payment is on its way.", declined: "Order declined. The buyer has been notified." };
      const go = function () {
        setPartStatus(t.dataset.order, t.dataset.farm, t.dataset.status);
        showToast(labels[t.dataset.status]);
        render();
      };
      if (t.dataset.status === "declined") confirmAction("Decline this order?", "The buyer will be told you can't fill it. This can't be undone.", "Decline order", go);
      else go();
    } else if (a === "cancel-order") {
      confirmAction("Cancel order " + t.dataset.order + "?", "Items that a farm hasn't confirmed yet will be cancelled.", "Cancel order", function () {
        cancelOrder(t.dataset.order);
        showToast("Order " + t.dataset.order + " cancelled");
        render();
      });
    } else if (a === "reorder") {
      const order = loadOrders().find(function (o) { return o.id === t.dataset.order; });
      let added = 0;
      order.parts.forEach(function (part) {
        part.items.forEach(function (i) {
          if (getProduct(i.id)) { addToCart(i.id, i.qty); added++; }
        });
      });
      if (added) openCart();
      else showToast("These products are no longer available.");
    } else if (a === "step") {
      const box = t.closest(".stepper").querySelector("input");
      box.value = Math.max(1, (Number(box.value) || 1) + Number(t.dataset.step));
      updateStockLine(t.closest(".stock-card"));
    } else if (a === "stock-add") {
      const qty = Math.max(1, Math.floor(Number(t.closest(".stock-card").querySelector("[data-qty]").value) || 1));
      addToCart(t.dataset.id, qty);
    } else if (a === "planner-add") {
      const form = t.closest("form");
      addToCart(form.elements.product.value, Math.max(1, Math.floor(Number(form.elements.qty.value) || 1)));
    } else if (a === "add-menu") {
      menuDialog();
    } else if (a === "edit-menu") {
      menuDialog(t.dataset.id);
    } else if (a === "toggle-menu") {
      const menu = loadMenu(user.id);
      const m = menu.find(function (x) { return x.id === t.dataset.id; });
      m.active = !m.active;
      saved(saveMenu(user.id, menu), m.label + (m.active ? " shows on your stall page" : " is hidden from your stall page"));
      render();
    } else if (a === "delete-menu") {
      const menu = loadMenu(user.id);
      const m = menu.find(function (x) { return x.id === t.dataset.id; });
      confirmAction("Remove " + escapeHtml(m.label) + "?", "It will disappear from your menu and stall page.", "Remove item", function () {
        saveMenu(user.id, menu.filter(function (x) { return x.id !== m.id; }));
        showToast(m.label + " removed");
        render();
      });
    } else if (a === "notes-read") {
      markNotesRead(user.id);
      renderNotes();
      refreshAccountMenu();
    } else if (a === "logout") {
      logOut();
    } else if (a === "remove-avatar") {
      updateUser(user.id, { avatar: null });
      refreshAccountMenu();
      showToast("Photo removed");
      render();
    } else if (a === "delete-account") {
      const methods = signInMethods(user);
      const withGoogle = methods.supabase && !methods.password;
      const removes = "<p>This removes your account" + (role !== "buyer" ? ", your public profile, products and menu" : "") +
        (methods.supabase ? " and your sign-in" : " from this browser") + ". Orders you placed stay with the farms.</p>";
      if (methods.supabase) FarmGateAuth.preload();
      openForm("Delete your account?", removes + (withGoogle
          ? '<p class="signin-note"><span class="signin-note-icon" aria-hidden="true">' + GOOGLE_G + "</span><span>You sign in with Google. To confirm, type your email address.</span></p>" +
            field("del-email", "Type " + escapeHtml(user.email) + " to confirm", input("del-email", "email", "", 'type="email" autocomplete="off" spellcheck="false"'))
          : field("del-password", "Type your password to confirm", input("del-password", "password", "", 'type="password" autocomplete="current-password"'))),
      function (form) {
        if (!methods.supabase) {
          if (!checkPassword(user, form.elements.password.value)) {
            showErrors(form, { "del-password": "That password isn't right." });
            return false;
          }
          deleteAccount(user.id);
          goWithSplash("Your account has been deleted", "index.html");
          return true;
        }
        // Supabase: confirm it's really them, delete the sign-in, then the profile
        const errorId = withGoogle ? "del-email" : "del-password";
        const password = withGoogle ? undefined : form.elements.password.value;
        if (withGoogle && form.elements.email.value.trim().toLowerCase() !== user.email) {
          showErrors(form, { "del-email": "Type " + user.email + " exactly to confirm." });
          return false;
        }
        if (!withGoogle && !password) {
          showErrors(form, { "del-password": "Please type your password." });
          return false;
        }
        setSubmitting(form, true);
        FarmGateAuth.deleteAccount({ uid: user.authId, email: user.email, password: password }).then(function () {
          form.closest("dialog").close();
          deleteAccount(user.id);
          goWithSplash("Your account has been deleted", "index.html");
        }).catch(function (error) {
          setSubmitting(form, false);
          const errors = {};
          errors[errorId] = FarmGateAuth.isBadLogin(error) ? "That password isn't right." : FarmGateAuth.messageFor(error);
          showErrors(form, errors);
        });
        return false;
      }, "Delete my account", true);
    }
  });

  // Live inputs: searches, stock steppers, profit planner
  let searchTimer;
  root.addEventListener("input", function (event) {
    const t = event.target;
    if (t.dataset.search) {
      clearTimeout(searchTimer);
      searchTimer = setTimeout(function () {
        ui[t.dataset.search] = t.value;
        render();
        const again = document.getElementById(t.id);
        again.focus();
        again.setSelectionRange(again.value.length, again.value.length);
      }, 250);
    }
    if (t.matches("[data-qty]")) updateStockLine(t.closest(".stock-card"));
    if (t.closest("[data-form=planner]")) updatePlanner(t.name === "product");
  });
  root.addEventListener("change", function (event) {
    if (event.target.closest("[data-form=planner]") && event.target.name === "product") updatePlanner(true);
    if (event.target.matches("[data-avatar-upload]")) {
      const err = root.querySelector("[data-avatar-error]");
      readPhoto(event.target.files[0], 320).then(function (data) {
        if (!updateUser(user.id, { avatar: data })) throw new Error("Your browser storage is full. Try a smaller photo.");
        refreshAccountMenu();
        showToast("Profile photo updated");
        render();
      }).catch(function (e) { err.textContent = e.message; });
    }
  });

  // Forms in sections
  root.addEventListener("submit", function (event) {
    const form = event.target.closest("[data-form]");
    if (!form) return;
    event.preventDefault();
    const v = function (n) { return form.elements[n] ? form.elements[n].value.trim() : ""; };
    const type = form.dataset.form;

    if (type === "account") {
      const email = (usesSupabase(user) ? user.email : v("email")).toLowerCase(); // Supabase keeps the sign-in email
      const other = findUserByEmail(email);
      const digits = v("phone").replace(/\D/g, "");
      const ok = showErrors(form, {
        "set-name": v("name").length < 3 ? "Please enter your full name." : "",
        "set-email": !EMAIL_PATTERN.test(email) ? "Enter a valid email address." : other && other.id !== user.id ? "Another account already uses this email." : "",
        "set-phone": !(/^0\d{8}$/.test(digits) || /^232\d{8}$/.test(digits) || (v("phone").charAt(0) === "+" && digits.length >= 10 && digits.length <= 15)) ? "Enter a Sierra Leone number like 088 170 277." : ""
      });
      if (!ok) return;
      if (saved(Boolean(updateUser(user.id, { name: v("name"), email: email, phone: v("phone"), hub: v("hub") })), "Your details are saved")) {
        refreshAccountMenu();
        render();
      }
    } else if (type === "password") {
      const next = form.elements.next.value;
      const current = form.elements.current.value;
      const onSupabase = usesSupabase(user);
      const ok = showErrors(form, {
        "pw-current": onSupabase ? (current ? "" : "Please enter your current password.") : !checkPassword(user, current) ? "Your current password isn't right." : "",
        "pw-new": !(next.length >= 8 && /[a-z]/i.test(next) && /\d/.test(next)) ? "Use at least 8 characters, with a letter and a number." :
          next === current ? "Choose a password that's different from your current one." : "",
        "pw-confirm": form.elements.confirm.value !== next ? "The new passwords don't match." : ""
      });
      if (!ok) return;
      if (!onSupabase) {
        if (saved(Boolean(changePassword(user.id, next)), "Password updated")) form.reset();
        return;
      }
      // Supabase checks the current password, then saves the new one
      setSubmitting(form, true);
      FarmGateAuth.changePassword({ uid: user.authId, email: user.email, password: current }, next).then(function () {
        setSubmitting(form, false);
        form.reset();
        showToast("Password updated");
      }).catch(function (error) {
        setSubmitting(form, false);
        const bad = FarmGateAuth.isBadLogin(error);
        const weak = error.code === "weak_password" || error.code === "same_password";
        showErrors(form, bad ? { "pw-current": "Your current password isn't right." } : weak ? { "pw-new": FarmGateAuth.messageFor(error) } : { "pw-current": FarmGateAuth.messageFor(error) });
      });
    } else if (type === "farm" || type === "stall") {
      const lines = function (n) { return v(n).split("\n").map(function (s) { return s.trim(); }).filter(Boolean).slice(0, 8); };
      const errors = {};
      errors[type === "farm" ? "fp-name" : "sp-name"] = v("name").length < 3 ? "Please enter a name (at least 3 characters)." : "";
      if (type === "farm") {
        const since = Number(v("since"));
        errors["fp-since"] = v("since") && !(since >= 1950 && since <= new Date().getFullYear()) ? "Enter a year between 1950 and now." : "";
      } else {
        const days = Array.from(form.querySelectorAll("input[name=days]:checked")).map(function (c) { return Number(c.value); });
        errors["sp-close"] = !days.length ? "" : v("open") && v("close") && v("close") <= v("open") ? "Closing time must be after opening time." : "";
        if (!days.length) errors["sp-open"] = "Choose at least one day you're open.";
      }
      if (!showErrors(form, errors)) return;
      const b = Object.assign({}, user.business, {
        name: v("name"), tagline: v("tagline"), area: v("area"), address: v("address"), about: v("about"), cover: form.elements.cover.value
      });
      if (type === "farm") {
        Object.assign(b, { size: v("size"), since: v("since") ? Number(v("since")) : null, practices: lines("practices"), extras: lines("extras"), organic: form.elements.organic.checked });
      } else {
        const days = Array.from(form.querySelectorAll("input[name=days]:checked")).map(function (c) { return Number(c.value); }).sort();
        Object.assign(b, { stallType: v("stallType"), landmark: v("landmark"), hours: { days: days, open: v("open") || "07:00", close: v("close") || "18:00" },
          payment: Array.from(form.querySelectorAll("input[name=payment]:checked")).map(function (c) { return c.value; }) });
      }
      const hub = nearestHub(areaPosition(b.area, user.id)).key;
      if (!saved(Boolean(updateUser(user.id, { business: b, hub: hub })), (type === "farm" ? "Farm" : "Stall") + " profile saved")) return;
      // Product listings carry the farm name
      if (type === "farm") {
        const listings = loadListings();
        listings.forEach(function (l) { if (l.ownerId === user.id) l.farm = b.name; });
        writeStore(LISTINGS_KEY, listings);
        refreshCatalogue();
      }
      // Public profiles are built from the account: rebuild this page's copy
      const fresh = myProfile();
      const list = fresh.type === "farmer" ? FARMERS : RETAILERS;
      const i = list.findIndex(function (p) { return p.userId === user.id; });
      if (i !== -1) list[i] = fresh;
      const j = PROFILES.findIndex(function (p) { return p.userId === user.id; });
      if (j !== -1) PROFILES[j] = fresh;
      render();
    }
  });

  // Chart tooltips
  root.addEventListener("mouseover", chartTip);
  root.addEventListener("focusin", chartTip);
  root.addEventListener("mouseout", function (event) {
    const chart = event.target.closest(".chart");
    if (chart && !chart.contains(event.relatedTarget)) chart.querySelector(".chart-tip").hidden = true;
  });
  root.addEventListener("focusout", function (event) {
    const chart = event.target.closest(".chart");
    if (chart) chart.querySelector(".chart-tip").hidden = true;
  });

  function chartTip(event) {
    const bar = event.target.closest(".chart-bar");
    if (!bar) return;
    const chart = bar.closest(".chart");
    const tip = chart.querySelector(".chart-tip");
    const box = bar.querySelector(".chart-hit").getBoundingClientRect();
    const host = chart.getBoundingClientRect();
    tip.innerHTML = "<strong>" + bar.dataset.value + "</strong>" + bar.dataset.label;
    tip.hidden = false;
    tip.style.left = Math.min(host.width - 150, Math.max(0, box.left - host.left + box.width / 2 - 75)) + "px";
    chart.querySelectorAll(".chart-bar").forEach(function (b) { b.classList.toggle("is-active", b === bar); });
  }

  // Notifications panel
  const bell = root.querySelector(".dash-bell");
  const panel = document.getElementById("notes-panel");
  bell.addEventListener("click", function (event) {
    event.stopPropagation();
    const open = panel.hidden;
    panel.hidden = !open;
    bell.setAttribute("aria-expanded", String(open));
  });
  document.addEventListener("click", function (event) {
    if (!panel.hidden && !panel.contains(event.target)) {
      panel.hidden = true;
      bell.setAttribute("aria-expanded", "false");
    }
  });

  /** Redraw the header account menu after the name, photo or notifications change. */
  function refreshAccountMenu() {
    const menu = root.querySelector(".account-menu");
    if (!menu) return;
    const link = document.createElement("a");
    link.className = "icon-btn account-btn";
    link.href = "login.html";
    menu.replaceWith(link);
    renderAccountArea();
  }

  window.addEventListener("hashchange", function () { render(true); });
  enforcePlanLimit();
  render(false);
})();
