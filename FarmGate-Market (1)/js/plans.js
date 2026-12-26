/* ==========================================================================
   FarmGate Market — plans.js
   Seller plans, subscriptions, farm verification and mobile-money payments
   for farmers. Used by the sign-up steps (login.js), Farm HQ (dashboard.js)
   and the welcome pop-up (account.js).
   1. Plans, prices and listing limits (monthly or yearly)
   2. A farmer's subscription: 30-day Grower trial, active, expired
   3. Files and payments: the eligibility checks
   4. Farm verification
   5. Recording payments, receipts and notifications
   6. Form parts shared by sign-up and Farm HQ (documents, payment)
   7. Live countdowns
   There is no payment server: farmers send the fee to FarmGate by Orange
   Money or Afrimoney and upload the receipt. The checks below run in the
   browser, and every payment and verification request is also emailed to
   the FarmGate team (sendToInbox) so they can confirm it.
   Depends on: products.js (SITE, formatPrice, loadListings), account.js
   ========================================================================== */

"use strict";

/* 1. PLANS --------------------------------------------------------------- */
const TRIAL_DAYS = 30;
const VERIFICATION_FEE = 150;   // Le, paid once
const PAY_TO = { number: SITE.phone, name: "FarmGate Market", methods: ["Orange Money", "Afrimoney"] };

const PLANS = {
  starter: { name: "Starter", monthly: 0, yearly: 0, fee: 6, listings: 10,
    perks: ["Up to 10 live harvests", "Hub drop-off", "Weekly price updates"] },
  grower: { name: "Grower", monthly: 200, yearly: 2000, fee: 3, listings: Infinity, popular: true,
    perks: ["Unlimited harvests", "Farm-gate collection", "Pre-order planning tools", "Priority support"] },
  cooperative: { name: "Cooperative", monthly: 650, yearly: 6500, fee: 2, listings: Infinity,
    perks: ["Unlimited harvests", "Up to 25 member farms", "Shared dashboard", "Bulk transport discounts"] }
};
const CYCLES = { monthly: { label: "Monthly", per: "month", months: 1 }, yearly: { label: "Yearly", per: "year", months: 12 } };

function addDays(date, days) {
  return new Date(new Date(date).getTime() + days * 86400000);
}

function addMonths(date, months) {
  const d = new Date(date);
  d.setMonth(d.getMonth() + months);
  return d;
}

/* 2. SUBSCRIPTION -------------------------------------------------------- */

/**
 * A farmer's plan right now. New farmers get a free Grower trial; when a paid
 * plan or the trial ends, Starter's limits apply until they pay again.
 * @returns {{plan, cycle, status, endsAt, msLeft, current, limit, fee, payments, onTrial, raw}}
 *   status: "trial" | "active" | "expired" · current: the plan whose limits apply now
 */
function subscriptionOf(user, now) {
  const t = now || Date.now();
  const s = user.subscription || {
    plan: "grower", cycle: "monthly", status: "trial",
    startedAt: user.createdAt, endsAt: addDays(user.createdAt || t, TRIAL_DAYS).toISOString(), payments: []
  };
  const ends = s.endsAt ? new Date(s.endsAt).getTime() : null;
  const expired = s.plan !== "starter" && ends !== null && ends <= t;
  const current = expired ? "starter" : s.plan;
  return {
    plan: s.plan, cycle: s.cycle, status: expired ? "expired" : s.status, endsAt: s.endsAt,
    msLeft: ends === null ? null : Math.max(0, ends - t), current: current,
    limit: PLANS[current].listings, fee: PLANS[current].fee, payments: s.payments || [],
    onTrial: !expired && s.status === "trial", raw: s
  };
}

/** "Grower · free trial", "Grower · yearly", "Starter · free", "Grower · ended" */
function planLabel(sub) {
  const name = PLANS[sub.plan].name;
  if (sub.plan === "starter") return name + " · free";
  if (sub.status === "expired") return name + " · ended";
  return name + " · " + (sub.onTrial ? "free trial" : CYCLES[sub.cycle].label.toLowerCase());
}

/** How many harvests a farmer has live in the marketplace. */
function liveListingCount(userId) {
  return loadListings().filter(function (l) { return l.ownerId === userId && l.active; }).length;
}

/** Can this farmer put another harvest live? { ok, used, limit } */
function listingRoom(user) {
  const sub = subscriptionOf(user);
  const used = liveListingCount(user.id);
  return { ok: used < sub.limit, used: used, limit: sub.limit, plan: sub.current };
}

/* 3. FILES AND PAYMENTS: ELIGIBILITY ------------------------------------- */
const DOC_TYPES = ["image/jpeg", "image/png", "image/webp", "image/heic", "image/heif", "application/pdf"];
const MAX_FILE = 5 * 1024 * 1024;

function fileSize(bytes) {
  return bytes < 1048576 ? Math.max(1, Math.round(bytes / 1024)) + " KB" : (bytes / 1048576).toFixed(1) + " MB";
}

/** What we keep about an uploaded file: never the file itself (it stays private). */
function fileInfo(file) {
  return file ? { name: file.name, type: file.type, size: file.size } : null;
}

/** One check for a file: right type, not empty, under 5 MB. */
function fileCheck(file, label, optional) {
  if (!file) return { ok: Boolean(optional), text: label + (optional ? " (optional, not added)" : " is missing"), skipped: Boolean(optional) };
  const typeOk = DOC_TYPES.indexOf(file.type) !== -1 || /\.(jpe?g|png|webp|heic|heif|pdf)$/i.test(file.name);
  const sizeOk = file.size > 0 && file.size <= MAX_FILE;
  return {
    ok: typeOk && sizeOk,
    text: label + ": " + file.name + " (" + fileSize(file.size) + ")" +
      (!typeOk ? ". Use a photo (JPG, PNG) or a PDF" : !sizeOk ? (file.size ? ". It must be under 5 MB" : ". The file is empty") : "")
  };
}

/** Has this mobile-money transaction ID been used for another FarmGate payment? */
function transactionUsed(txn) {
  const wanted = String(txn || "").trim().toUpperCase();
  if (!wanted || typeof loadUsers !== "function") return false;
  return loadUsers().some(function (u) {
    const payments = ((u.subscription && u.subscription.payments) || []).slice();
    const v = u.business && u.business.verification;
    if (v && v.payment) payments.push(v.payment);
    return payments.some(function (p) { return String(p.txn || "").toUpperCase() === wanted; });
  });
}

/**
 * Check a mobile-money payment before it is accepted.
 * @param {object} p - { method, txn, amount, receipt: File, expected }
 * @returns {Array<{ok, text, field}>} one entry per check
 */
function paymentChecks(p) {
  const txn = String(p.txn || "").trim();
  const txnFormat = /^[A-Za-z0-9][A-Za-z0-9.\-]{5,29}$/.test(txn);
  const reused = txnFormat && transactionUsed(txn);
  return [
    { field: "method", ok: PAY_TO.methods.indexOf(p.method) !== -1, text: p.method ? "Paid with " + p.method : "Choose how you paid" },
    { field: "amount", ok: Number(p.amount) === p.expected,
      text: p.amount === "" || p.amount === undefined ? "Enter the amount you sent (" + formatPrice(p.expected) + ")"
        : Number(p.amount) === p.expected ? "Amount paid: " + formatPrice(p.expected) : "The amount must be exactly " + formatPrice(p.expected) },
    { field: "txn", ok: txnFormat && !reused,
      text: !txn ? "Enter the transaction ID from your confirmation SMS"
        : !txnFormat ? "The transaction ID should be 6–30 letters and numbers, as in your SMS"
          : reused ? "This transaction ID was already used for a FarmGate payment" : "Transaction ID " + txn.toUpperCase() },
    Object.assign({ field: "receipt" }, fileCheck(p.receipt, "Payment receipt (screenshot of the SMS or a PDF)"))
  ];
}

/* 4. FARM VERIFICATION --------------------------------------------------- */

function documentChecks(docs) {
  return [
    Object.assign({ field: "id" }, fileCheck(docs.id, "National ID or passport")),
    Object.assign({ field: "proof" }, fileCheck(docs.proof, "Proof of farm")),
    Object.assign({ field: "extra" }, fileCheck(docs.extra, "Business registration", true))
  ];
}

/** A farm's verification: { status: "none" | "requested" | "verified", ... } */
function verificationOf(user) {
  return (user && user.business && user.business.verification) || { status: "none" };
}

/**
 * Build the verification record from the documents and (optionally) the
 * payment. Paid and every check passed → verified. Otherwise the request is
 * saved and the FarmGate team sends the payment details.
 */
function makeVerification(docs, payment) {
  const now = new Date().toISOString();
  const checks = documentChecks(docs).concat(payment ? paymentChecks(payment) : []);
  const eligible = checks.every(function (c) { return c.ok; });
  return {
    status: payment && eligible ? "verified" : "requested",
    documents: [["National ID or passport", docs.id], ["Proof of farm", docs.proof], ["Business registration", docs.extra]]
      .filter(function (d) { return d[1]; }).map(function (d) { return Object.assign({ kind: d[0] }, fileInfo(d[1])); }),
    payment: payment ? paymentRecord("verification", VERIFICATION_FEE, payment) : null,
    checks: checks.filter(function (c) { return !c.skipped; }).map(function (c) { return c.text; }),
    submittedAt: now,
    verifiedAt: payment && eligible ? now : null
  };
}

/* 5. RECORDING PAYMENTS -------------------------------------------------- */

function receiptNumber() {
  const d = new Date();
  const pad = function (n) { return String(n).padStart(2, "0"); };
  return "FG-" + d.getFullYear() + pad(d.getMonth() + 1) + pad(d.getDate()) + "-" + String(Math.floor(1000 + Math.random() * 9000));
}

function paymentRecord(kind, amount, p) {
  return {
    id: receiptNumber(), kind: kind, amount: amount, method: p.method, txn: String(p.txn).trim().toUpperCase(),
    receipt: fileInfo(p.receipt), paidAt: new Date().toISOString()
  };
}

/** Tell the FarmGate team (email, skipped when offline). */
function tellTeam(subject, user, fields) {
  if (typeof sendToInbox !== "function") return;
  sendToInbox(subject, Object.assign({ "Farmer": user.name, "Farm": user.business ? user.business.name : "—", "Phone": user.phone, "Email": user.email }, fields))
    .catch(function () { /* saved here either way */ });
}

/**
 * Pay for a plan. The new period starts when the current one of the same plan
 * ends (no lost trial days), otherwise today.
 * @param {object} p - { plan, cycle, method, txn, amount, receipt: File }
 * @returns {{user, payment}|null} null if the browser couldn't save it
 */
function paySubscription(user, p) {
  const sub = subscriptionOf(user);
  const price = PLANS[p.plan][p.cycle];
  const carryOn = sub.plan === p.plan && sub.msLeft > 0;
  const start = carryOn ? new Date(sub.endsAt) : new Date();
  const ends = addMonths(start, CYCLES[p.cycle].months);
  const payment = Object.assign(paymentRecord("subscription", price, p), {
    plan: p.plan, cycle: p.cycle, periodStart: start.toISOString(), periodEnd: ends.toISOString()
  });
  const updated = updateUser(user.id, {
    subscription: { plan: p.plan, cycle: p.cycle, status: "active", startedAt: sub.raw.startedAt || new Date().toISOString(), endsAt: ends.toISOString(), payments: [payment].concat(sub.payments) }
  });
  if (!updated) return null;
  notify(user.id, PLANS[p.plan].name + " (" + CYCLES[p.cycle].label.toLowerCase() + ") is active until " + ends.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }) + ". Receipt " + payment.id + ".", "dashboard.html#plan");
  tellTeam("Plan payment " + payment.id + " · " + formatPrice(price), updated, {
    "Plan": PLANS[p.plan].name + " (" + CYCLES[p.cycle].label + ")", "Amount": formatPrice(price), "Paid with": payment.method,
    "Transaction ID": payment.txn, "Receipt file": payment.receipt ? payment.receipt.name : "—", "Active until": ends.toDateString()
  });
  return { user: updated, payment: payment };
}

/** Move to the free Starter plan (no payment). */
function chooseStarter(user) {
  const sub = subscriptionOf(user);
  const updated = updateUser(user.id, {
    subscription: { plan: "starter", cycle: "monthly", status: "active", startedAt: sub.raw.startedAt || new Date().toISOString(), endsAt: null, payments: sub.payments }
  });
  if (updated) notify(user.id, "You're on the free Starter plan: up to 10 live harvests.", "dashboard.html#plan");
  return updated;
}

/** Save a verification (from sign-up or Farm HQ) and tell the farmer and the team. */
function saveVerification(user, verification) {
  const updated = updateUser(user.id, { business: Object.assign({}, user.business, { verification: verification }) });
  if (!updated) return null;
  if (verification.status === "verified") {
    notify(user.id, "Your farm is verified. The green badge now shows on your public profile.", "dashboard.html#verify");
  } else {
    notify(user.id, "We've received your verification request. We'll message you the payment details.", "dashboard.html#verify");
  }
  tellTeam((verification.status === "verified" ? "Farm verified (paid)" : "Verification request") + " · " + (updated.business ? updated.business.name : ""), updated, {
    "Status": verification.status === "verified" ? "Paid, all checks passed" : "Wants the payment details",
    "Documents": verification.documents.map(function (d) { return d.kind + ": " + d.name + " (" + fileSize(d.size) + ")"; }).join(" | "),
    "Paid with": verification.payment ? verification.payment.method + " · " + verification.payment.txn + " · " + formatPrice(verification.payment.amount) : "Not yet"
  });
  return updated;
}

/* 6. FORM PARTS (sign-up and Farm HQ) ------------------------------------ */
const FILE_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 16V4M7 9l5-5 5 5"/><path d="M4 16v4h16v-4"/></svg>';

function fileFieldHTML(id, name, label, hint, required) {
  return '<div class="form-group">' +
    '<span class="file-label" id="' + id + '-label">' + label + (required ? ' <span class="required" aria-hidden="true">*</span>' : ' <span class="file-optional">(optional)</span>') + "</span>" +
    '<input class="file-input" type="file" id="' + id + '" name="' + name + '" accept="image/*,.pdf" aria-labelledby="' + id + '-label" aria-describedby="' + id + '-hint ' + id + '-error">' +
    '<label class="file-drop" for="' + id + '"><span class="file-drop-icon">' + FILE_ICON + "</span>" +
    '<span class="file-drop-text"><strong data-file-name>Choose a file or take a photo</strong><small id="' + id + '-hint">' + hint + "</small></span></label>" +
    '<p class="error-message" id="' + id + '-error" aria-live="polite"></p></div>';
}

/** Upload boxes for the verification documents. */
function documentFieldsHTML(prefix) {
  return '<div class="doc-fields">' +
    fileFieldHTML(prefix + "-id", "docId", "National ID or passport", "A clear photo or PDF of the front. JPG, PNG or PDF, up to 5 MB.", true) +
    fileFieldHTML(prefix + "-proof", "docProof", "Proof of farm", "Land document, chiefdom letter, farmers' association card, or a photo of you on your farm.", true) +
    fileFieldHTML(prefix + "-extra", "docExtra", "Business registration", "If your farm is registered.", false) +
    "</div>";
}

/** How to pay, and the boxes for the payment details. */
function paymentFieldsHTML(prefix, amount, reference) {
  return '<div class="pay-box">' +
      '<p class="pay-box-amount">Send <strong>' + formatPrice(amount) + "</strong> to <strong>" + PAY_TO.number + "</strong> (" + PAY_TO.name + ")</p>" +
      '<ol class="pay-steps"><li>Open <strong>Orange Money</strong> or <strong>Afrimoney</strong> on your phone and choose <em>Send money</em>.</li>' +
      "<li>Send " + formatPrice(amount) + " to " + PAY_TO.number + ". Use <strong>" + escapeHtml(reference) + "</strong> as the reference if asked.</li>" +
      "<li>Keep the confirmation SMS. Its transaction ID and a screenshot go below.</li></ol>" +
    "</div>" +
    '<div class="form-row">' +
      '<div class="form-group"><label for="' + prefix + '-method">Paid with <span class="required" aria-hidden="true">*</span></label>' +
        '<select class="select" id="' + prefix + '-method" name="payMethod" aria-describedby="' + prefix + '-method-error"><option value="">Choose&hellip;</option>' +
        PAY_TO.methods.map(function (m) { return '<option value="' + m + '">' + m + "</option>"; }).join("") + "</select>" +
        '<p class="error-message" id="' + prefix + '-method-error" aria-live="polite"></p></div>' +
      '<div class="form-group"><label for="' + prefix + '-amount">Amount sent (Le) <span class="required" aria-hidden="true">*</span></label>' +
        '<input class="input" type="number" id="' + prefix + '-amount" name="payAmount" min="1" step="1" inputmode="numeric" placeholder="' + amount + '" aria-describedby="' + prefix + '-amount-error">' +
        '<p class="error-message" id="' + prefix + '-amount-error" aria-live="polite"></p></div>' +
    "</div>" +
    '<div class="form-group"><label for="' + prefix + '-txn">Transaction ID <span class="required" aria-hidden="true">*</span></label>' +
      '<input class="input" type="text" id="' + prefix + '-txn" name="payTxn" maxlength="30" autocomplete="off" spellcheck="false" placeholder="From your confirmation SMS" aria-describedby="' + prefix + '-txn-error">' +
      '<p class="error-message" id="' + prefix + '-txn-error" aria-live="polite"></p></div>' +
    fileFieldHTML(prefix + "-receipt", "payReceipt", "Payment receipt", "A screenshot of the confirmation SMS, or a PDF. Up to 5 MB.", true);
}

function readDocuments(root, prefix) {
  const file = function (name) { const el = root.querySelector("#" + prefix + "-" + name); return el && el.files && el.files[0] || null; };
  return { id: file("id"), proof: file("proof"), extra: file("extra") };
}

function readPayment(root, prefix, expected) {
  const val = function (name) { const el = root.querySelector("#" + prefix + "-" + name); return el ? el.value.trim() : ""; };
  const receipt = root.querySelector("#" + prefix + "-receipt");
  return { method: val("method"), amount: val("amount"), txn: val("txn"), receipt: receipt && receipt.files && receipt.files[0] || null, expected: expected };
}

/** The eligibility checklist: ✓ / ✗ for each check. */
function eligibilityHTML(checks, title) {
  const shown = checks.filter(function (c) { return !c.skipped; });
  const passed = shown.filter(function (c) { return c.ok; }).length;
  const all = passed === shown.length;
  return '<div class="eligibility' + (all ? " is-eligible" : "") + '">' +
    '<p class="eligibility-title">' + (all ? "✓ Eligible: everything checks out" : (title || "Eligibility check") + " · " + passed + " of " + shown.length + " ready") + "</p>" +
    '<ul class="eligibility-list">' + shown.map(function (c) {
      return '<li class="' + (c.ok ? "is-ok" : "is-bad") + '"><span aria-hidden="true">' + (c.ok ? "✓" : "✗") + '</span><span><span class="visually-hidden">' + (c.ok ? "Done: " : "To do: ") + "</span>" + escapeHtml(c.text) + "</span></li>";
    }).join("") + "</ul></div>";
}

/** Show the chosen file's name in its upload box. */
function wireFileInputs(root) {
  root.addEventListener("change", function (event) {
    const input = event.target;
    if (!input.matches || !input.matches(".file-input")) return;
    const box = input.nextElementSibling;
    const name = box && box.querySelector("[data-file-name]");
    const file = input.files && input.files[0];
    if (name) name.textContent = file ? file.name + " · " + fileSize(file.size) : "Choose a file or take a photo";
    if (box) box.classList.toggle("has-file", Boolean(file));
  });
}

/* 7. COUNTDOWNS ---------------------------------------------------------- */

function countdownParts(ms) {
  const s = Math.max(0, Math.floor(ms / 1000));
  return { days: Math.floor(s / 86400), hours: Math.floor(s % 86400 / 3600), minutes: Math.floor(s % 3600 / 60), seconds: s % 60 };
}

function countdownText(ms) {
  const p = countdownParts(ms);
  return p.days + "d " + String(p.hours).padStart(2, "0") + "h " + String(p.minutes).padStart(2, "0") + "m " + String(p.seconds).padStart(2, "0") + "s";
}

function countdownInner(ms, big) {
  if (ms <= 0) return big ? '<span class="cd-ended">Ended</span>' : "ended";
  if (!big) return countdownText(ms);
  const p = countdownParts(ms);
  return [["days", p.days], ["hours", p.hours], ["minutes", p.minutes], ["seconds", p.seconds]].map(function (u) {
    return '<span class="cd-unit"><strong>' + (u[0] === "days" ? u[1] : String(u[1]).padStart(2, "0")) + "</strong><small>" + u[0] + "</small></span>";
  }).join("");
}

/** A countdown to `endsAt` that ticks every second (startCountdowns). */
function countdownHTML(endsAt, big) {
  const ms = new Date(endsAt).getTime() - Date.now();
  return '<span class="countdown' + (big ? " countdown--big" : "") + '" data-countdown="' + endsAt + '"' + (big ? ' data-big="1"' : "") +
    ' role="timer" aria-label="Time left: ' + countdownText(ms) + '">' + countdownInner(ms, big) + "</span>";
}

let countdownTimer = null;

/** Tick every countdown on the page; stops when none are left. */
function startCountdowns() {
  clearInterval(countdownTimer);
  const tick = function () {
    const els = document.querySelectorAll("[data-countdown]");
    if (!els.length) { clearInterval(countdownTimer); return; }
    els.forEach(function (el) {
      const ms = new Date(el.dataset.countdown).getTime() - Date.now();
      el.innerHTML = countdownInner(ms, Boolean(el.dataset.big));
      if (Date.now() % 60000 < 1000) el.setAttribute("aria-label", "Time left: " + countdownText(ms));
    });
  };
  countdownTimer = setInterval(tick, 1000);
}
