/* ==========================================================================
   FarmGate Market — account.js
   Accounts and everything that follows a signed-in member around the site.
   1. Storage helpers
   2. Accounts: sign up, log in, log out. Supabase Auth checks passwords
      when it is set up (supabase-auth.js) and keeps a copy of each profile
      on the member's account; otherwise accounts use salted SHA-256
      password hashes saved in this browser
   3. Orders and notifications
   4. Sending messages to the FarmGate inbox (FormSubmit, email fallback)
   5. Preloader: the logo splash shown on arrival and after logging in
   6. Pop-ups: notice card (favourites) and dialogs (welcome, log-in prompt)
   7. Header: "Log in" button, or the account menu when signed in
   Accounts are saved in this browser (localStorage). Depends on: products.js
   ========================================================================== */

"use strict";

const USERS_KEY = "fg-users";
const SESSION_KEY = "fg-session";
const ORDERS_KEY = "fg-orders";
const NOTES_KEY = "fg-notes";
const MENUS_KEY = "fg-menus";

const ROLE_INFO = {
  buyer: { label: "Buyer", dashboard: "My Market", tagline: "Fresh food straight from the farm gate." },
  farmer: { label: "Farmer", dashboard: "Farm HQ", tagline: "List your harvest and reach buyers across Sierra Leone." },
  retailer: { label: "Street retailer", dashboard: "Stall Manager", tagline: "Stock your stall at wholesale prices." }
};

const ORDER_STEPS = ["requested", "confirmed", "ready", "completed"];
const ORDER_STATUS = {
  requested: "Requested",
  confirmed: "Confirmed",
  ready: "Ready at hub",
  completed: "Collected",
  declined: "Declined",
  cancelled: "Cancelled"
};

/* 1. STORAGE HELPERS ----------------------------------------------------- */
function readStore(key, fallback) {
  try {
    const value = JSON.parse(localStorage.getItem(key));
    return value === null || value === undefined ? fallback : value;
  } catch (e) {
    return fallback;
  }
}

/** Save a value. Returns false if the browser refused (storage full or blocked). */
function writeStore(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch (e) {
    return false;
  }
}

function randomId(prefix) {
  const bytes = new Uint8Array(6);
  (window.crypto || window.msCrypto).getRandomValues(bytes);
  return (prefix || "") + Array.from(bytes, function (b) { return b.toString(16).padStart(2, "0"); }).join("");
}

function initialsOf(name) {
  return String(name || "?").trim().split(/\s+/).slice(0, 2).map(function (w) { return w.charAt(0).toUpperCase(); }).join("");
}

function firstNameOf(name) {
  return String(name || "").trim().split(/\s+/)[0] || "there";
}

/** "Good morning" / "Good afternoon" / "Good evening" */
function greeting() {
  const h = new Date().getHours();
  return h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening";
}

/* 2. ACCOUNTS ------------------------------------------------------------ */

/**
 * SHA-256 of a text, as hex. Written in plain JavaScript so it also works on
 * pages opened straight from a folder or over plain http.
 */
function sha256Hex(text) {
  const bytes = unescape(encodeURIComponent(text)); // UTF-8 as a byte string
  const K = [];
  const H = [];
  let n = 2;
  for (let found = 0; found < 64; n++) {
    let prime = true;
    for (let d = 2; d * d <= n; d++) if (n % d === 0) { prime = false; break; }
    if (!prime) continue;
    if (found < 8) H[found] = (Math.pow(n, 1 / 2) % 1) * 4294967296 | 0;
    K[found] = (Math.pow(n, 1 / 3) % 1) * 4294967296 | 0;
    found++;
  }
  const words = [];
  const bitLength = bytes.length * 8;
  let msg = bytes + "\x80";
  while (msg.length % 64 !== 56) msg += "\x00";
  for (let i = 0; i < msg.length; i++) words[i >> 2] |= msg.charCodeAt(i) << ((3 - i % 4) * 8);
  words.push(Math.floor(bitLength / 4294967296), bitLength | 0);

  const rotr = function (v, s) { return (v >>> s) | (v << (32 - s)); };
  for (let j = 0; j < words.length; j += 16) {
    const w = words.slice(j, j + 16);
    let [a, b, c, d, e, f, g, h] = H;
    for (let i = 0; i < 64; i++) {
      if (i >= 16) {
        const s0 = rotr(w[i - 15], 7) ^ rotr(w[i - 15], 18) ^ (w[i - 15] >>> 3);
        const s1 = rotr(w[i - 2], 17) ^ rotr(w[i - 2], 19) ^ (w[i - 2] >>> 10);
        w[i] = (w[i - 16] + s0 + w[i - 7] + s1) | 0;
      }
      const t1 = (h + (rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25)) + ((e & f) ^ (~e & g)) + K[i] + w[i]) | 0;
      const t2 = ((rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22)) + ((a & b) ^ (a & c) ^ (b & c))) | 0;
      h = g; g = f; f = e; e = (d + t1) | 0; d = c; c = b; b = a; a = (t1 + t2) | 0;
    }
    H[0] = (H[0] + a) | 0; H[1] = (H[1] + b) | 0; H[2] = (H[2] + c) | 0; H[3] = (H[3] + d) | 0;
    H[4] = (H[4] + e) | 0; H[5] = (H[5] + f) | 0; H[6] = (H[6] + g) | 0; H[7] = (H[7] + h) | 0;
  }
  return H.map(function (v) { return (v >>> 0).toString(16).padStart(8, "0"); }).join("");
}

/** Salted, stretched password hash. The password itself is never stored. */
function hashPassword(password, salt) {
  let hash = sha256Hex(salt + ":" + password);
  for (let i = 0; i < 500; i++) hash = sha256Hex(salt + hash);
  return hash;
}

function loadUsers() {
  const list = readStore(USERS_KEY, []);
  return Array.isArray(list) ? list : [];
}

function saveUsers(list) {
  return writeStore(USERS_KEY, list);
}

function getUser(id) {
  return loadUsers().find(function (u) { return u.id === id; });
}

function findUserByEmail(email) {
  const wanted = String(email || "").trim().toLowerCase();
  return loadUsers().find(function (u) { return u.email === wanted; });
}

/** The member linked to a Supabase user id. */
function findUserByAuthId(uid) {
  return uid ? loadUsers().find(function (u) { return u.authId === uid; }) : undefined;
}

/** True when Supabase Auth, not this browser, checks the member's password. */
function usesSupabase(user) {
  return Boolean(user && user.authId);
}

/** How a member signs in: { supabase, password, google }. */
function signInMethods(user) {
  const list = (user && user.authProviders) || [];
  const supabase = usesSupabase(user);
  return {
    supabase: supabase,
    google: list.indexOf("google") !== -1,
    password: !supabase || !list.length || list.indexOf("email") !== -1
  };
}

/**
 * Link a FarmGate profile to the Supabase user who just signed in (or refresh
 * the link). From then on Supabase checks the password, so the old hash saved
 * in this browser is removed.
 * @param {string} userId
 * @param {object} authUser - from FarmGateAuth: { uid, photo, emailVerified, providers }
 * @returns {object|null} the updated member
 */
function linkAuthAccount(userId, authUser) {
  const user = getUser(userId);
  if (!user) return null;
  return updateUser(userId, {
    authId: authUser.uid,
    authProviders: authUser.providers || [],
    emailVerified: Boolean(authUser.emailVerified),
    avatar: user.avatar || authUser.photo || null,
    salt: null,
    hash: null
  });
}

/**
 * The copy of a member's FarmGate profile kept on their Supabase account, so
 * it follows them to other devices. Uploaded photos stay in this browser.
 */
function cloudProfileOf(user) {
  const noUploads = function (key, value) {
    return typeof value === "string" && value.indexOf("data:") === 0 ? undefined : value;
  };
  let business = user.business ? JSON.parse(JSON.stringify(user.business, noUploads)) : null;
  if (business && JSON.stringify(business).length > 6000) {
    business = { name: business.name, area: business.area, stallType: business.stallType, slug: business.slug };
  }
  return {
    role: user.role,
    name: user.name,
    phone: user.phone,
    hub: user.hub,
    business: business,
    avatar: user.avatar && user.avatar.indexOf("data:") !== 0 ? user.avatar : null,
    createdAt: user.createdAt
  };
}

let cloudSyncTimer;

/** Save a member's profile to their Supabase account, shortly after a change. */
function syncCloudProfile(user) {
  if (!usesSupabase(user) || typeof FarmGateAuth === "undefined" || !FarmGateAuth.isAvailable()) return;
  clearTimeout(cloudSyncTimer);
  cloudSyncTimer = setTimeout(function () {
    FarmGateAuth.saveProfile(user.authId, cloudProfileOf(getUser(user.id) || user)).catch(function () {
      /* kept in this browser; saved to the account after the next change */
    });
  }, 800);
}

/** Save changes to a user. Returns the updated user, or null if saving failed. */
function updateUser(id, changes) {
  const list = loadUsers();
  const i = list.findIndex(function (u) { return u.id === id; });
  if (i === -1) return null;
  list[i] = Object.assign({}, list[i], changes);
  if (!saveUsers(list)) return null;
  syncCloudProfile(list[i]);
  return list[i];
}

/** A profile address (slug) nobody else is using. */
function uniqueSlug(name, ownId) {
  const base = slugify(name) || "member";
  const taken = function (slug) {
    const seeded = typeof getSeededProfile === "function" && getSeededProfile(slug);
    const user = loadUsers().some(function (u) { return u.id !== ownId && u.business && u.business.slug === slug; });
    return Boolean(seeded || user);
  };
  let slug = base;
  for (let i = 2; taken(slug); i++) slug = base + "-" + i;
  return slug;
}

/**
 * Create an account.
 * @param {object} data - { role, name, email, phone, password, hub, business }
 *   For a Supabase account pass `auth` ({ uid, photo, emailVerified,
 *   providers }) instead of `password`: Supabase keeps the password.
 *   `avatar` and `createdAt` restore a profile saved on the account.
 * @returns {{user?: object, error?: string}}
 */
function signUp(data) {
  const email = String(data.email).trim().toLowerCase();
  if (findUserByEmail(email)) return { error: "email-taken" };
  const auth = data.auth || null;
  const salt = auth ? null : randomId("");
  const user = {
    id: randomId("u_"),
    role: data.role,
    name: data.name.trim(),
    email: email,
    phone: data.phone.trim(),
    hub: data.hub || "central",
    salt: salt,
    hash: auth ? null : hashPassword(data.password, salt),
    authId: auth ? auth.uid : null,
    authProviders: auth ? auth.providers || [] : [],
    emailVerified: Boolean(auth && auth.emailVerified),
    avatar: data.avatar || (auth && auth.photo) || null,
    createdAt: data.createdAt || new Date().toISOString(),
    business: null
  };
  if (data.role !== "buyer") {
    user.business = Object.assign({}, data.business, { slug: uniqueSlug(data.business.name, user.id) });
  }
  const list = loadUsers();
  list.push(user);
  return saveUsers(list) ? { user: user } : { error: "storage" };
}

/** Check an email and password against the accounts saved in this browser. */
function logIn(email, password) {
  const user = findUserByEmail(email);
  if (!user || !checkPassword(user, password)) return { error: "invalid" };
  return { user: user };
}

/** Local password check. Always false for Supabase accounts (no hash here). */
function checkPassword(user, password) {
  return Boolean(user && user.hash && user.salt) && user.hash === hashPassword(password, user.salt);
}

function changePassword(userId, newPassword) {
  const salt = randomId("");
  return updateUser(userId, { salt: salt, hash: hashPassword(newPassword, salt) });
}

/** The signed-in member, or null. */
function currentUser() {
  let session = null;
  try {
    session = JSON.parse(sessionStorage.getItem(SESSION_KEY)) || JSON.parse(localStorage.getItem(SESSION_KEY));
  } catch (e) {
    session = null;
  }
  return session && session.userId ? getUser(session.userId) || null : null;
}

/** Remember the member for this tab, or on this device if `remember` is ticked. */
function startSession(user, remember) {
  const value = JSON.stringify({ userId: user.id, at: Date.now() });
  try {
    sessionStorage.setItem(SESSION_KEY, value);
    if (remember) localStorage.setItem(SESSION_KEY, value);
    else localStorage.removeItem(SESSION_KEY);
  } catch (e) { /* storage blocked */ }
}

function endSession() {
  try {
    sessionStorage.removeItem(SESSION_KEY);
    localStorage.removeItem(SESSION_KEY);
  } catch (e) { /* storage blocked */ }
}

/** Remove an account and everything it owns. */
function deleteAccount(userId) {
  saveUsers(loadUsers().filter(function (u) { return u.id !== userId; }));
  writeStore(LISTINGS_KEY, loadListings().filter(function (l) { return l.ownerId !== userId; }));
  const menus = readStore(MENUS_KEY, {});
  delete menus[userId];
  writeStore(MENUS_KEY, menus);
  writeStore(NOTES_KEY, readStore(NOTES_KEY, []).filter(function (n) { return n.userId !== userId; }));
  endSession();
}

/** Log out (of Supabase too) with the logo splash, then go home. */
function logOut() {
  const user = currentUser();
  endSession();
  try { sessionStorage.setItem("fg-flash", "Signing you out…"); } catch (e) { /* ignore */ }
  showPreloader("Signing you out…");
  const authOut = usesSupabase(user) && typeof FarmGateAuth !== "undefined" ? FarmGateAuth.signOut() : Promise.resolve();
  const splash = new Promise(function (resolve) { setTimeout(resolve, 700); });
  Promise.all([authOut, splash]).then(function () { window.location.href = "index.html"; });
}

/** Splash, then go to a page (used after logging in or signing up). */
function goWithSplash(message, url) {
  try { sessionStorage.setItem("fg-flash", message); } catch (e) { /* ignore */ }
  showPreloader(message);
  setTimeout(function () { window.location.href = url; }, 900);
}

/* 3. ORDERS & NOTIFICATIONS --------------------------------------------- */

function loadOrders() {
  const list = readStore(ORDERS_KEY, []);
  return Array.isArray(list) ? list : [];
}

function saveOrders(list) {
  return writeStore(ORDERS_KEY, list);
}

function ordersForBuyer(userId) {
  return loadOrders().filter(function (o) { return o.buyerId === userId; });
}

/** Orders that include at least one of a farmer's own listings. */
function ordersForSeller(userId) {
  return loadOrders().filter(function (o) {
    return o.parts.some(function (p) { return p.sellerId === userId; });
  });
}

/** The overall status of an order, from its parts (one part per farm). */
function orderStatus(order) {
  const live = order.parts.filter(function (p) { return p.status !== "declined" && p.status !== "cancelled"; });
  if (!live.length) return order.parts.every(function (p) { return p.status === "cancelled"; }) ? "cancelled" : "declined";
  let lowest = ORDER_STEPS.length - 1;
  live.forEach(function (p) { lowest = Math.min(lowest, ORDER_STEPS.indexOf(p.status)); });
  return ORDER_STEPS[lowest];
}

function partTotal(part) {
  return part.items.reduce(function (sum, item) { return sum + item.price * item.qty; }, 0);
}

/**
 * Turn the basket into an order, split by farm, notify everyone and send a
 * copy to the FarmGate inbox.
 * @param {object} user   - the buyer
 * @param {Array}  lines  - basket lines [{ id, qty }]
 * @param {object} totals - { subtotal, delivery, total }
 */
function createOrder(user, lines, totals) {
  const parts = {};
  lines.forEach(function (line) {
    const p = getProduct(line.id);
    if (!p) return;
    const farmId = slugify(p.farmId || p.farm);
    if (!parts[farmId]) parts[farmId] = { sellerId: p.ownerId || null, farmId: farmId, farm: p.farm, status: "requested", items: [] };
    parts[farmId].items.push({ id: p.id, name: p.name, unit: p.unit, qty: line.qty, price: unitPriceFor(p, line.qty), photo: p.photo });
  });

  const orders = loadOrders();
  const now = new Date().toISOString();
  const order = {
    id: "FG-" + (1001 + orders.length),
    buyerId: user.id,
    buyerName: user.name,
    buyerPhone: user.phone,
    buyerEmail: user.email,
    buyerRole: user.role,
    hub: user.hub || "central",
    createdAt: now,
    subtotal: totals.subtotal,
    delivery: totals.delivery,
    total: totals.total,
    parts: Object.keys(parts).map(function (k) { return parts[k]; }),
    history: [{ status: "requested", at: now }]
  };
  orders.unshift(order);
  if (!saveOrders(orders)) return null;

  notify(user.id, "Order " + order.id + " sent to " + order.parts.length + (order.parts.length === 1 ? " farm" : " farms") + ". We'll confirm by phone.", "dashboard.html#orders");
  order.parts.forEach(function (part) {
    if (part.sellerId) notify(part.sellerId, "New order " + order.id + " from " + user.name + ": " + part.items.map(function (i) { return i.qty + " " + i.unit + " " + i.name; }).join(", "), "dashboard.html#orders");
  });

  // Copy to the FarmGate team so they can arrange pickup (silently skipped offline)
  sendToInbox("New order " + order.id + " · " + formatPrice(order.total), {
    "Order": order.id,
    "Customer": user.name + " (" + ROLE_INFO[user.role].label + ")",
    "Phone": user.phone,
    "Email": user.email,
    "Pickup hub": hubName(order.hub),
    "Items": order.parts.map(function (part) {
      return part.farm + ": " + part.items.map(function (i) { return i.qty + " " + i.unit + " " + i.name + " @ " + formatPrice(i.price); }).join("; ");
    }).join(" | "),
    "Total": formatPrice(order.total)
  }).catch(function () { /* saved locally; the team sees it when the farmer confirms */ });
  return order;
}

/** Change the status of one farm's part of an order and tell the buyer. */
function setPartStatus(orderId, farmId, status) {
  const orders = loadOrders();
  const order = orders.find(function (o) { return o.id === orderId; });
  if (!order) return null;
  const part = order.parts.find(function (p) { return p.farmId === farmId; });
  if (!part) return null;
  part.status = status;
  order.history.push({ status: status, farmId: farmId, at: new Date().toISOString() });
  saveOrders(orders);
  const messages = {
    confirmed: part.farm + " confirmed your order " + order.id + ".",
    ready: "Your order " + order.id + " from " + part.farm + " is ready at " + hubName(order.hub) + ".",
    completed: "Order " + order.id + " from " + part.farm + " has been collected. Enjoy!",
    declined: part.farm + " can't fill order " + order.id + " right now. You have not been charged."
  };
  if (messages[status]) notify(order.buyerId, messages[status], "dashboard.html#orders");
  return order;
}

/** A buyer cancels everything still waiting for confirmation. */
function cancelOrder(orderId) {
  const orders = loadOrders();
  const order = orders.find(function (o) { return o.id === orderId; });
  if (!order) return null;
  order.parts.forEach(function (p) {
    if (p.status === "requested") {
      p.status = "cancelled";
      if (p.sellerId) notify(p.sellerId, order.buyerName + " cancelled order " + order.id + ".", "dashboard.html#orders");
    }
  });
  order.history.push({ status: "cancelled", at: new Date().toISOString() });
  saveOrders(orders);
  return order;
}

function hubName(key) {
  return typeof HUBS !== "undefined" && HUBS[key] ? HUBS[key].name : "Freetown Central Hub";
}

function notify(userId, text, link) {
  const list = readStore(NOTES_KEY, []);
  list.unshift({ id: randomId("n_"), userId: userId, text: text, link: link || "dashboard.html", at: new Date().toISOString(), read: false });
  writeStore(NOTES_KEY, list.slice(0, 300));
}

function notesFor(userId) {
  return readStore(NOTES_KEY, []).filter(function (n) { return n.userId === userId; });
}

function markNotesRead(userId) {
  writeStore(NOTES_KEY, readStore(NOTES_KEY, []).map(function (n) {
    return n.userId === userId ? Object.assign({}, n, { read: true }) : n;
  }));
}

/** A retailer's stall menu: [{ id, product, label, unit, price, cost, active }] */
function loadMenu(userId) {
  const menus = readStore(MENUS_KEY, {});
  return Array.isArray(menus[userId]) ? menus[userId] : [];
}

function saveMenu(userId, items) {
  const menus = readStore(MENUS_KEY, {});
  menus[userId] = items;
  return writeStore(MENUS_KEY, menus);
}

/* 4. FARMGATE INBOX ------------------------------------------------------ */
/* Messages go to SITE.emailTo with a copy to SITE.emailCc through FormSubmit.
   The very first message sends the inbox owner a one-time "Activate form"
   email. Pages opened straight from a folder can't use FormSubmit, so the
   contact form falls back to the visitor's own email app. */

/** Send fields to the FarmGate inbox. Resolves on success, rejects otherwise. */
function sendToInbox(subject, fields) {
  if (location.protocol === "file:" || !window.fetch) return Promise.reject(new Error("offline-page"));
  const body = Object.assign({
    _subject: subject,
    _cc: SITE.emailCc,
    _template: "table",
    _captcha: "false"
  }, fields);
  return fetch("https://formsubmit.co/ajax/" + SITE.emailTo, {
    method: "POST",
    headers: { "Content-Type": "application/json", "Accept": "application/json" },
    body: JSON.stringify(body)
  }).then(function (response) {
    return response.json();
  }).then(function (data) {
    if (String(data.success) !== "true") throw new Error(data.message || "not-sent");
    return data;
  });
}

/** mailto: link that opens the visitor's email app with the message ready. */
function inboxMailto(subject, fields) {
  const body = Object.keys(fields).map(function (k) { return k + ": " + fields[k]; }).join("\n");
  return "mailto:" + SITE.emailTo + "," + SITE.emailCc +
    "?subject=" + encodeURIComponent(subject) + "&body=" + encodeURIComponent(body);
}

/* 5. PRELOADER ----------------------------------------------------------- */
/* The markup is at the top of every page. The inline script in <head> adds
   .is-preloading on the first page of a visit and after logging in/out. */

function showPreloader(message) {
  const el = document.querySelector(".preloader");
  if (!el) return;
  const text = el.querySelector(".preloader-text");
  if (text && message) text.textContent = message;
  el.classList.remove("is-done");
  document.documentElement.classList.add("is-preloading");
}

function hidePreloader() {
  const el = document.querySelector(".preloader");
  try {
    sessionStorage.setItem("fg-seen", "1");
    sessionStorage.removeItem("fg-flash");
  } catch (e) { /* ignore */ }
  if (!el || !document.documentElement.classList.contains("is-preloading")) return Promise.resolve();
  el.classList.add("is-done");
  return new Promise(function (resolve) {
    setTimeout(function () {
      document.documentElement.classList.remove("is-preloading");
      resolve();
    }, 450);
  });
}

/* 6. POP-UPS ------------------------------------------------------------- */
const POP_ICONS = {
  heart: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8l1 1.1L12 21l7.8-7.5 1-1.1a5.5 5.5 0 0 0 0-7.8z"/></svg>',
  check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
  lock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="10" width="16" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/></svg>',
  close: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>',
  logo: '<svg viewBox="0 0 48 48" aria-hidden="true"><rect width="48" height="48" rx="12" fill="#1e6b3a"/><path d="M24 38V20" stroke="#f4a300" stroke-width="3" stroke-linecap="round"/><path d="M24 24c-7-1-10-7-10-12 6 0 10 5 10 12zM24 30c7-1 10-7 10-12-6 0-10 5-10 12z" fill="#f4a300"/><path d="M12 38h24" stroke="#fff" stroke-width="3" stroke-linecap="round"/></svg>'
};

let noticeTimer;

/**
 * Small card that pops in at the top right (e.g. "Added to your favourites").
 * @param {object} o - { image, icon, tone, title, text, actions: [{ label, href }] }
 */
function showNotice(o) {
  let card = document.getElementById("notice");
  if (!card) {
    card = document.createElement("div");
    card.id = "notice";
    card.className = "notice";
    card.setAttribute("role", "status");
    card.setAttribute("aria-live", "polite");
    document.body.appendChild(card);
  }
  card.className = "notice" + (o.tone ? " notice--" + o.tone : "");
  card.innerHTML =
    '<div class="notice-media">' + (o.image
      ? '<img src="' + o.image + '" alt="" width="56" height="56">'
      : "") + '<span class="notice-icon">' + (POP_ICONS[o.icon] || POP_ICONS.check) + "</span></div>" +
    '<div class="notice-body"><p class="notice-title">' + o.title + "</p>" +
      (o.text ? '<p class="notice-text">' + o.text + "</p>" : "") +
      (o.actions && o.actions.length
        ? '<p class="notice-actions">' + o.actions.map(function (a) { return '<a href="' + a.href + '">' + a.label + "</a>"; }).join("") + "</p>"
        : "") +
    "</div>" +
    '<button class="notice-close" type="button" aria-label="Close">' + POP_ICONS.close + "</button>";
  card.querySelector(".notice-close").addEventListener("click", function () { card.classList.remove("is-visible"); });
  requestAnimationFrame(function () { card.classList.add("is-visible"); });
  clearTimeout(noticeTimer);
  noticeTimer = setTimeout(function () { card.classList.remove("is-visible"); }, o.timeout || 5500);
}

/** A burst of confetti for happy moments (hidden when motion is reduced). */
function confettiHTML() {
  const colours = ["#1e6b3a", "#f4a300", "#4caf6d", "#d64933", "#ffd166", "#2f8f4e"];
  let pieces = "";
  for (let i = 0; i < 36; i++) {
    pieces += '<span style="--x:' + Math.round(Math.random() * 100) + "%;--d:" + (Math.random() * 0.6).toFixed(2) + "s;--t:" + (1.6 + Math.random() * 1.4).toFixed(2) +
      "s;--r:" + Math.round(Math.random() * 720 - 360) + "deg;--c:" + colours[i % colours.length] + '"></span>';
  }
  return '<div class="confetti" aria-hidden="true">' + pieces + "</div>";
}

/**
 * Centred dialog with a title, text and buttons.
 * @param {object} o - { icon, badge, title, text, extra (HTML), confetti, actions: [{ label, href, primary }] }
 */
function showDialog(o) {
  const old = document.getElementById("pop-dialog");
  if (old) old.remove();
  const dialog = document.createElement("dialog");
  dialog.id = "pop-dialog";
  dialog.className = "pop-dialog";
  dialog.setAttribute("aria-labelledby", "pop-title");
  dialog.innerHTML = (o.confetti ? confettiHTML() : "") +
    '<button class="pop-close" type="button" aria-label="Close">' + POP_ICONS.close + "</button>" +
    '<div class="pop-mark">' + (POP_ICONS[o.icon] || POP_ICONS.logo) + "</div>" +
    (o.badge ? '<p class="pop-badge">' + o.badge + "</p>" : "") +
    '<h2 id="pop-title">' + o.title + "</h2>" +
    '<p class="pop-text">' + o.text + "</p>" + (o.extra || "") +
    '<div class="pop-actions">' + (o.actions || []).map(function (a) {
      return a.href
        ? '<a class="btn ' + (a.primary ? "btn--primary" : "btn--outline") + '" href="' + a.href + '">' + a.label + "</a>"
        : '<button class="btn ' + (a.primary ? "btn--primary" : "btn--outline") + '" type="button" data-pop-close>' + a.label + "</button>";
    }).join("") + "</div>";
  document.body.appendChild(dialog);
  const close = function () { dialog.close(); };
  dialog.querySelector(".pop-close").addEventListener("click", close);
  dialog.querySelectorAll("[data-pop-close]").forEach(function (b) { b.addEventListener("click", close); });
  dialog.addEventListener("click", function (event) { if (event.target === dialog) close(); }); // backdrop
  dialog.addEventListener("close", function () { dialog.remove(); });
  if (dialog.showModal) dialog.showModal(); else dialog.setAttribute("open", "");
  return dialog;
}

/** Ask a visitor to log in before doing something that needs an account. */
function requireLogin(title, text, next) {
  const back = encodeURIComponent(next || (location.pathname.split("/").pop() || "index.html") + location.search);
  showDialog({
    icon: "lock",
    title: title || "Log in to continue",
    text: text || "Log in or create a free FarmGate account to carry on.",
    actions: [
      { label: "Log in", href: "login.html?next=" + back, primary: true },
      { label: "Create a free account", href: "login.html?mode=signup&next=" + back }
    ]
  });
}

/** Welcome pop-up after logging in, or a congratulations pop-up after signing up. */
function showWelcome(user, isNew) {
  const info = ROLE_INFO[user.role];
  // New farmers: their free trial (with a live countdown) and verification
  let facts = "";
  if (isNew && user.role === "farmer" && typeof subscriptionOf === "function") {
    const sub = subscriptionOf(user);
    const v = verificationOf(user);
    facts = '<ul class="pop-facts">' +
      "<li>" + POP_ICONS.check + "<span><strong>" + TRIAL_DAYS + "-day free " + PLANS[sub.plan].name + " trial</strong>Unlimited harvests. Ends in " + countdownHTML(sub.endsAt) + "</span></li>" +
      '<li class="' + (v.status === "verified" ? "" : "is-todo") + '">' + POP_ICONS[v.status === "verified" ? "check" : "lock"] + "<span><strong>" +
        (v.status === "verified" ? "Verified farm" : v.status === "requested" ? "Verification requested" : "Not verified yet") + "</strong>" +
        (v.status === "verified" ? "Your green badge is live on your public profile." : v.status === "requested" ? "We'll message you the payment details." : "Get verified any time in Farm HQ.") +
      "</span></li></ul>";
  }
  const next = {
    farmer: isNew ? "Add your first harvest so buyers can find you." : "Check new orders and keep your listings fresh.",
    retailer: isNew ? "Stock your stall at wholesale prices and set up your menu." : "Your wholesale prices and pickup times are ready.",
    buyer: isNew ? "Shop fresh produce straight from local farms." : "Fresh produce from local farms is waiting for you."
  }[user.role];
  const onDashboard = /dashboard\.html$/.test(location.pathname);
  showDialog({
    badge: info.label + " account",
    title: (isNew ? "Congratulations, " : "Welcome back, ") + firstNameOf(user.name) + "!",
    text: (isNew ? "Welcome to FarmGate Market. Your " + info.label.toLowerCase() + " account is ready. " : "You're signed in to FarmGate Market. ") + next,
    extra: facts,
    confetti: isNew,
    actions: isNew && user.role === "farmer"
      ? [{ label: "Add your first harvest", href: "dashboard.html#products", primary: true }, { label: onDashboard ? "Explore Farm HQ" : "Go to Farm HQ", href: onDashboard ? "" : "dashboard.html" }]
      : [{ label: "Go to " + info.dashboard, href: "dashboard.html", primary: true },
        { label: user.role === "farmer" ? "Browse the market" : "Start shopping", href: "shop.html" }]
  });
  if (facts && typeof startCountdowns === "function") startCountdowns();
}

/* 7. HEADER ACCOUNT AREA ------------------------------------------------- */
const ACCOUNT_ICONS = {
  grid: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/></svg>',
  box: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 8l-9-5-9 5 9 5 9-5z"/><path d="M3 8v8l9 5 9-5V8"/><path d="M12 13v8"/></svg>',
  heart: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8l1 1.1L12 21l7.8-7.5 1-1.1a5.5 5.5 0 0 0 0-7.8z"/></svg>',
  cog: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 0 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 0 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 0 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 0 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg>',
  logout: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="M16 17l5-5-5-5M21 12H9"/></svg>',
  chevron: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>'
};

/** Round avatar: the member's photo, or their initials. */
function avatarHTML(user, size) {
  // no-referrer: Google profile photos can refuse requests that carry one
  return user.avatar
    ? '<img class="account-avatar account-avatar--' + user.role + '" src="' + user.avatar + '" alt="" width="' + size + '" height="' + size + '" referrerpolicy="no-referrer">'
    : '<span class="account-avatar account-avatar--' + user.role + '" aria-hidden="true">' + initialsOf(user.name) + "</span>";
}

/** Replace every .account-btn ("Log in") with the account menu when signed in. */
function renderAccountArea() {
  const user = currentUser();
  document.querySelectorAll(".account-btn").forEach(function (btn, index) {
    if (!user) return;
    const info = ROLE_INFO[user.role];
    const menuId = "account-menu-" + index;
    const unread = notesFor(user.id).filter(function (n) { return !n.read; }).length;
    const wrap = document.createElement("div");
    wrap.className = "account-menu";
    wrap.innerHTML =
      '<button class="account-trigger" type="button" aria-expanded="false" aria-controls="' + menuId + '" aria-label="Account menu for ' + user.name + '">' +
        avatarHTML(user, 38) + (unread ? '<span class="account-dot" aria-hidden="true"></span>' : "") +
        '<span class="account-trigger-name">' + firstNameOf(user.name) + "</span>" + ACCOUNT_ICONS.chevron +
      "</button>" +
      '<div class="account-dropdown" id="' + menuId + '" hidden>' +
        '<div class="account-dropdown-head">' + avatarHTML(user, 48) +
          "<div><strong>" + user.name + "</strong><span>" + info.label + " · " + user.email + "</span></div></div>" +
        '<a href="dashboard.html">' + ACCOUNT_ICONS.grid + info.dashboard + (unread ? '<span class="account-count">' + unread + "</span>" : "") + "</a>" +
        '<a href="dashboard.html#orders">' + ACCOUNT_ICONS.box + (user.role === "farmer" ? "Orders to fill" : "My orders") + "</a>" +
        (user.role !== "farmer" ? '<a href="dashboard.html#favourites">' + ACCOUNT_ICONS.heart + "Favourites</a>" : "") +
        '<a href="dashboard.html#settings">' + ACCOUNT_ICONS.cog + "Account settings</a>" +
        '<button type="button" data-logout>' + ACCOUNT_ICONS.logout + "Log out</button>" +
      "</div>";
    btn.replaceWith(wrap);

    const trigger = wrap.querySelector(".account-trigger");
    const dropdown = wrap.querySelector(".account-dropdown");
    const setOpen = function (open) {
      dropdown.hidden = !open;
      trigger.setAttribute("aria-expanded", String(open));
    };
    trigger.addEventListener("click", function (event) {
      event.stopPropagation();
      setOpen(dropdown.hidden);
    });
    document.addEventListener("click", function (event) {
      if (!wrap.contains(event.target)) setOpen(false);
    });
    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape" && !dropdown.hidden) {
        setOpen(false);
        trigger.focus();
      }
    });
    wrap.querySelector("[data-logout]").addEventListener("click", logOut);
  });
}

/* ---------- Start ---------- */
document.addEventListener("DOMContentLoaded", function () {
  renderAccountArea();

  // Members who sign in with Supabase: get it ready in the background, so
  // logging out and saving profile changes are instant
  const member = currentUser();
  if (usesSupabase(member) && typeof FarmGateAuth !== "undefined") {
    (window.requestIdleCallback || setTimeout)(function () { FarmGateAuth.preload(); });
  }

  // Preloader: show the flash message, then fade out once the page is ready
  const flash = (function () { try { return sessionStorage.getItem("fg-flash"); } catch (e) { return null; } })();
  if (flash) {
    const text = document.querySelector(".preloader-text");
    if (text) text.textContent = flash;
  }
  const started = Date.now();
  const ready = new Promise(function (resolve) {
    if (document.readyState === "complete") resolve();
    else window.addEventListener("load", resolve);
    setTimeout(resolve, 1600); // never wait longer than this for slow images
  });
  ready.then(function () {
    return new Promise(function (r) { setTimeout(r, Math.max(0, 900 - (Date.now() - started))); });
  }).then(hidePreloader).then(function () {
    // Welcome pop-up after logging in or signing up
    let welcome = null;
    try {
      welcome = sessionStorage.getItem("fg-welcome");
      sessionStorage.removeItem("fg-welcome");
    } catch (e) { /* ignore */ }
    const user = currentUser();
    if (welcome && user) showWelcome(user, welcome === "new");
  });
});
