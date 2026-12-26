/* ==========================================================================
   FarmGate Market — calculator.js  (Street Retailers page)
   Bulk price & profit calculator. Validates numbers, applies the bulk
   price automatically and can add the order to the basket.
   Depends on: products.js, cart.js (addToCart)
   ========================================================================== */

"use strict";

document.addEventListener("DOMContentLoaded", function () {
  const form = document.getElementById("calc-form");
  if (!form) return;

  const productSelect = document.getElementById("calc-product");
  const qtyInput = document.getElementById("calc-qty");
  const sellInput = document.getElementById("calc-sell");
  const qtyError = document.getElementById("calc-qty-error");
  const sellError = document.getElementById("calc-sell-error");
  const note = document.getElementById("calc-note");
  const addBtn = document.getElementById("calc-add");

  const out = {
    unitLabel: document.getElementById("calc-unit"),
    unitPrice: document.getElementById("calc-unit-price"),
    cost: document.getElementById("calc-cost"),
    revenue: document.getElementById("calc-revenue"),
    profit: document.getElementById("calc-profit")
  };

  // Fill the product dropdown from the catalogue
  PRODUCTS.forEach(function (p) {
    const option = document.createElement("option");
    option.value = p.id;
    option.textContent = p.name + " (" + formatPrice(p.price) + " / " + p.unit + ")";
    productSelect.appendChild(option);
  });

  /** Suggest a street price ~35% above the retail price. */
  function suggestSellPrice() {
    const product = getProduct(productSelect.value);
    sellInput.value = Math.round(product.price * 1.35); // whole Leones
  }

  /** Show or clear a field error. Returns true when the field is valid. */
  function check(input, errorEl, message) {
    const group = input.closest(".form-group");
    if (message) {
      errorEl.textContent = message;
      input.setAttribute("aria-invalid", "true");
      group.classList.add("has-error");
      return false;
    }
    errorEl.textContent = "";
    input.removeAttribute("aria-invalid");
    group.classList.remove("has-error");
    return true;
  }

  function calculate() {
    const product = getProduct(productSelect.value);
    const qty = Number(qtyInput.value);
    const sell = Number(sellInput.value);
    out.unitLabel.textContent = product.unit;

    const qtyOk = check(qtyInput, qtyError,
      qtyInput.value === "" ? "Enter a quantity." :
      !Number.isInteger(qty) || qty < 1 ? "Quantity must be a whole number of 1 or more." :
      qty > 1000 ? "For orders over 1,000 please contact our bulk team." : "");

    const sellOk = check(sellInput, sellError,
      sellInput.value === "" ? "Enter your selling price." :
      isNaN(sell) || sell < 0 ? "Price can't be negative." : "");

    addBtn.disabled = !qtyOk;
    if (!qtyOk || !sellOk) {
      note.textContent = "Fix the highlighted field to see your estimate.";
      note.classList.remove("is-success");
      return;
    }

    const unit = unitPriceFor(product, qty);
    const cost = unit * qty;
    const revenue = sell * qty;
    const profit = revenue - cost;

    out.unitPrice.textContent = formatPrice(unit);
    out.cost.textContent = formatPrice(cost);
    out.revenue.textContent = formatPrice(revenue);
    out.profit.textContent = (profit < 0 ? "−" : "") + formatPrice(Math.abs(profit));

    if (qty >= product.bulkQty) {
      const saved = (product.price - product.bulkPrice) * qty;
      note.textContent = "Bulk price applied. You save " + formatPrice(saved) + " compared with retail.";
      note.classList.add("is-success");
    } else {
      const more = product.bulkQty - qty;
      note.textContent = "Buy " + more + " more " + product.unit + " to unlock the bulk price of " + formatPrice(product.bulkPrice) + ".";
      note.classList.remove("is-success");
    }
  }

  productSelect.addEventListener("change", function () {
    suggestSellPrice();
    calculate();
  });
  qtyInput.addEventListener("input", calculate);
  sellInput.addEventListener("input", calculate);
  form.addEventListener("submit", function (e) { e.preventDefault(); });

  addBtn.addEventListener("click", function () {
    const qty = Number(qtyInput.value);
    if (Number.isInteger(qty) && qty >= 1 && qty <= 1000) {
      addToCart(productSelect.value, qty);
    }
  });

  suggestSellPrice();
  calculate();
});
