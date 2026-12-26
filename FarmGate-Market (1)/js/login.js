/* ==========================================================================
   FarmGate Market — login.js  (login.html)
   1. Log in / Create account tabs and the Buyer · Farmer · Street retailer
      choice (the page text and sign-up steps follow the chosen role)
   2. Create account, one step at a time (6 steps; 7 for farmers):
      account type → name → email and phone → hub, farm or stall →
      (farmers) get verified → password → check and finish.
      Google members skip email and password
   3. Email verification: new members get a "Verify my email" link
      (supabase/email-templates). The link opens this page, which checks it
      and shows "Email verified · Welcome to FarmGate"
   4. Continue with Google (under the Log in button). Google members also
      get a "Was this you?" email (GOOGLE_EMAIL_CHECK): the page says
      "Check your email", and the link in the email brings them back signed
      in. New members then finish the same steps, without email and password
   5. Log in: Supabase checks the email and password (and that the email is
      verified), then the role must match. Accounts saved in this browser
      before Supabase move to Supabase the first time they log in
   6. Forgot password: Supabase emails a link to "Choose a new password"
   7. Success: logo splash, then the home page (or ?next=) with a welcome
   Without Supabase settings (js/supabase-config.js), or on a page opened
   from a folder, everything works with the accounts saved in this browser.
   Links: login.html?mode=signup&role=farmer&next=dashboard.html
   Depends on: products.js, supabase-auth.js, account.js, profiles.js
   (areas, hubs, escapeHtml), plans.js (farm verification), main.js
   ========================================================================== */

"use strict";

(function () {
  const card = document.getElementById("auth-card");
  if (!card) return;

  // After Continue with Google, also email a "Was this you?" link before letting
  // the member in: "first-time" (once per Google account), "every-time" or "off"
  const GOOGLE_EMAIL_CHECK = "first-time";

  const RETURN_KEY = "fg-auth-return";   // role / next page kept across the Google redirect
  const NEW_KEY = "fg-auth-new";         // member who still has to verify their email
  const PENDING_KEY = "fg-auth-pending"; // Google member waiting for the "Was this you?" email
  const params = new URLSearchParams(location.search);
  const hashParams = new URLSearchParams(location.hash.slice(1));
  const back = takeReturnState();
  let next = safeNext(params.get("next")) || (back && safeNext(back.next));
  let mode = params.get("mode") === "signup" || (back && back.mode === "signup") ? "signup" : "login";
  let role = ROLE_INFO[params.get("role")] ? params.get("role") : back && ROLE_INFO[back.role] ? back.role : "buyer";

  const auth = typeof FarmGateAuth !== "undefined" ? FarmGateAuth : null;
  const useSupabase = Boolean(auth && auth.isAvailable());
  // Google and email links come back here (without ?role= or ?next=)
  const RETURN_URL = location.origin + location.pathname;
  const tokenHash = params.get("token_hash");   // from the link in a FarmGate email
  const linkType = params.get("type");
  const urlError = params.get("error_description") || hashParams.get("error_description");
  const urlErrorCode = params.get("error_code") || hashParams.get("error_code") || params.get("error") || hashParams.get("error");
  const comingBack = params.has("code") || Boolean(tokenHash) || Boolean(urlError);
  let linked = null;          // Supabase user who still needs a FarmGate profile
  let linkedRemember = true;
  let confirmKind = "signup"; // which email the "Check your email" panel is about

  const BENEFITS = {
    buyer: ["Order from verified local farms and street stalls", "Collect from 8 pickup hubs across Sierra Leone, or get it delivered", "Track every order and keep your favourites in My Market"],
    farmer: ["List your harvest in minutes and set your own prices", "Get orders from buyers and street retailers across Sierra Leone", "Track orders and earnings in Farm HQ"],
    retailer: ["Wholesale prices, often 15–25% below market traders", "Early pickup from 4:30 a.m. at your nearest hub", "Plan your menu and profit in Stall Manager"]
  };
  // Shown on the "Welcome to FarmGate" screen after the email is verified
  const PROMOS = {
    buyer: { badge: "Free delivery", title: "On orders over " + formatPrice(SITE.freeDeliveryFrom), text: "Fresh produce from local farms, harvested within 48 hours." },
    farmer: { badge: "Get paid fast", title: "Paid within 48 hours of collection", text: "Set your own prices and add your first harvest in Farm HQ." },
    retailer: { badge: "Bulk prices", title: "Often 15–25% below market traders", text: "Early pickup from 4:30 a.m. at your nearest hub." }
  };
  const CHECK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';

  function noop() { /* nothing to do */ }

  /* ---------- Already signed in ---------- */
  const me = currentUser();
  if (me && !comingBack) {
    const info = ROLE_INFO[me.role];
    card.innerHTML = '<div class="auth-signed-in">' + avatarHTML(me, 84) +
      "<h2>You're signed in, " + escapeHtml(firstNameOf(me.name)) + "</h2>" +
      '<p class="auth-lead">' + info.label + " account · " + escapeHtml(me.email) + "</p>" +
      '<a class="btn btn--primary btn--block" href="dashboard.html">Go to ' + info.dashboard + "</a>" +
      '<button class="btn btn--outline btn--block" type="button" id="signed-in-logout">Log out</button></div>';
    document.getElementById("signed-in-logout").addEventListener("click", logOut);
    showRoleCopy(me.role);
    return;
  }

  /* ---------- Fill the area and hub lists ---------- */
  function addOptions(select, items) {
    items.forEach(function (item) {
      const option = document.createElement("option");
      option.value = item.value;
      option.textContent = item.label;
      select.appendChild(option);
    });
  }
  /** Options under a heading for each region of Sierra Leone: items are { value, label, region } */
  function addByRegion(select, items) {
    REGIONS.forEach(function (region) {
      const inRegion = items.filter(function (item) { return item.region === region; });
      if (!inRegion.length) return;
      const group = document.createElement("optgroup");
      group.label = region;
      addOptions(group, inRegion);
      select.appendChild(group);
    });
  }
  addByRegion(document.getElementById("su-farm-area"), MAP_ZONES.map(function (z) { return { value: z.name, label: z.name, region: z.region }; }));
  addByRegion(document.getElementById("su-stall-area"), Object.keys(AREA_POSITIONS).map(function (a) { return { value: a, label: a, region: AREA_POSITIONS[a].region }; }));
  addByRegion(document.getElementById("su-hub"), Object.keys(HUBS).map(function (k) { return { value: k, label: HUBS[k].name + " · " + HUBS[k].address, region: HUBS[k].region }; }));

  /* ---------- Farm verification step: documents and payment boxes ---------- */
  const verifyStep = document.querySelector('.wizard-step[data-step="verify"]');
  if (verifyStep) {
    document.getElementById("vf-docs").innerHTML = documentFieldsHTML("vf");
    document.getElementById("vf-pay-fields").innerHTML = paymentFieldsHTML("vf", VERIFICATION_FEE, "your farm name");
    document.querySelectorAll("[data-verify-fee]").forEach(function (el) { el.textContent = formatPrice(VERIFICATION_FEE); });
    wireFileInputs(verifyStep);
  }

  /* ---------- Tabs, roles and message panels ---------- */
  const tabs = { login: document.getElementById("tab-login"), signup: document.getElementById("tab-signup") };
  const panels = { login: document.getElementById("panel-login"), signup: document.getElementById("panel-signup") };
  const views = {
    confirm: document.getElementById("panel-confirm"),
    verified: document.getElementById("panel-verified"),
    reset: document.getElementById("panel-reset"),
    wait: document.getElementById("panel-wait")
  };
  const tabBar = card.querySelector(".auth-tabs");
  const roleChoice = card.querySelector(".auth-roles");
  const roleSlot = document.getElementById("su-role-slot");

  function setMode(value, focus) {
    mode = value;
    Object.keys(tabs).forEach(function (key) {
      const active = key === mode;
      tabs[key].setAttribute("aria-selected", String(active));
      tabs[key].tabIndex = active ? 0 : -1;
      panels[key].hidden = !active;
    });
    // The Buyer · Farmer · Street retailer cards are step 1 of Create account
    if (mode === "signup") roleSlot.appendChild(roleChoice);
    else panels.login.parentNode.insertBefore(roleChoice, panels.login);
    showRoleCopy(role);
    if (mode === "signup") showStep(stepIndex, focus);
    else if (focus) panels.login.querySelector("input").focus();
  }

  /** Show one message panel ("confirm", "verified", "reset" or "wait") instead of the forms; null brings the forms back. */
  function showView(name) {
    Object.keys(views).forEach(function (key) { views[key].hidden = key !== name; });
    tabBar.hidden = Boolean(name);
    roleChoice.hidden = Boolean(name);
    if (name) {
      panels.login.hidden = true;
      panels.signup.hidden = true;
    } else {
      setMode(mode);
    }
  }

  function setRole(value) {
    role = value;
    document.getElementById("ar-" + role).checked = true;
    document.querySelectorAll("[data-for]").forEach(function (el) {
      el.hidden = el.dataset.for !== role;
    });
    showRoleCopy(role);
    hideAlert("login-alert");
    if (mode === "signup") showStep(stepIndex);
  }

  function showRoleCopy(r) {
    const info = ROLE_INFO[r];
    const kind = info.label.toLowerCase();
    document.getElementById("auth-pitch").textContent = info.tagline;
    document.getElementById("auth-benefits").innerHTML = BENEFITS[r].map(function (b) { return "<li>" + CHECK + "<span>" + b + "</span></li>"; }).join("");
    const loginLead = document.getElementById("login-lead");
    const signupLead = document.getElementById("signup-lead");
    if (loginLead) loginLead.textContent = "Log in to your " + kind + " account and open " + info.dashboard + ".";
    if (signupLead) {
      signupLead.textContent = linked
        ? "You're almost there. A few quick steps to set up your " + kind + " account."
        : "Create a free " + kind + " account in " + steps().length + " quick steps.";
    }
  }

  Object.keys(tabs).forEach(function (key) {
    tabs[key].addEventListener("click", function () { setMode(key); });
    tabs[key].addEventListener("keydown", function (event) {
      if (event.key === "ArrowRight" || event.key === "ArrowLeft") {
        event.preventDefault();
        const other = key === "login" ? "signup" : "login";
        setMode(other);
        tabs[other].focus();
      }
    });
  });
  document.querySelectorAll("[data-switch]").forEach(function (btn) {
    btn.addEventListener("click", function () { setMode(btn.dataset.switch, true); });
  });
  document.querySelectorAll("input[name='auth-role']").forEach(function (input) {
    input.addEventListener("change", function () { setRole(input.value); });
  });

  /* ---------- Show / hide password and strength ---------- */
  document.querySelectorAll(".password-toggle").forEach(function (btn) {
    btn.addEventListener("click", function () {
      const input = document.getElementById(btn.getAttribute("aria-controls"));
      const show = input.type === "password";
      input.type = show ? "text" : "password";
      btn.setAttribute("aria-pressed", String(show));
      btn.setAttribute("aria-label", show ? "Hide password" : "Show password");
    });
  });

  const strengthWords = ["At least 8 characters, with a letter and a number.", "Weak password", "Fair password", "Good password", "Strong password"];
  function passwordLevel(value) {
    if (!value) return 0;
    let level = 1;
    if (value.length >= 8 && /[a-z]/i.test(value) && /\d/.test(value)) level = 2;
    if (level === 2 && value.length >= 10) level = 3;
    if (level === 3 && /[^a-z0-9]/i.test(value) && /[A-Z]/.test(value)) level = 4;
    return level;
  }
  document.getElementById("su-password").addEventListener("input", function () {
    const level = passwordLevel(this.value);
    document.getElementById("su-strength").dataset.level = level;
    document.getElementById("su-strength-text").textContent = strengthWords[level];
  });

  /* ---------- Helpers ---------- */
  function setError(id, message) {
    const input = document.getElementById(id);
    const error = document.getElementById(id + "-error");
    const group = input.closest(".form-group");
    if (error) error.textContent = message;
    if (group) group.classList.toggle("has-error", Boolean(message));
    if (message) input.setAttribute("aria-invalid", "true");
    else input.removeAttribute("aria-invalid");
    return !message;
  }

  /** Message box above a form. `tone`: "error" (default), "success" or "info". */
  function showAlert(id, html, tone) {
    const box = document.getElementById(id);
    box.className = "form-alert form-alert--" + (tone || "error");
    box.innerHTML = html;
    box.hidden = false;
    box.focus();
  }

  function hideAlert(id) {
    const box = document.getElementById(id);
    if (box) box.hidden = true;
  }

  function value(id) {
    return document.getElementById(id).value.trim();
  }

  /** Spinner and "working" text on a button while Supabase answers. */
  function setBusy(btn, busy, label) {
    if (busy) {
      if (btn.classList.contains("is-loading")) return;
      btn.dataset.idle = btn.innerHTML;
      btn.innerHTML = '<span class="spinner" aria-hidden="true"></span><span>' + label + "</span>";
      btn.classList.add("is-loading");
      btn.setAttribute("aria-busy", "true");
      btn.disabled = true;
    } else if (btn.classList.contains("is-loading")) {
      btn.innerHTML = btn.dataset.idle;
      delete btn.dataset.idle;
      btn.classList.remove("is-loading");
      btn.removeAttribute("aria-busy");
      btn.disabled = false;
    }
  }

  /** Call after an async step: only stop the spinner if the page isn't moving on. */
  function idleUnlessLeaving(btn) {
    return function (outcome) {
      if (outcome !== "leaving") setBusy(btn, false);
    };
  }

  // Back from Google's page with the browser's Back button: undo the spinners
  window.addEventListener("pageshow", function (event) {
    if (event.persisted) card.querySelectorAll(".is-loading").forEach(function (btn) { setBusy(btn, false); });
  });

  function phoneError(v) {
    if (!v) return "Please enter your phone number.";
    const digits = v.replace(/\D/g, "");
    if (!/^\+?[\d\s()-]+$/.test(v)) return "Use numbers only (you can start with +).";
    if (!/^0\d{8}$/.test(digits) && !/^232\d{8}$/.test(digits) && !(v.charAt(0) === "+" && digits.length >= 10 && digits.length <= 15)) {
      return "Enter a Sierra Leone number like 088 170 277 or +232 88 170 277.";
    }
    return "";
  }

  function passwordError(v) {
    return passwordLevel(v) < 2 ? "Use at least 8 characters, with at least one letter and one number." : "";
  }

  function readStorage(store, key) {
    try { return store.getItem(key); } catch (e) { return null; }
  }

  function writeStorage(store, key, val) {
    try {
      if (val === null) store.removeItem(key);
      else store.setItem(key, val);
    } catch (e) { /* storage blocked */ }
  }

  /** Role and next page saved before going to Google (read once). */
  function takeReturnState() {
    const raw = readStorage(sessionStorage, RETURN_KEY);
    writeStorage(sessionStorage, RETURN_KEY, null);
    try { return raw ? JSON.parse(raw) : null; } catch (e) { return null; }
  }

  /** Remove the code, token and error details Supabase added to the address. */
  function cleanUrl() {
    const url = new URL(location.href);
    ["code", "token_hash", "type", "error", "error_code", "error_description"].forEach(function (k) { url.searchParams.delete(k); });
    if (url.searchParams.get("mode") === "reset") url.searchParams.delete("mode");
    history.replaceState(history.state, "", url.pathname + url.search);
  }

  // Clear a field's error as soon as it is fixed
  document.querySelectorAll(".auth-form .input, .auth-form .select").forEach(function (input) {
    input.addEventListener("input", function () {
      if (input.getAttribute("aria-invalid") === "true") setError(input.id, "");
    });
  });

  /* ======================================================================
     CREATE ACCOUNT, STEP BY STEP
     ====================================================================== */
  const STEPS = ["role", "name", "contact", "details", "verify", "password", "review"];
  const form = document.getElementById("signup-form");
  let stepIndex = 0;

  /** The steps for this person: verification is for farmers; Google members skip the password. */
  function steps() {
    return STEPS.filter(function (s) {
      return !(s === "verify" && role !== "farmer") && !(s === "password" && linked);
    });
  }

  /** Title, hint and "what you'll need" text for each step, by role. */
  function stepInfo(step, r) {
    const label = ROLE_INFO[r].label;
    const details = {
      buyer: { label: "Hub", title: "Choose your pickup hub", hint: "Collect your orders here, or get them delivered.", need: ["Pickup hub", "Where you'll collect your orders"] },
      farmer: { label: "Farm", title: "Tell us about your farm", hint: "This creates your public farm profile, so buyers can find you.", need: ["Your farm", "Farm name and farming area"] },
      retailer: { label: "Stall", title: "Tell us about your stall", hint: "This creates your stall page and finds your nearest pickup hub.", need: ["Your stall", "Stall name, location and type"] }
    }[r];
    return {
      role: { label: "Account", title: "Choose your account type", hint: "Pick how you'll use FarmGate. Here's everything you'll need.", need: ["Account type", "You chose: " + label] },
      name: {
        label: "Name", title: "What's your name?",
        hint: { buyer: "As it should appear on your orders.", farmer: "Buyers see it on your farm profile.", retailer: "Shown on your stall page." }[r],
        need: ["Your name", "Your full name"]
      },
      contact: linked
        ? { label: "Phone", title: "Your phone number", hint: "We call to confirm orders and pickups.", need: ["Phone number", "We call to confirm orders"] }
        : { label: "Contact", title: "Your email and phone", hint: "We'll send a verification link to your email, and call to confirm orders.", need: ["Email and phone", "We send a link to verify your email"] },
      details: details,
      verify: { label: "Verify", title: "Get your farm verified", hint: "Optional. Verified farms get a green badge and more orders.",
        need: ["Verification (optional)", "Your ID, proof of farm and a " + formatPrice(VERIFICATION_FEE) + " fee"] },
      password: { label: "Password", title: "Create a password", hint: "At least 8 characters, with a letter and a number.", need: ["Password", "At least 8 characters, with a letter and a number"] },
      review: {
        label: "Finish", title: "Check your details", hint: "Make sure everything is right, then " + (linked ? "finish" : "create") + " your account.",
        need: linked ? ["Check and finish", "Review your details and accept the terms"] : ["Check and verify", "Review, then verify your email from our link"]
      }
    }[step];
  }

  /** Show step `index` (0-based), with the progress, title and buttons to match. */
  function showStep(index, focus) {
    const list = steps();
    const goingBack = index < stepIndex;
    stepIndex = Math.max(0, Math.min(index, list.length - 1));
    const current = list[stepIndex];
    const info = stepInfo(current, role);
    const kind = ROLE_INFO[role].label.toLowerCase();
    const last = stepIndex === list.length - 1;

    form.querySelectorAll(".wizard-step").forEach(function (el) {
      const on = el.dataset.step === current;
      if (on && el.hidden) el.classList.toggle("is-back", goingBack);
      el.hidden = !on;
    });
    document.getElementById("su-count").textContent = "Step " + (stepIndex + 1) + " of " + list.length;
    document.getElementById("su-role-chip").textContent = ROLE_INFO[role].label + " account";
    document.getElementById("su-bar").style.width = ((stepIndex + 1) / list.length * 100) + "%";
    document.getElementById("su-step-title").textContent = info.title;
    document.getElementById("su-step-hint").textContent = info.hint;
    document.getElementById("su-dots").innerHTML = list.map(function (step, i) {
      const label = stepInfo(step, role).label;
      if (i < stepIndex) {
        return '<li class="is-done"><button class="wizard-dot" type="button" data-goto="' + step + '" aria-label="Back to step ' + (i + 1) + ": " + label + '">' + CHECK + '</button><span class="wizard-dot-label">' + label + "</span></li>";
      }
      return "<li" + (i === stepIndex ? ' class="is-current"' : "") + '><span class="wizard-dot"' + (i === stepIndex ? ' aria-current="step"' : "") + ">" + (i + 1) +
        '</span><span class="wizard-dot-label">' + label + "</span></li>";
    }).join("");

    if (current === "role") {
      document.getElementById("su-roadmap-title").textContent = "Your " + list.length + " steps as a " + kind;
      document.getElementById("su-roadmap").innerHTML = list.map(function (step) {
        const need = stepInfo(step, role).need;
        return "<li><div><strong>" + need[0] + "</strong><span>" + need[1] + "</span></div></li>";
      }).join("");
    }
    if (current === "review") renderReview();

    document.getElementById("su-back").hidden = stepIndex === 0;
    document.getElementById("su-google").hidden = stepIndex !== 0;
    const submitLabel = document.getElementById("signup-submit-label");
    if (submitLabel) submitLabel.textContent = last ? (linked ? "Finish my " : "Create my ") + kind + " account" : "Continue";
    showRoleCopy(role);

    if (focus) {
      const step = form.querySelector('.wizard-step[data-step="' + current + '"]');
      const field = current === "role" || current === "review" ? null
        : Array.prototype.find.call(step.querySelectorAll("input, select"), function (el) { return el.offsetParent !== null; });
      (field || document.getElementById("su-step-title")).focus();
    }
  }

  function goToStep(step, focus) {
    const i = steps().indexOf(step);
    if (i !== -1) showStep(i, focus);
  }

  /** Step 6: a summary of everything, with Edit links back to each step. */
  function renderReview() {
    const rows = [["Account", ROLE_INFO[role].label, "role"], ["Name", value("su-name"), "name"]];
    rows.push(linked ? ["Email", linked.email, null] : ["Email", value("su-email"), "contact"]);
    rows.push(["Phone", value("su-phone"), "contact"]);
    if (role === "farmer") rows.push(["Farm", value("su-farm") + " · " + value("su-farm-area"), "details"]);
    else if (role === "retailer") rows.push(["Stall", value("su-stall") + " · " + value("su-stall-type") + " · " + value("su-stall-area"), "details"]);
    else rows.push(["Pickup hub", hubName(value("su-hub")), "details"]);
    if (role === "farmer") rows.push(["Verification", verifySummary(), "verify"]);
    if (!linked) rows.push(["Password", "•".repeat(Math.min(12, document.getElementById("su-password").value.length)), "password"]);
    document.getElementById("su-review").innerHTML = rows.map(function (r) {
      return "<div><dt>" + r[0] + "</dt><dd>" + escapeHtml(r[1]) + "</dd>" +
        (r[2] ? '<button class="text-btn" type="button" data-goto="' + r[2] + '" aria-label="Edit ' + r[0].toLowerCase() + '">Edit</button>' : "<span></span>") + "</div>";
    }).join("");
  }

  /** The checks for one step: [[fieldId, error or ""], …] */
  function stepChecks(step) {
    const checks = [];
    if (step === "name") {
      const name = value("su-name");
      checks.push(["su-name", !name ? "Please enter your full name." : name.length < 3 ? "Your name must be at least 3 characters." :
        !/^[\p{L}' .-]+$/u.test(name) ? "Use letters only (spaces, hyphens and apostrophes are fine)." : ""]);
    } else if (step === "contact") {
      if (!linked) {
        const email = value("su-email");
        checks.push(["su-email", !email ? "Please enter your email address." : !EMAIL_PATTERN.test(email) ? "Enter a valid email, for example name@example.com." :
          findUserByEmail(email) ? "An account with this email already exists. Log in instead." : ""]);
      }
      checks.push(["su-phone", phoneError(value("su-phone"))]);
    } else if (step === "details") {
      if (role === "farmer") {
        checks.push(["su-farm", value("su-farm").length < 3 ? "Please enter your farm name (at least 3 characters)." : ""]);
        checks.push(["su-farm-area", value("su-farm-area") ? "" : "Please choose where you farm."]);
      } else if (role === "retailer") {
        checks.push(["su-stall", value("su-stall").length < 3 ? "Please enter your stall name (at least 3 characters)." : ""]);
        checks.push(["su-stall-area", value("su-stall-area") ? "" : "Please choose where your stall is."]);
      } else {
        checks.push(["su-hub", value("su-hub") ? "" : "Please choose your nearest pickup hub."]);
      }
    } else if (step === "password") {
      const password = document.getElementById("su-password").value;
      const confirm = document.getElementById("su-confirm").value;
      checks.push(["su-password", passwordError(password)]);
      checks.push(["su-confirm", !confirm ? "Please type your password again." : confirm !== password ? "The passwords don't match." : ""]);
    }
    return checks;
  }

  /* ---------- Farm verification (step 5 for farmers) ---------- */
  function checkedValue(name) {
    const el = form.querySelector('input[name="' + name + '"]:checked');
    return el ? el.value : "";
  }

  /** Every eligibility check for what the farmer has filled in so far. */
  function verifyChecks() {
    const checks = documentChecks(readDocuments(form, "vf"));
    return checkedValue("verifyPay") === "now" ? checks.concat(paymentChecks(readPayment(form, "vf", VERIFICATION_FEE))) : checks;
  }

  function showEligibility() {
    document.getElementById("vf-eligibility").innerHTML = checkedValue("verifyChoice") === "yes" ? eligibilityHTML(verifyChecks(), "Eligibility check") : "";
  }

  function verifySummary() {
    const choice = checkedValue("verifyChoice");
    if (choice !== "yes") return "Not now (you can verify later)";
    const docs = documentChecks(readDocuments(form, "vf")).filter(function (c) { return c.ok && !c.skipped; }).length;
    return (checkedValue("verifyPay") === "now" ? "Paying " + formatPrice(VERIFICATION_FEE) + " now" : "Payment details by message") +
      " · " + docs + (docs === 1 ? " document" : " documents");
  }

  function validateVerify(focus) {
    const choice = checkedValue("verifyChoice");
    document.getElementById("vf-choice-error").textContent = choice ? "" : "Choose Yes or Not now.";
    if (!choice) {
      if (focus) document.getElementById("vf-yes").focus();
      return false;
    }
    if (choice === "no") return true;
    let firstBad = null;
    const pay = checkedValue("verifyPay");
    verifyChecks().forEach(function (c) {
      if (c.skipped) return;
      const id = "vf-" + c.field;
      setError(id, c.ok ? "" : c.text + ".");
      if (!c.ok && !firstBad) firstBad = id;
    });
    document.getElementById("vf-pay-error").textContent = pay ? "" : "Choose how you want to pay.";
    if (!pay && !firstBad) firstBad = "vf-pay-now";
    showEligibility();
    if (firstBad && focus) document.getElementById(firstBad).focus();
    return !firstBad;
  }

  if (verifyStep) {
    const onVerifyInput = function (event) {
      const t = event.target;
      if (t.name === "verifyChoice") {
        document.getElementById("vf-details").hidden = t.value !== "yes";
        document.getElementById("vf-choice-error").textContent = "";
      }
      if (t.name === "verifyPay") {
        document.getElementById("vf-pay-fields").hidden = t.value !== "now";
        document.getElementById("vf-pay-error").textContent = "";
      }
      if (t.id && t.getAttribute("aria-invalid") === "true") setError(t.id, "");
      showEligibility();
    };
    verifyStep.addEventListener("change", onVerifyInput);
    verifyStep.addEventListener("input", onVerifyInput);
  }

  /** Check one step and show its errors. Returns true when it's complete. */
  function validateStep(step, focus) {
    if (step === "verify") return validateVerify(focus);
    let firstBad = null;
    stepChecks(step).forEach(function (c) {
      if (!setError(c[0], c[1]) && !firstBad) firstBad = c[0];
    });
    if (step === "review") {
      const ok = document.getElementById("su-terms").checked;
      document.getElementById("su-terms-error").textContent = ok ? "" : "Please accept the member terms to continue.";
      if (!ok) firstBad = "su-terms";
    }
    if (firstBad && focus) document.getElementById(firstBad).focus();
    return !firstBad;
  }

  // Continue = check this step, then the next one. The last step creates the account.
  form.addEventListener("submit", function (event) {
    event.preventDefault();
    hideAlert("signup-alert");
    const list = steps();
    if (!validateStep(list[stepIndex], true)) return;
    if (stepIndex < list.length - 1) {
      showStep(stepIndex + 1, true);
      return;
    }
    for (let i = 0; i < list.length; i++) {
      if (!validateStep(list[i], false)) {
        showStep(i, false);
        validateStep(list[i], true);
        return;
      }
    }
    createAccount();
  });

  document.getElementById("su-back").addEventListener("click", function () {
    showStep(stepIndex - 1, true);
  });

  /** Show a server error on the step it belongs to. */
  function failOn(step, fieldId, message) {
    goToStep(step, false);
    setError(fieldId, message);
    document.getElementById(fieldId).focus();
  }

  /* ---------- Opening an account ---------- */

  /** Start the session, then the logo splash and the next page. */
  function enter(user, remember, welcome, flash, to) {
    startSession(user, remember);
    if (welcome) writeStorage(sessionStorage, "fg-welcome", welcome);
    goWithSplash(flash || (welcome === "new"
      ? "Setting up your " + ROLE_INFO[user.role].label.toLowerCase() + " account…"
      : "Welcome back, " + firstNameOf(user.name) + "…"), to || next || (welcome === "new" && user.role !== "buyer" ? "dashboard.html" : "index.html"));
  }

  /** On the Log in tab, the account must be of the chosen kind. */
  function roleMatches(user) {
    if (user.role === role) return true;
    const kind = ROLE_INFO[user.role].label.toLowerCase();
    showAlert("login-alert", "This email belongs to a <strong>" + kind + "</strong> account. " +
      '<button class="text-btn" type="button" data-switch-role="' + user.role + '">Log in as a ' + kind + "</button>");
    return false;
  }

  function showBadLogin() {
    showAlert("login-alert", "That email and password don't match an account" + (useSupabase ? "" : " on this device") +
      ". Check them and try again, or <button class=\"text-btn\" type=\"button\" data-switch-inline=\"signup\">create a free account</button>.");
  }

  /**
   * The FarmGate profile of a Supabase user: linked already, made in this
   * browser with the same email, or rebuilt from the copy on their account
   * (signed up on another device).
   */
  function profileFor(authUser) {
    const known = findUserByAuthId(authUser.uid) || findUserByEmail(authUser.email);
    if (known) {
      const user = linkAuthAccount(known.id, authUser) || known;
      if (!authUser.profile) auth.saveProfile(authUser.uid, cloudProfileOf(user)).catch(noop);
      return user;
    }
    const cloud = authUser.profile;
    if (!cloud || !ROLE_INFO[cloud.role] || (cloud.role !== "buyer" && !(cloud.business && cloud.business.name))) return null;
    const result = signUp({
      role: cloud.role,
      name: cloud.name || authUser.name || authUser.email.split("@")[0],
      email: authUser.email,
      phone: cloud.phone || "",
      hub: cloud.hub,
      business: cloud.business,
      avatar: cloud.avatar || authUser.photo,
      createdAt: cloud.createdAt,
      auth: authUser
    });
    return result.user || null;
  }

  /**
   * Supabase has confirmed who this is: open their account, or ask for the
   * details a new FarmGate account still needs.
   * @returns {string} "leaving" when the page moves on, otherwise "stay"
   */
  function openAccount(authUser, remember, via) {
    const profile = profileFor(authUser);
    if (!profile) {
      startLinking(authUser, remember);
      return "stay";
    }
    if (via === "password" && !roleMatches(profile)) {
      auth.signOut();
      return "stay";
    }
    enter(profile, remember, "back");
    return "leaving";
  }

  /* ---------- "Verify your email" and "Email verified · Welcome" ---------- */

  /**
   * "Check your email": ask the member to click the link we emailed them.
   * kind: "signup" (new email account), "moved" (account upgraded to Supabase)
   * or "google" (the "Was this you?" email after Continue with Google).
   */
  function showConfirm(email, kind, name) {
    confirmKind = kind;
    const to = '<strong id="confirm-email">' + escapeHtml(email) + "</strong>";
    const google = kind === "google";
    document.getElementById("confirm-title").textContent = google ? "Check your email" : "Verify your email";
    document.getElementById("confirm-lead").innerHTML = google
      ? "Hi " + escapeHtml(firstNameOf(name || email.split("@")[0])) + ", to keep your account safe we&rsquo;ve sent a message to " + to +
        ". Open it and tap <strong>Yes, it&rsquo;s me</strong> to continue to FarmGate."
      : kind === "moved"
        ? "We&rsquo;ve upgraded your account to our secure sign-in. We sent a verification link to " + to + ". Click it to verify your email and log in."
        : "We&rsquo;ve sent a verification link to " + to + ". Click the link in the email to verify your account, and you&rsquo;ll be signed in.";
    document.getElementById("confirm-steps").innerHTML = google
      ? "<li>Open <strong>Gmail</strong> and find the email from <strong>FarmGate Market</strong></li><li>Tap <strong>Yes, it&rsquo;s me &mdash; verify</strong></li><li>You come back here, signed in. Welcome to FarmGate!</li>"
      : "<li>Open the email from <strong>FarmGate Market</strong></li><li>Click <strong>Verify my email</strong></li><li>You&rsquo;re in &mdash; welcome to FarmGate!</li>";
    document.getElementById("confirm-switch").innerHTML = google
      ? 'Not you? <button type="button" data-leave-message="login">Use another account</button>'
      : 'Already verified? <button type="button" data-leave-message="login">Log in</button>';
    hideAlert("confirm-alert");
    showView("confirm");
    document.getElementById("confirm-title").focus();
  }

  /* ---------- "Was this you?" email after Continue with Google ---------- */

  /** Is this member waiting for the "Was this you?" email on this device? */
  function pendingFor(uid) {
    try {
      const pending = JSON.parse(readStorage(localStorage, PENDING_KEY));
      return Boolean(pending && pending.uid === uid);
    } catch (e) {
      return false;
    }
  }

  function needsEmailCheck(authUser) {
    if (authUser.providers.indexOf("google") === -1) return false;
    return GOOGLE_EMAIL_CHECK === "every-time" || (GOOGLE_EMAIL_CHECK === "first-time" && !authUser.emailChecked);
  }

  /** Back from Google: email a one-time link and show "Check your email". */
  function startGoogleCheck(authUser, remember) {
    writeStorage(localStorage, PENDING_KEY, JSON.stringify({ uid: authUser.uid, role: role, next: next, remember: remember }));
    showConfirm(authUser.email, "google", authUser.name);
    const btn = document.getElementById("confirm-resend");
    setBusy(btn, true, "Sending the email…");
    auth.sendVerifyLink(authUser.email, RETURN_URL).catch(function (error) {
      showAlert("confirm-alert", escapeHtml(auth.messageFor(error)) + " Use <strong>Send the email again</strong> to retry.");
    }).then(function () {
      setBusy(btn, false);
    });
  }

  /** They clicked "Yes, it's me" in the email: welcome them in. */
  function finishGoogleCheck(authUser) {
    let pending = null;
    try { pending = JSON.parse(readStorage(localStorage, PENDING_KEY)); } catch (e) { pending = null; }
    writeStorage(localStorage, PENDING_KEY, null);
    if (pending && pending.uid === authUser.uid) {
      if (ROLE_INFO[pending.role]) setRole(pending.role);
      next = safeNext(pending.next) || next;
    }
    const remember = pending && pending.uid === authUser.uid ? pending.remember !== false : true;
    const known = findUserByAuthId(authUser.uid) || findUserByEmail(authUser.email);
    // Save "email checked" on the account (wait at most 2.5 seconds)
    const saved = auth.markEmailChecked().catch(noop);
    const atMost = new Promise(function (resolve) { setTimeout(resolve, 2500); });
    Promise.race([saved, atMost]).then(function () {
      const profile = profileFor(authUser);
      if (!profile) {
        startLinking(authUser, remember);
        showAlert("signup-alert", "<strong>Email verified. Welcome to FarmGate, " + escapeHtml(firstNameOf(authUser.name || authUser.email)) +
          "!</strong> Finish your account in " + steps().length + " quick steps.", "success");
        return;
      }
      if (known) enter(profile, remember, "back");
      else showVerified(profile); // account from another device, first time here
    });
  }

  /** The verification link worked: sign them in and say welcome. */
  function showVerified(profile) {
    writeStorage(localStorage, NEW_KEY, null);
    startSession(profile, true);
    const info = ROLE_INFO[profile.role];
    const promo = PROMOS[profile.role];
    const first = firstNameOf(profile.name);
    document.getElementById("verified-name").textContent = first;
    document.getElementById("verified-lead").textContent = "Your email is verified and your " + info.label.toLowerCase() + " account is ready.";
    document.getElementById("verified-promo").innerHTML = '<span class="auth-promo-badge">' + promo.badge + "</span><div><strong>" + promo.title + "</strong><span>" + promo.text + "</span></div>";
    document.getElementById("verified-go-label").textContent = "Open " + info.dashboard;
    document.getElementById("verified-go").onclick = function () { goWithSplash("Opening " + info.dashboard + "…", "dashboard.html"); };
    const shop = document.getElementById("verified-shop");
    shop.textContent = profile.role === "farmer" ? "Browse the marketplace" : "Start shopping";
    shop.onclick = function () { goWithSplash("Welcome to FarmGate, " + first + "…", "shop.html"); };
    showView("verified");
    document.getElementById("verified-title").focus();
  }

  /* ---------- Coming back from Google or an email link ---------- */
  function startSupabase() {
    auth.preload();
    document.getElementById("auth-secure").hidden = false;
    if (comingBack) showView("wait");

    const arrival = tokenHash ? auth.verifyEmailLink(tokenHash, linkType) : auth.currentSession();
    arrival.then(function (session) {
      cleanUrl();
      if (urlError) {
        showView(null);
        const cancelled = urlErrorCode === "access_denied";
        const known = auth.messageFor({ code: urlErrorCode });
        showAlert(mode + "-alert", cancelled ? "Google sign-in was cancelled. You can try again, or use your email and password."
          : escapeHtml(known.indexOf("Something went wrong") === 0 ? urlError : known), cancelled ? "info" : "error");
        return;
      }
      if (session && session.recovery) {
        startReset(session.user);
        return;
      }
      if (!comingBack) return; // a sign-in from another visit is ignored until they choose to log in
      if (!session) {
        showView(null);
        setMode("login");
        showAlert("login-alert", back && back.via === "google"
          ? "Google sign-in didn't finish. Please try again."
          : "<strong>Almost there.</strong> This link was opened in a different browser, so please log in to continue. If you were resetting your password, choose “Forgot password?” again.", back && back.via === "google" ? "error" : "info");
        return;
      }
      const viaGoogle = session.user.providers.indexOf("google") !== -1;
      const fromGoogleButton = Boolean(back && back.via === "google") && !tokenHash;
      // They tapped "Yes, it's me" in the email: FarmGate's link (token_hash)
      // or Supabase's default link (?code=, same browser)
      if (viaGoogle && !fromGoogleButton && (tokenHash || pendingFor(session.user.uid))) {
        finishGoogleCheck(session.user);
        return;
      }
      // Back from Google: send the "Was this you?" email first
      if (fromGoogleButton && viaGoogle && needsEmailCheck(session.user)) {
        startGoogleCheck(session.user, auth.remembers());
        return;
      }
      // The verification link from the welcome email: say welcome
      if (tokenHash || readStorage(localStorage, NEW_KEY) === session.user.uid) {
        const profile = profileFor(session.user);
        if (profile) showVerified(profile);
        else startLinking(session.user, true);
        return;
      }
      if (openAccount(session.user, auth.remembers(), "link") === "stay") showView(null);
    }).catch(function (error) {
      cleanUrl();
      if (!comingBack) return;
      showView(null);
      setMode("login");
      if (tokenHash) {
        showAlert("login-alert", "<strong>This link has expired or was already used.</strong> If you've verified your email already, just log in. If not, log in and we'll offer to send a new link.");
      } else {
        showAlert("login-alert", escapeHtml(auth.messageFor(error)));
      }
    });
  }

  /* ---------- Continue with Google ---------- */
  document.querySelectorAll("[data-google]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      const alertId = mode + "-alert";
      hideAlert(alertId);
      if (!useSupabase) {
        const reason = auth ? auth.unavailableReason() : "not-configured";
        showAlert(alertId, escapeHtml(auth ? auth.messageFor({ code: reason }) : "Google sign-in isn't available right now."), "info");
        return;
      }
      const remember = mode === "login" ? document.getElementById("login-remember").checked : true;
      writeStorage(sessionStorage, RETURN_KEY, JSON.stringify({ role: role, next: next, mode: mode, via: "google" }));
      setBusy(btn, true, "Opening Google…");
      // The page now leaves for Google's account chooser and comes back here
      auth.signInWithGoogle(remember, RETURN_URL).catch(function (error) {
        writeStorage(sessionStorage, RETURN_KEY, null);
        setBusy(btn, false);
        showAlert(alertId, escapeHtml(auth.messageFor(error)));
      });
    });
  });

  /* ---------- Finish your account (signed in with Google, no profile yet) ---------- */
  function startLinking(authUser, remember) {
    linked = authUser;
    linkedRemember = remember;
    card.classList.add("is-linking");
    hideAlert("login-alert");
    hideAlert("signup-alert");
    const viaGoogle = authUser.providers.indexOf("google") !== -1;
    document.getElementById("auth-linked-avatar").innerHTML = authUser.photo
      ? '<img src="' + escapeHtml(authUser.photo) + '" alt="" width="48" height="48" referrerpolicy="no-referrer">'
      : escapeHtml(initialsOf(authUser.name || authUser.email));
    document.getElementById("auth-linked-via").textContent = viaGoogle ? "Signed in with Google" : "Email verified";
    document.getElementById("auth-linked-name").textContent = authUser.name || "Welcome to FarmGate";
    document.getElementById("auth-linked-email").textContent = authUser.email;
    document.getElementById("signup-title").textContent = "Finish setting up your account";
    const nameInput = document.getElementById("su-name");
    if (!nameInput.value) nameInput.value = authUser.name || "";
    stepIndex = 0;
    showView(null);
    setMode("signup");
    document.getElementById("su-step-title").focus();
  }

  function stopLinking() {
    linked = null;
    stepIndex = 0;
    card.classList.remove("is-linking");
    document.getElementById("signup-title").textContent = "Create your account";
    if (auth) auth.signOut();
    setMode("login", true);
  }
  document.getElementById("auth-linked-cancel").addEventListener("click", stopLinking);

  /* ---------- Log in ---------- */
  document.getElementById("login-form").addEventListener("submit", function (event) {
    event.preventDefault();
    hideAlert("login-alert");
    const email = value("login-email");
    const password = document.getElementById("login-password").value;
    const okEmail = setError("login-email", !email ? "Please enter your email address." : !EMAIL_PATTERN.test(email) ? "Enter a valid email, for example name@example.com." : "");
    const okPassword = setError("login-password", password ? "" : "Please enter your password.");
    if (!okEmail) return document.getElementById("login-email").focus();
    if (!okPassword) return document.getElementById("login-password").focus();
    const remember = document.getElementById("login-remember").checked;

    if (!useSupabase) {
      const result = logIn(email, password);
      if (result.error) return showBadLogin();
      if (roleMatches(result.user)) enter(result.user, remember, "back");
      return;
    }

    const btn = document.getElementById("login-submit");
    setBusy(btn, true, "Logging in…");
    auth.signInWithEmail(email, password, remember)
      .then(function (authUser) { return openAccount(authUser, remember, "password"); })
      .catch(function (error) {
        // Every member verifies their email before their first log-in
        if (error.code === "email_not_confirmed") {
          showAlert("login-alert", "<strong>Please verify your email first.</strong> Click the link we sent to " + escapeHtml(email) +
            ' when you signed up. <button class="text-btn" type="button" data-resend="' + escapeHtml(email) + '">Send the link again</button>', "info");
          return "stay";
        }
        if (auth.isBadLogin(error)) return moveToSupabase(email, password, remember);
        if (auth.isOffline(error)) return offlineLogIn(email, password, remember, error);
        showAlert("login-alert", escapeHtml(auth.messageFor(error)));
        return "stay";
      })
      .then(idleUnlessLeaving(btn));
  });

  /**
   * Supabase doesn't know this email and password. If they match an account
   * saved in this browser before Supabase was switched on, move that account
   * to Supabase with the same password so it works on every device.
   */
  function moveToSupabase(email, password, remember) {
    const local = logIn(email, password);
    if (local.error) {
      showBadLogin();
      return "stay";
    }
    if (!roleMatches(local.user)) return "stay";
    return auth.createAccount(email, password, local.user.name, cloudProfileOf(local.user), RETURN_URL).then(function (result) {
      const user = linkAuthAccount(local.user.id, result.user) || local.user;
      // The project asks every member to verify their email first
      if (result.confirmEmail) {
        showConfirm(email, "moved");
        return "stay";
      }
      enter(user, remember, "back");
      return "leaving";
    }).catch(function (error) {
      if (auth.isOffline(error)) return offlineLogIn(email, password, remember, error);
      // Already in Supabase with another password: this one is wrong
      if (error.code === "user_already_exists" || error.code === "email_exists") showBadLogin();
      else showAlert("login-alert", escapeHtml(auth.messageFor(error)));
      return "stay";
    });
  }

  /** Supabase can't be reached: accounts saved in this browser still open. */
  function offlineLogIn(email, password, remember, error) {
    const local = logIn(email, password);
    if (local.error) {
      showAlert("login-alert", escapeHtml(auth.messageFor(error)));
      return "stay";
    }
    if (!roleMatches(local.user)) return "stay";
    enter(local.user, remember, "back");
    return "leaving";
  }

  /** Send the verification email (or the "Was this you?" email) again. */
  function resend(email, alertId, btn, kind) {
    if (btn) setBusy(btn, true, "Sending…");
    const sending = kind === "google" ? auth.sendVerifyLink(email, RETURN_URL) : auth.resendConfirmation(email, RETURN_URL);
    sending.then(function () {
      showAlert(alertId, "<strong>Sent.</strong> A new verification link is on its way to " + escapeHtml(email) + ". It can take a minute and may land in spam.", "success");
    }).catch(function (error) {
      showAlert(alertId, escapeHtml(auth.messageFor(error)));
    }).then(function () {
      if (btn && btn.isConnected) setBusy(btn, false);
    });
  }

  card.addEventListener("click", function (event) {
    const roleBtn = event.target.closest("[data-switch-role]");
    const modeBtn = event.target.closest("[data-switch-inline]");
    const resendBtn = event.target.closest("[data-resend]");
    const leaveBtn = event.target.closest("[data-leave-message]");
    const gotoBtn = event.target.closest("[data-goto]");
    if (roleBtn) {
      setRole(roleBtn.dataset.switchRole);
      document.getElementById("login-form").requestSubmit();
    }
    if (modeBtn) setMode(modeBtn.dataset.switchInline, true);
    if (resendBtn) resend(resendBtn.dataset.resend, "login-alert", resendBtn);
    if (leaveBtn) {
      showView(null);
      setMode(leaveBtn.dataset.leaveMessage, true);
    }
    if (gotoBtn) goToStep(gotoBtn.dataset.goto, true);
  });

  /* ---------- Forgot password ---------- */
  document.getElementById("forgot-btn").addEventListener("click", function () {
    const btn = this;
    const help = document.getElementById("forgot-help");
    const email = value("login-email");
    const local = email ? findUserByEmail(email) : null;
    // Without Supabase, or for an account only saved in this browser, the team helps
    if (!useSupabase || (local && !usesSupabase(local))) {
      help.hidden = !help.hidden;
      btn.setAttribute("aria-expanded", String(!help.hidden));
      return;
    }
    hideAlert("login-alert");
    help.hidden = true;
    if (!EMAIL_PATTERN.test(email)) {
      setError("login-email", "Enter your email address, then choose “Forgot password?” again.");
      document.getElementById("login-email").focus();
      return;
    }
    setBusy(btn, true, "Sending link…");
    auth.sendPasswordReset(email, RETURN_URL).then(function () {
      showAlert("login-alert", "<strong>Check your inbox.</strong> If " + escapeHtml(email) +
        " has a FarmGate account, we've sent it a link to choose a new password. It can take a minute and may land in spam.", "success");
    }).catch(function (error) {
      showAlert("login-alert", escapeHtml(auth.messageFor(error)));
    }).then(function () {
      setBusy(btn, false);
    });
  });

  /* ---------- Choose a new password (after the reset link) ---------- */
  let resetUser = null;

  function startReset(authUser) {
    resetUser = authUser;
    document.getElementById("reset-email").textContent = authUser.email;
    showView("reset");
    document.getElementById("rs-password").focus();
  }

  document.getElementById("reset-form").addEventListener("submit", function (event) {
    event.preventDefault();
    hideAlert("reset-alert");
    const password = document.getElementById("rs-password").value;
    const confirm = document.getElementById("rs-confirm").value;
    const okPassword = setError("rs-password", passwordError(password));
    const okConfirm = setError("rs-confirm", !confirm ? "Please type your new password again." : confirm !== password ? "The passwords don't match." : "");
    if (!okPassword) return document.getElementById("rs-password").focus();
    if (!okConfirm) return document.getElementById("rs-confirm").focus();

    const btn = document.getElementById("reset-submit");
    setBusy(btn, true, "Saving…");
    auth.setNewPassword(password).then(function (authUser) {
      const profile = profileFor(authUser || resetUser);
      if (!profile) {
        startLinking(authUser || resetUser, true);
        return "stay";
      }
      enter(profile, true, "back", "Password updated. Welcome back, " + firstNameOf(profile.name) + "…");
      return "leaving";
    }).catch(function (error) {
      if (error.code === "same_password" || error.code === "weak_password") setError("rs-password", auth.messageFor(error));
      else showAlert("reset-alert", escapeHtml(auth.messageFor(error)));
      return "stay";
    }).then(idleUnlessLeaving(btn));
  });

  /* ---------- Create the account (after the last step) ---------- */
  function createAccount() {
    const name = value("su-name");
    const email = linked ? linked.email : value("su-email");
    const phone = value("su-phone");
    const password = document.getElementById("su-password").value;

    let business = null;
    let hub = value("su-hub");
    if (role === "farmer" || role === "retailer") {
      const area = role === "farmer" ? value("su-farm-area") : value("su-stall-area");
      const covers = COVER_CHOICES[role];
      business = {
        name: role === "farmer" ? value("su-farm") : value("su-stall"),
        area: area,
        cover: covers[Math.floor(Math.random() * covers.length)]
      };
      if (role === "retailer") {
        business.stallType = value("su-stall-type");
        business.hours = { days: MON_TO_SAT, open: "07:00", close: "18:00" };
        business.payment = ["Cash", "Mobile money"];
      }
      hub = nearestHub(areaPosition(area, email)).key;
    }
    // Farm verification: documents checked here; paid and eligible → verified
    if (role === "farmer" && checkedValue("verifyChoice") === "yes") {
      business.verification = makeVerification(readDocuments(form, "vf"),
        checkedValue("verifyPay") === "now" ? readPayment(form, "vf", VERIFICATION_FEE) : null);
    }

    const details = { role: role, name: name, email: email, phone: phone, hub: hub, business: business };
    const btn = document.getElementById("signup-submit");

    // Signed in with Google already: save the profile here and on the account
    if (linked) {
      details.auth = linked;
      const result = signUp(details);
      if (result.error) return finishSignUp(result);
      setBusy(btn, true, "Saving your account…");
      const saved = auth.saveProfile(linked.uid, cloudProfileOf(result.user)).catch(noop);
      const atMost = new Promise(function (resolve) { setTimeout(resolve, 2500); });
      Promise.race([saved, atMost]).then(function () {
        finishSignUp(result, linkedRemember, linked.providers.indexOf("google") !== -1 ? "Google" : "Email");
      });
      return;
    }
    if (!useSupabase) {
      details.password = password;
      finishSignUp(signUp(details), true, "Email (saved in this browser)");
      return;
    }

    setBusy(btn, true, "Creating your account…");
    const cloudProfile = cloudProfileOf(Object.assign({ avatar: null, createdAt: new Date().toISOString() }, details));
    auth.createAccount(email, password, name, cloudProfile, RETURN_URL)
      .then(function (created) {
        details.auth = created.user;
        const result = signUp(details);
        if (result.error || !created.confirmEmail) return finishSignUp(result, true, "Email");
        // Verify the email first: the link in the welcome email brings them back here
        writeStorage(localStorage, NEW_KEY, created.user.uid);
        notifyTeam(result.user, "Email (waiting for verification)");
        showConfirm(email, "signup");
        return "stay";
      })
      .catch(function (error) {
        const code = error.code;
        if (code === "user_already_exists" || code === "email_exists" || code === "email_address_invalid") failOn("contact", "su-email", auth.messageFor(error));
        else if (code === "weak_password") failOn("password", "su-password", auth.messageFor(error));
        else showAlert("signup-alert", escapeHtml(auth.messageFor(error)));
        return "stay";
      })
      .then(idleUnlessLeaving(btn));
  }

  document.getElementById("confirm-resend").addEventListener("click", function () {
    resend(document.getElementById("confirm-email").textContent, "confirm-alert", this, confirmKind);
  });

  /** Let the FarmGate team know about a new member (skipped when offline). */
  function notifyTeam(user, method) {
    if (user.business && user.business.verification && typeof saveVerification === "function") saveVerification(user, user.business.verification);
    sendToInbox("New " + ROLE_INFO[user.role].label.toLowerCase() + " account: " + user.name, {
      "Name": user.name, "Email": user.email, "Phone": user.phone, "Role": ROLE_INFO[user.role].label,
      "Business": user.business ? user.business.name + " (" + user.business.area + ")" : "—",
      "Pickup hub": hubName(user.hub),
      "Signed up with": method
    }).catch(noop);
  }

  /** After saving a new profile: tell the team, then open the account. */
  function finishSignUp(result, remember, method) {
    const btn = document.getElementById("signup-submit");
    if (result.error === "email-taken") {
      setBusy(btn, false);
      failOn("contact", "su-email", "An account with this email already exists. Log in instead.");
      return "stay";
    }
    if (result.error) {
      setBusy(btn, false);
      showAlert("signup-alert", "Your browser couldn't save the account (storage is full or blocked). Please allow site storage and try again.");
      return "stay";
    }
    notifyTeam(result.user, method);
    enter(result.user, remember, "new");
    return "leaving";
  }

  /** Only allow going on to a page of this site after logging in. */
  function safeNext(url) {
    return url && /^[a-z0-9-]+\.html([?#][^\s]*)?$/i.test(url) ? url : null;
  }

  setRole(role);
  setMode(mode);
  if (useSupabase) startSupabase();
})();
