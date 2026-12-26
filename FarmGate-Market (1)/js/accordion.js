/* ==========================================================================
   FarmGate Market — accordion.js  (FAQ page)
   1. Tabs: switch between question topics (click + arrow keys)
   2. Accordion: expand / collapse answers, one open at a time per group
   ========================================================================== */

"use strict";

document.addEventListener("DOMContentLoaded", function () {
  document.querySelectorAll("[data-tabs]").forEach(initTabs);
  document.querySelectorAll("[data-accordion]").forEach(initAccordion);
});

/* 1. TABS --------------------------------------------------------------- */
function initTabs(container) {
  const tabs = Array.from(container.querySelectorAll("[role='tab']"));

  function select(tab) {
    tabs.forEach(function (t) {
      const isActive = t === tab;
      t.setAttribute("aria-selected", String(isActive));
      t.tabIndex = isActive ? 0 : -1;
      document.getElementById(t.getAttribute("aria-controls")).hidden = !isActive;
    });
    tab.focus();
  }

  tabs.forEach(function (tab, index) {
    tab.addEventListener("click", function () { select(tab); });

    // Arrow keys move between tabs (WAI-ARIA tabs pattern)
    tab.addEventListener("keydown", function (event) {
      let next = null;
      if (event.key === "ArrowRight") next = tabs[(index + 1) % tabs.length];
      if (event.key === "ArrowLeft") next = tabs[(index - 1 + tabs.length) % tabs.length];
      if (event.key === "Home") next = tabs[0];
      if (event.key === "End") next = tabs[tabs.length - 1];
      if (next) {
        event.preventDefault();
        select(next);
      }
    });
  });
}

/* 2. ACCORDION ---------------------------------------------------------- */
function initAccordion(group) {
  const triggers = group.querySelectorAll(".accordion-trigger");

  function setOpen(trigger, isOpen) {
    trigger.setAttribute("aria-expanded", String(isOpen));
    document.getElementById(trigger.getAttribute("aria-controls"))
      .classList.toggle("is-open", isOpen);
  }

  triggers.forEach(function (trigger) {
    trigger.addEventListener("click", function () {
      const willOpen = trigger.getAttribute("aria-expanded") !== "true";
      // Close the others so only one answer is open at a time
      triggers.forEach(function (other) {
        if (other !== trigger) setOpen(other, false);
      });
      setOpen(trigger, willOpen);
    });
  });

  // Open the first question in each group by default
  if (triggers[0]) setOpen(triggers[0], true);
}
