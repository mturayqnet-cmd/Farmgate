/* ==========================================================================
   FarmGate Market — cart.js
   Shared on every page:
   1. Product card builder (used by home.js and shop.js)
   2. Shopping basket: add, quantity, remove, bulk prices, saved in
      localStorage, free-delivery progress bar
   3. Wishlist (heart button, saved in localStorage)
   4. Quick-view product modal
   5. Panel handling: overlay, Escape key, focus return
   6. Checkout: turns the basket into an order (needs an account)
   Depends on: products.js, account.js, main.js (showToast)
   ========================================================================== */

"use strict";

const CART_KEY = "fg-cart";
const WISHLIST_KEY = "fg-wishlist";
const FREE_DELIVERY_FROM = SITE.freeDeliveryFrom;
const DELIVERY_FEE = SITE.deliveryFee;

const ICONS = {
  heart: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8l1 1.1L12 21l7.8-7.5 1-1.1a5.5 5.5 0 0 0 0-7.8z"/></svg>',
  eye: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8S1 12 1 12z"/><circle cx="12" cy="12" r="3"/></svg>',
  plus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>'
};

let cart = loadList(CART_KEY).filter(function (item) {
  return getProduct(item.id) && Number.isInteger(item.qty) && item.qty > 0;
});
let wishlist = loadList(WISHLIST_KEY).filter(function (id) { return getProduct(id); });
let lastFocused = null;
let quickViewId = null;
let quickViewQty = 1;

/* ---------- Storage helpers ---------- */

function loadList(key) {
  try {
    const value = JSON.parse(localStorage.getItem(key));
    return Array.isArray(value) ? value : [];
  } catch (e) {
    return [];
  }
}

function saveList(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (e) {
    /* storage unavailable: still works for this page view */
  }
}

/* ======================================================================
   1. PRODUCT CARD
   ====================================================================== */

/**
 * Build a product card element.
 * @param {object} product - one item from PRODUCTS
 * @returns {HTMLElement}
 */
function createProductCard(product) {
  const card = document.createElement("article");
  card.className = "product-card";
  const saved = wishlist.includes(product.id);
  const discount = product.oldPrice ? Math.round((1 - product.price / product.oldPrice) * 100) : 0;

  card.innerHTML =
    '<div class="product-media">' +
      '<img src="' + photoUrl(product.photo, 600) + '" alt="' + product.name + '" width="600" height="510" loading="lazy">' +
      '<div class="product-badges">' +
        (discount ? '<span class="badge badge--sale">−' + discount + "%</span>" : "") +
        (product.organic ? '<span class="badge">Organic</span>' : "") +
      "</div>" +
      '<div class="product-actions">' +
        '<button type="button" data-wishlist="' + product.id + '" aria-pressed="' + saved + '" aria-label="Save ' + product.name + ' to favourites">' + ICONS.heart + "</button>" +
        '<button type="button" data-quick-view="' + product.id + '" aria-label="Quick view: ' + product.name + '">' + ICONS.eye + "</button>" +
      "</div>" +
    "</div>" +
    '<div class="product-body">' +
      '<span class="product-cat">' + CATEGORY_NAMES[product.category] + "</span>" +
      "<h3>" + product.name + "</h3>" +
      '<p class="product-farm">by <a href="' + farmProfileUrl(product.farmId || product.farm) + '">' + product.farm + "</a></p>" +
      (product.reviews
        ? '<p class="rating"><span class="stars" aria-hidden="true">' + starString(product.rating) + "</span>" +
          '<span class="visually-hidden">Rated ' + product.rating + " out of 5,</span> (" + product.reviews + " reviews)</p>"
        : '<p class="rating"><span class="new-pill">New listing</span></p>') +
      '<p class="product-desc">' + product.desc + "</p>" +
      '<p class="product-bulk">Bulk: ' + formatPrice(product.bulkPrice) + " / " + product.unit + " from " + product.bulkQty + " " + product.unit + "</p>" +
      '<div class="product-foot">' +
        '<p class="product-price"><strong>' + formatPrice(product.price) + "</strong>" +
          (product.oldPrice ? "<del>" + formatPrice(product.oldPrice) + "</del>" : "") +
          "<span>per " + product.unit + "</span></p>" +
        '<button class="add-btn" type="button" data-add-to-cart="' + product.id + '" aria-label="Add ' + product.name + ' to basket">' + ICONS.plus + "</button>" +
      "</div>" +
    "</div>";

  // If a photo can't load (offline), keep the tinted box instead of a broken icon
  card.querySelector("img").addEventListener("error", function () { this.style.visibility = "hidden"; });
  return card;
}

/* ======================================================================
   2. BASKET
   ====================================================================== */

/**
 * Add a product to the basket.
 * @param {string} id  - product id
 * @param {number} qty - units to add (default 1)
 */
function addToCart(id, qty) {
  const product = getProduct(id);
  if (!product) return;
  const amount = Math.max(1, Math.floor(qty || 1));
  const line = cart.find(function (item) { return item.id === id; });

  if (line) line.qty = Math.min(line.qty + amount, 999);
  else cart.push({ id: id, qty: amount });

  saveList(CART_KEY, cart);
  renderCart();
  bumpCount();
  showToast((amount > 1 ? amount + " × " : "") + product.name + " added to your basket");
}

function setQty(id, qty) {
  const line = cart.find(function (item) { return item.id === id; });
  if (!line) return;
  if (qty <= 0) {
    removeFromCart(id);
    return;
  }
  line.qty = Math.min(qty, 999);
  saveList(CART_KEY, cart);
  renderCart();
}

function removeFromCart(id) {
  cart = cart.filter(function (item) { return item.id !== id; });
  saveList(CART_KEY, cart);
  renderCart();
}

function clearCart() {
  cart = [];
  saveList(CART_KEY, cart);
  renderCart();
}

function cartTotals() {
  let subtotal = 0;
  let count = 0;
  cart.forEach(function (item) {
    const product = getProduct(item.id);
    subtotal += unitPriceFor(product, item.qty) * item.qty;
    count += item.qty;
  });
  const delivery = subtotal === 0 || subtotal >= FREE_DELIVERY_FROM ? 0 : DELIVERY_FEE;
  return { subtotal: subtotal, delivery: delivery, total: subtotal + delivery, count: count };
}

/** Draw the basket contents, totals, progress bar and header badge. */
function renderCart() {
  const totals = cartTotals();

  document.querySelectorAll(".cart-count").forEach(function (badge) {
    badge.textContent = totals.count;
    badge.hidden = totals.count === 0;
  });
  const toggle = document.querySelector(".cart-toggle");
  if (toggle) toggle.setAttribute("aria-label", "Open basket, " + totals.count + " items");

  const list = document.getElementById("cart-items");
  if (!list) return;
  list.innerHTML = "";

  if (!cart.length) {
    list.innerHTML = '<li class="cart-empty">Your basket is empty.<br><a href="shop.html">Browse fresh produce</a></li>';
  }

  cart.forEach(function (item) {
    const product = getProduct(item.id);
    const unit = unitPriceFor(product, item.qty);
    const isBulk = item.qty >= product.bulkQty;
    const li = document.createElement("li");
    li.className = "cart-item";
    li.innerHTML =
      '<img src="' + photoUrl(product.photo, 160) + '" alt="" width="72" height="72">' +
      "<div>" +
        "<h3>" + product.name + "</h3>" +
        '<p class="cart-item-price">' + formatPrice(unit) + " / " + product.unit + (isBulk ? ' · <span class="badge badge--accent">Bulk price</span>' : "") + "</p>" +
        '<div class="qty">' +
          '<button type="button" data-qty-change="-1" data-id="' + product.id + '" aria-label="Decrease ' + product.name + '">−</button>' +
          '<output aria-label="Quantity">' + item.qty + "</output>" +
          '<button type="button" data-qty-change="1" data-id="' + product.id + '" aria-label="Increase ' + product.name + '">+</button>' +
        "</div>" +
      "</div>" +
      '<div style="text-align:right">' +
        "<strong>" + formatPrice(unit * item.qty) + "</strong><br>" +
        '<button class="cart-remove" type="button" data-remove="' + product.id + '">Remove</button>' +
      "</div>";
    list.appendChild(li);
  });

  // Free-delivery progress
  const left = Math.max(0, FREE_DELIVERY_FROM - totals.subtotal);
  document.getElementById("cart-progress-text").textContent = left > 0
    ? "Add " + formatPrice(left) + " more for free delivery"
    : "You've unlocked free delivery!";
  document.getElementById("cart-progress-bar").style.width = Math.min(100, (totals.subtotal / FREE_DELIVERY_FROM) * 100) + "%";

  document.getElementById("cart-subtotal").textContent = formatPrice(totals.subtotal);
  document.getElementById("cart-delivery").textContent = totals.delivery === 0 && totals.subtotal > 0 ? "Free" : formatPrice(totals.delivery);
  document.getElementById("cart-total").textContent = formatPrice(totals.total);
}

function bumpCount() {
  document.querySelectorAll(".cart-count").forEach(function (badge) {
    badge.classList.remove("bump");
    void badge.offsetWidth; // restart the animation
    badge.classList.add("bump");
  });
}

/* ======================================================================
   3. WISHLIST
   ====================================================================== */

function toggleWishlist(id) {
  const product = getProduct(id);
  const index = wishlist.indexOf(id);
  if (index === -1) {
    wishlist.push(id);
    const user = currentUser();
    showNotice({
      image: photoUrl(product.photo, 200),
      icon: "heart",
      tone: "love",
      title: "Added to your favourites",
      text: product.name + " · " + formatPrice(product.price) + " per " + product.unit,
      actions: user
        ? [{ label: "View my favourites", href: "dashboard.html#favourites" }]
        : [{ label: "Log in to keep them", href: "login.html?next=" + encodeURIComponent("dashboard.html#favourites") }]
    });
  } else {
    wishlist.splice(index, 1);
    showToast(product.name + " removed from your favourites");
  }
  saveList(WISHLIST_KEY, wishlist);
  document.querySelectorAll('[data-wishlist="' + id + '"]').forEach(function (btn) {
    btn.setAttribute("aria-pressed", String(index === -1));
  });
}

/* ======================================================================
   4. QUICK VIEW & 5. PANELS
   ====================================================================== */

const overlay = function () { return document.querySelector(".overlay"); };

function openPanel(panel, focusTarget) {
  lastFocused = document.activeElement;
  panel.classList.add("is-open");
  panel.setAttribute("aria-hidden", "false");
  overlay().classList.add("is-open");
  document.body.style.overflow = "hidden";
  focusTarget.focus();
}

/** Close the basket drawer and the quick-view modal, then restore focus. */
function closePanels() {
  const open = document.querySelectorAll(".cart-drawer.is-open, .modal.is-open");
  if (!open.length) return;
  open.forEach(function (panel) {
    panel.classList.remove("is-open");
    panel.setAttribute("aria-hidden", "true");
  });
  overlay().classList.remove("is-open");
  document.querySelector(".cart-toggle").setAttribute("aria-expanded", "false");
  document.body.style.overflow = "";
  if (lastFocused) lastFocused.focus();
}

function openCart() {
  const drawer = document.getElementById("cart-drawer");
  document.querySelector(".cart-toggle").setAttribute("aria-expanded", "true");
  openPanel(drawer, drawer.querySelector("[data-close-panels]"));
}

function openQuickView(id) {
  const p = getProduct(id);
  if (!p) return;
  quickViewId = id;
  quickViewQty = 1;

  const img = document.getElementById("qv-img");
  img.src = photoUrl(p.photo, 800);
  img.alt = p.name;
  document.getElementById("qv-cat").textContent = CATEGORY_NAMES[p.category];
  document.getElementById("qv-title").textContent = p.name;
  document.getElementById("qv-stars").textContent = p.reviews ? starString(p.rating) : "";
  document.getElementById("qv-reviews").textContent = p.reviews ? p.rating + " (" + p.reviews + " reviews)" : "New listing";
  document.getElementById("qv-price").textContent = formatPrice(p.price);
  document.getElementById("qv-old").textContent = p.oldPrice ? formatPrice(p.oldPrice) : "";
  document.getElementById("qv-unit").textContent = "per " + p.unit;
  document.getElementById("qv-desc").textContent = p.desc;
  const farmLink = document.createElement("a");
  farmLink.href = farmProfileUrl(p.farmId || p.farm);
  farmLink.textContent = p.farm + " · view profile";
  document.getElementById("qv-farm").replaceChildren(farmLink);
  document.getElementById("qv-bulk").textContent = formatPrice(p.bulkPrice) + " / " + p.unit + " from " + p.bulkQty + " " + p.unit;
  document.getElementById("qv-organic").textContent = p.organic ? "Yes, certified organic" : "No";
  document.getElementById("qv-qty").textContent = 1;

  const modal = document.getElementById("quick-view");
  openPanel(modal, modal.querySelector(".modal-close"));
}

function changeQuickViewQty(step) {
  quickViewQty = Math.min(999, Math.max(1, quickViewQty + step));
  document.getElementById("qv-qty").textContent = quickViewQty;
}

/* ---------- Events (one delegated click listener) ---------- */

document.addEventListener("DOMContentLoaded", function () {
  renderCart();

  document.addEventListener("click", function (event) {
    const t = event.target;

    const addBtn = t.closest("[data-add-to-cart]");
    if (addBtn) {
      addToCart(addBtn.dataset.addToCart, Number(addBtn.dataset.qty) || 1);
      return;
    }
    const wishBtn = t.closest("[data-wishlist]");
    if (wishBtn) {
      toggleWishlist(wishBtn.dataset.wishlist);
      return;
    }
    const viewBtn = t.closest("[data-quick-view]");
    if (viewBtn) {
      openQuickView(viewBtn.dataset.quickView);
      return;
    }
    if (t.closest(".cart-toggle")) {
      openCart();
      return;
    }
    if (t.closest("[data-close-panels]") || t.classList.contains("modal")) {
      closePanels();
      return;
    }
    const qtyBtn = t.closest("[data-qty-change]");
    if (qtyBtn) {
      const line = cart.find(function (i) { return i.id === qtyBtn.dataset.id; });
      if (line) setQty(line.id, line.qty + Number(qtyBtn.dataset.qtyChange));
      return;
    }
    const removeBtn = t.closest("[data-remove]");
    if (removeBtn) removeFromCart(removeBtn.dataset.remove);
  });

  document.addEventListener("keydown", function (event) {
    if (event.key === "Escape") closePanels();
  });

  // Quick-view controls
  document.getElementById("qv-minus").addEventListener("click", function () { changeQuickViewQty(-1); });
  document.getElementById("qv-plus").addEventListener("click", function () { changeQuickViewQty(1); });
  document.getElementById("qv-add").addEventListener("click", function () {
    addToCart(quickViewId, quickViewQty);
    closePanels();
  });

  // Basket footer buttons
  document.getElementById("clear-cart-btn").addEventListener("click", function () {
    if (!cart.length) return;
    clearCart();
    showToast("Your basket is now empty");
  });

  document.getElementById("checkout-btn").addEventListener("click", function () {
    if (!cart.length) {
      showToast("Add some produce to your basket first");
      return;
    }
    const user = currentUser();
    closePanels();
    if (!user) {
      requireLogin("Log in to place your order",
        "Your basket is saved. Log in or create a free account and we'll send your order straight to the farmers.");
      return;
    }
    const order = createOrder(user, cart, cartTotals());
    if (!order) {
      showToast("We couldn't save your order. Please try again.");
      return;
    }
    clearCart();
    showDialog({
      icon: "check",
      badge: "Order " + order.id,
      title: "Order sent to the farmers!",
      text: "Total " + formatPrice(order.total) + ". We'll call " + user.phone + " to confirm, then you can collect from " +
        hubName(order.hub) + ". Track it any time in your dashboard.",
      actions: [
        { label: "Track my order", href: "dashboard.html#orders", primary: true },
        { label: "Keep shopping" }
      ]
    });
  });
});
