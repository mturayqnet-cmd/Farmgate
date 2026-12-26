/* ==========================================================================
   FarmGate Market — form-validation.js  (Contact page)
   Custom client-side validation for the registration / contact form.
   - Checks every field with our own rules (not just HTML5 "required")
   - Shows a message under each field and highlights it
   - Validates live once a field has been visited
   - Error summary with links to each problem field
   - Character counter for the message
   - Pre-selects the role from links such as contact.html?role=farmer, and
     fills in a signed-in member's details
   - Sends the message to the FarmGate inbox (js/account.js), or opens the
     visitor's email app when the mail service can't be reached
   Depends on: account.js (sendToInbox, inboxMailto, currentUser),
   main.js (EMAIL_PATTERN, showToast)
   ========================================================================== */

"use strict";

document.addEventListener("DOMContentLoaded", function () {
  const form = document.getElementById("contact-form");
  if (!form) return;

  const summary = document.getElementById("form-summary");
  const success = document.getElementById("form-success");
  const message = document.getElementById("message");
  const charCount = document.getElementById("char-count");
  const MAX_CHARS = 500;
  const MIN_CHARS = 20;

  /* ---------- Validation rules ----------
     Each rule returns an error message, or "" when the value is valid. */
  const rules = {
    role: function () {
      return form.querySelector("input[name='role']:checked") ? "" : "Please tell us if you are a farmer, buyer or street retailer.";
    },
    fullname: function (value) {
      if (!value) return "Please enter your full name.";
      if (value.length < 3) return "Your name must be at least 3 characters.";
      if (!/^[A-Za-zÀ-ÖØ-öø-ÿ' .-]+$/.test(value)) return "Use letters only (spaces, hyphens and apostrophes are fine).";
      return "";
    },
    email: function (value) {
      if (!value) return "Please enter your email address.";
      if (!EMAIL_PATTERN.test(value)) return "Enter a valid email, for example name@example.com.";
      return "";
    },
    phone: function (value) {
      if (!value) return "Please enter your phone number.";
      if (!/^\+?[\d\s()-]+$/.test(value)) return "Use numbers only (you can start with +).";
      const digits = value.replace(/\D/g, "");
      const local = /^0\d{8}$/.test(digits);          // 088 170 277
      const national = /^232\d{8}$/.test(digits);     // +232 88 170 277
      const abroad = value.trim().charAt(0) === "+" && digits.length >= 10 && digits.length <= 15;
      if (!local && !national && !abroad) return "Enter a Sierra Leone number like 088 170 277 or +232 88 170 277.";
      return "";
    },
    hub: function (value) {
      return value ? "" : "Please choose your nearest pickup hub.";
    },
    subject: function (value) {
      return value ? "" : "Please choose a subject.";
    },
    message: function (value) {
      if (!value) return "Please write a message.";
      if (value.length < MIN_CHARS) return "Message is too short: " + (MIN_CHARS - value.length) + " more characters needed.";
      if (value.length > MAX_CHARS) return "Message is too long: please remove " + (value.length - MAX_CHARS) + " characters.";
      return "";
    },
    terms: function () {
      return document.getElementById("terms").checked ? "" : "You must accept the terms to continue.";
    }
  };

  const labels = {
    role: "I am a", fullname: "Full name", email: "Email address", phone: "Phone number",
    hub: "Pickup hub", subject: "Subject", message: "Message", terms: "Terms"
  };

  /** The element we highlight and focus for a field name. */
  function fieldElement(name) {
    return name === "role" ? document.getElementById("role-farmer") : document.getElementById(name);
  }

  /**
   * Validate one field and update its message and styling.
   * @returns {string} the error message ("" if valid)
   */
  function validateField(name) {
    const el = fieldElement(name);
    const value = el.type === "checkbox" || el.type === "radio" ? "" : el.value.trim();
    const error = rules[name](value);
    const group = name === "role" ? document.getElementById("role-group") : el.closest(".form-group");
    const errorEl = document.getElementById(name + "-error");

    errorEl.textContent = error;
    group.classList.toggle("has-error", Boolean(error));
    group.classList.toggle("is-valid", !error && name !== "terms" && name !== "role");

    if (name === "role") {
      form.querySelectorAll("input[name='role']").forEach(function (radio) {
        radio.setAttribute("aria-invalid", String(Boolean(error)));
      });
    } else if (error) {
      el.setAttribute("aria-invalid", "true");
    } else {
      el.removeAttribute("aria-invalid");
    }
    return error;
  }

  /* ---------- Live validation ----------
     Wait until the user leaves a field once, then re-check as they type. */
  const touched = new Set();

  ["fullname", "email", "phone", "message"].forEach(function (name) {
    const el = document.getElementById(name);
    el.addEventListener("blur", function () {
      if (el.value.trim() !== "") touched.add(name);
      if (touched.has(name)) validateField(name);
    });
    el.addEventListener("input", function () {
      if (touched.has(name)) validateField(name);
    });
  });

  ["hub", "subject", "terms"].forEach(function (name) {
    document.getElementById(name).addEventListener("change", function () { validateField(name); });
  });

  form.querySelectorAll("input[name='role']").forEach(function (radio) {
    radio.addEventListener("change", function () { validateField("role"); });
  });

  /* ---------- Character counter ---------- */
  function updateCount() {
    const length = message.value.length;
    charCount.textContent = length + " / " + MAX_CHARS;
    charCount.classList.toggle("is-over", length >= MAX_CHARS); // red at the limit
  }
  message.addEventListener("input", updateCount);

  /* ---------- Pre-select role from the URL (?role=farmer) ---------- */
  const role = new URLSearchParams(window.location.search).get("role");
  const roleInput = role && document.getElementById("role-" + role);
  if (roleInput) {
    roleInput.checked = true;
    document.getElementById("subject").value = "register";
  }

  /* ---------- Fill in a signed-in member's details ---------- */
  const member = currentUser();
  if (member) {
    document.getElementById("fullname").value = member.name;
    document.getElementById("email").value = member.email;
    document.getElementById("phone").value = member.phone;
    const memberRole = document.getElementById("role-" + member.role);
    if (memberRole && !roleInput) memberRole.checked = true;
    const hubValue = member.hub;
    if (document.querySelector("#hub option[value='" + hubValue + "']")) document.getElementById("hub").value = hubValue;
  }

  /** The visible text of the chosen option in a select. */
  function chosenText(id) {
    const select = document.getElementById(id);
    return select.options[select.selectedIndex] ? select.options[select.selectedIndex].text : "";
  }

  /* ---------- Submit ---------- */
  form.addEventListener("submit", function (event) {
    event.preventDefault();

    const errors = [];
    Object.keys(rules).forEach(function (name) {
      touched.add(name);
      const error = validateField(name);
      if (error) errors.push({ name: name, error: error });
    });

    if (errors.length) {
      // Build an error summary with links that jump to each field
      summary.innerHTML =
        "<p>Please fix " + errors.length + (errors.length === 1 ? " problem" : " problems") + " before sending:</p>" +
        '<ul style="margin-top:6px;padding-left:1.2rem">' +
        errors.map(function (e) {
          return '<li><a href="#' + fieldElement(e.name).id + '">' + labels[e.name] + ":</a> " + e.error + "</li>";
        }).join("") +
        "</ul>";
      summary.hidden = false;
      fieldElement(errors[0].name).focus();
      return;
    }

    // Everything is valid: send it to the FarmGate inbox
    summary.hidden = true;
    const name = document.getElementById("fullname").value.trim();
    const email = document.getElementById("email").value.trim();
    const roleLabel = form.querySelector("input[name='role']:checked").nextElementSibling.textContent.trim();
    const fields = {
      "Name": name,
      "Email": email,
      "Phone": document.getElementById("phone").value.trim(),
      "I am a": roleLabel,
      "Nearest hub": chosenText("hub"),
      "Subject": chosenText("subject"),
      "Message": message.value.trim()
    };
    const subjectLine = "FarmGate: " + chosenText("subject") + " from " + name;
    const button = form.querySelector("button[type='submit']");
    const buttonHTML = button.innerHTML;
    button.disabled = true;
    button.textContent = "Sending…";

    function showSuccess(viaEmailApp) {
      document.getElementById("success-name").textContent = name.split(" ")[0];
      document.getElementById("success-text").textContent = viaEmailApp
        ? "Your email app has opened with your message ready. Press Send to deliver it to the FarmGate team. We reply within one working day."
        : "Your message has been sent to the FarmGate team. We'll reply to " + email + " within one working day.";
      form.hidden = true;
      success.hidden = false;
      success.focus();
      button.disabled = false;
      button.innerHTML = buttonHTML;
    }

    sendToInbox(subjectLine, Object.assign({ _replyto: email }, fields))
      .then(function () {
        showSuccess(false);
        showToast("Message sent to FarmGate");
      })
      .catch(function () {
        window.location.href = inboxMailto(subjectLine, fields);
        showSuccess(true);
      });
  });

  // Clicking a summary link focuses the field (not just scrolls to it)
  summary.addEventListener("click", function (event) {
    const link = event.target.closest("a");
    if (!link) return;
    event.preventDefault();
    document.getElementById(link.getAttribute("href").slice(1)).focus();
  });

  /* ---------- Reset for another message ---------- */
  document.getElementById("send-another").addEventListener("click", function () {
    form.reset();
    touched.clear();
    form.querySelectorAll(".form-group").forEach(function (g) { g.classList.remove("has-error", "is-valid"); });
    form.querySelectorAll(".error-message").forEach(function (m) { m.textContent = ""; });
    form.querySelectorAll("[aria-invalid]").forEach(function (el) { el.removeAttribute("aria-invalid"); });
    updateCount();
    success.hidden = true;
    form.hidden = false;
    document.getElementById("role-farmer").focus();
  });

  updateCount();
});
