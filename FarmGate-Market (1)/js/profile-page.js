/* ==========================================================================
   FarmGate Market — profile-page.js  (profile.html?id=…)
   Builds one farmer or street-retailer profile from js/profiles.js:
   1. Header: cover photo, avatar, badges, rating, follow + share
   2. About, food (marketplace products or the stall menu), location map,
      supply network (farm ↔ street), photo gallery
   3. Reviews: rating bars, filters, sorting, "helpful" votes, photos
   4. Write-a-review form with validation (saved in localStorage)
   5. Photo lightbox, sticky section tabs with scroll-spy
   It runs as soon as the deferred script loads, before main.js reveals
   elements on scroll. Depends on: products.js, profiles.js, main.js, cart.js
   ========================================================================== */

"use strict";

(function () {
  const root = document.getElementById("profile-root");
  if (!root) return;

  const FOLLOW_KEY = "fg-following";
  const HELPFUL_KEY = "fg-helpful";
  const RATING_WORDS = ["", "Poor", "Fair", "Good", "Very good", "Excellent"];

  const ICON = {
    user: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/></svg>',
    calendar: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18"/></svg>',
    phone: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 3h4l2 5-2.5 1.5a11 11 0 0 0 6 6L16 13l5 2v4a2 2 0 0 1-2 2A17 17 0 0 1 3 5a2 2 0 0 1 2-2z"/></svg>',
    chat: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z"/></svg>',
    heart: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8l1 1.1L12 21l7.8-7.5 1-1.1a5.5 5.5 0 0 0 0-7.8z"/></svg>',
    share: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="M8.6 13.5l6.8 4M15.4 6.5l-6.8 4"/></svg>',
    thumb: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 10v11H4V10zM7 10l4-7a2.5 2.5 0 0 1 3 3l-1 4h6a2 2 0 0 1 2 2.3l-1.4 7A2 2 0 0 1 17.6 21H7"/></svg>',
    camera: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 8h3l2-3h6l2 3h3v12H4z"/><circle cx="12" cy="13.5" r="3.5"/></svg>',
    leaf: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 19C5 10 10 4 20 4c0 10-6 15-15 15z"/><path d="M5 19l8-8"/></svg>'
  };

  const id = new URLSearchParams(location.search).get("id");
  const profile = getProfile(id);

  if (!profile) {
    renderNotFound();
    return;
  }

  const isFarmer = profile.type === "farmer";
  const firstName = profile.owner.split(" ")[0];
  const phoneText = profile.phone || SITE.phone;
  const phoneLink = profile.phone ? profile.phone.replace(/[^\d+]/g, "") : SITE.phoneLink;
  const viaFarmGate = !profile.phone;
  const hub = nearestHub(profile);
  const reviewState = { filter: "all", sort: "recent" };
  let lightboxItems = [];
  let lightboxIndex = 0;

  document.title = profile.name + " | FarmGate Market";
  const description = document.querySelector('meta[name="description"]');
  if (description) description.setAttribute("content", profile.name + ": " + profile.tagline + ". " + profile.area + ", FarmGate Market.");

  root.innerHTML = headerHTML() + tabsHTML() +
    '<div class="profile-body"><div class="container profile-layout">' +
      '<div class="profile-main">' + aboutHTML() + foodHTML() + locationHTML() + networkHTML() + galleryHTML() + reviewsHTML() + "</div>" +
      asideHTML() +
    "</div></div>" + similarHTML();

  fillProducts();
  fillMap();
  fillSimilar();
  updateRatingDisplays();
  renderReviews();
  wireUp();

  // If a photo can't load (offline), keep the tinted box instead of a broken icon
  root.addEventListener("error", function (event) {
    if (event.target.tagName === "IMG") event.target.style.visibility = "hidden";
  }, true);

  /* ======================================================================
     1. HEADER & TABS
     ====================================================================== */

  function headerHTML() {
    return '<section class="profile-cover" style="--cover-image: url(\'' + photoUrl(profile.cover, 1920) + '\')">' +
        '<div class="container"><nav class="breadcrumb" aria-label="Breadcrumb"><ol>' +
          '<li><a href="index.html">Home</a></li>' +
          '<li><a href="community.html">Farmers &amp; retailers</a></li>' +
          '<li><a href="community.html?type=' + profile.type + '">' + (isFarmer ? "Farmers" : "Street retailers") + "</a></li>" +
          '<li><span aria-current="page">' + profile.name + "</span></li>" +
        "</ol></nav></div>" +
      "</section>" +
      '<section class="profile-header" aria-labelledby="profile-name">' +
        '<div class="container profile-header-inner">' +
          '<img class="profile-header-avatar" src="' + avatarUrl(profile.avatar, 320) + '" alt="' + profile.owner + ", " + profile.ownerRole + '" width="160" height="160">' +
          '<div class="profile-header-main">' +
            '<p class="profile-kicker">' +
              '<span class="type-chip type-chip--' + profile.type + '">' + PROFILE_ICONS[profile.type] + TYPE_LABELS[profile.type] + "</span>" +
              (profile.verified ? '<span class="verified-chip">' + PROFILE_ICONS.verified + "Verified by FarmGate</span>" : '<span class="new-pill">New on FarmGate</span>') +
              (profile.organic ? '<span class="badge">Certified organic</span>' : "") +
            "</p>" +
            '<h1 id="profile-name">' + profile.name + "</h1>" +
            '<p class="profile-header-tagline">' + profile.tagline + "</p>" +
            '<ul class="profile-header-meta">' +
              "<li>" + PROFILE_ICONS.pin + "<span>" + profile.area + " · " + formatKm(hub.km) + " from " + hub.hub.name + "</span></li>" +
              "<li>" + ICON.user + "<span>" + profile.owner + ", " + profile.ownerRole + "</span></li>" +
              "<li>" + ICON.calendar + "<span>On FarmGate since " + profile.joined + "</span></li>" +
              "<li>" + (isFarmer ? PROFILE_ICONS.clock + "<span>Replies " + profile.response + "</span>" : statusPill(profile)) + "</li>" +
            "</ul>" +
          "</div>" +
          '<div class="profile-header-side">' +
            '<a class="score-card" href="#reviews" aria-describedby="score-hint">' +
              '<span class="score-num" data-rating-average>0.0</span>' +
              '<span class="score-detail"><span data-rating-stars></span><span class="score-count"><span data-rating-total>0</span> ratings</span></span>' +
              '<span class="visually-hidden" id="score-hint">Go to reviews</span>' +
            "</a>" +
            '<div class="profile-actions">' +
              '<a class="btn btn--primary" href="#produce">' + (isFarmer ? "Shop their produce" : "See what's on the stall") + "</a>" +
              '<a class="btn btn--outline" href="tel:' + phoneLink + '">' + ICON.phone + "Call</a>" +
              '<button class="icon-btn" type="button" id="follow-btn" aria-pressed="false" aria-label="Follow ' + profile.name + '">' + ICON.heart + "</button>" +
              '<button class="icon-btn" type="button" id="share-btn" aria-label="Share this profile">' + ICON.share + "</button>" +
            "</div>" +
          "</div>" +
        "</div>" +
      "</section>";
  }

  function tabsHTML() {
    const links = [
      ["about", "About"],
      ["produce", isFarmer ? "Produce" : "On the stall"],
      ["location", "Location"],
      ["network", isFarmer ? "Where to buy" : "Our farmers"],
      ["gallery", "Photos <span class=\"tab-count\">" + profile.gallery.length + "</span>"],
      ["reviews", "Reviews <span class=\"tab-count\" data-rating-total>0</span>"]
    ];
    return '<nav class="profile-tabs" aria-label="Sections of this profile"><div class="container"><ul>' +
      links.map(function (l) { return '<li><a href="#' + l[0] + '">' + l[1] + "</a></li>"; }).join("") +
      "</ul></div></nav>";
  }

  /* ======================================================================
     2. MAIN SECTIONS
     ====================================================================== */

  function sectionHead(idName, subtitle, title, extra) {
    return '<header class="profile-section-head">' +
      '<div><span class="subtitle">' + ICON.leaf + subtitle + "</span>" +
      '<h2 id="' + idName + '-title">' + title + "</h2></div>" + (extra || "") + "</header>";
  }

  function aboutHTML() {
    const years = new Date().getFullYear() - profile.since;
    const memberOrders = profile.isMember ? loadOrders().filter(function (o) {
      return isFarmer ? o.parts.some(function (p) { return p.sellerId === profile.userId; }) : o.buyerId === profile.userId;
    }).length : 0;
    const stats = profile.isMember
      ? (isFarmer
        ? [[Math.max(years, 0) || "New", years > 0 ? "years farming" : "to FarmGate"], [farmerProducts(profile).length, "products listed"], [memberOrders, "orders"], [hub.hub.name.split(" ")[0], "drop-off hub"]]
        : [[Math.max(years, 0) || "New", years > 0 ? "years trading" : "to FarmGate"], [memberOrders, "farm orders placed"], [retailerSuppliers(profile).length, "FarmGate farms"], [profile.sells.length, "items on the menu"]])
      : isFarmer
      ? [[years, "years farming"], [profile.orders.toLocaleString(), "orders delivered"], [profile.repeat + "%", "repeat buyers"], [profile.onTime + "%", "on-time deliveries"]]
      : [[years, "years trading"], [profile.orders.toLocaleString(), "farm orders placed"], [retailerSuppliers(profile).length, "FarmGate farms"], customerStat()];

    const facts = isFarmer
      ? '<h3 class="profile-subhead">How the farm works</h3><ul class="check-list check-list--2col">' +
          profile.practices.map(function (p) { return "<li>" + p + "</li>"; }).join("") + "</ul>"
      : '<h3 class="profile-subhead">Good to know</h3><ul class="check-list check-list--2col">' +
          "<li>" + profile.landmark + "</li>" +
          "<li>Open " + daysLabel(profile.hours.days) + ", " + formatTime(profile.hours.open) + " – " + formatTime(profile.hours.close) + "</li>" +
          "<li>Pay with " + profile.payment.join(", ").toLowerCase() + "</li>" +
          "<li>Stock collected daily from " + hub.hub.name + "</li></ul>";

    return '<section class="profile-section reveal" id="about" aria-labelledby="about-title">' +
      sectionHead("about", isFarmer ? "Meet the farmer" : "Meet the seller", "About " + profile.name) +
      '<div class="profile-bio">' + profile.bio.map(function (p) { return "<p>" + p + "</p>"; }).join("") + "</div>" +
      '<ul class="profile-stats">' + stats.map(function (s) {
        return "<li><strong>" + s[0] + "</strong><span>" + s[1] + "</span></li>";
      }).join("") + "</ul>" + facts +
    "</section>";
  }

  function foodHTML() {
    if (isFarmer) {
      return '<section class="profile-section reveal" id="produce" aria-labelledby="produce-title">' +
        sectionHead("produce", "Fresh from the farm", "Produce from " + profile.name,
          '<a class="text-link" href="shop.html">Full marketplace ' + PROFILE_ICONS.arrow + "</a>") +
        '<p class="profile-intro">Order online and collect from ' + hub.hub.name + ", or have it delivered. Bulk prices apply automatically.</p>" +
        '<div class="product-grid profile-products" id="profile-products"></div>' +
      "</section>";
    }

    const rows = profile.sells.map(function (item) {
      const product = getProduct(item.product);
      return '<li class="menu-item">' +
        '<img src="' + photoUrl(product.photo, 200) + '" alt="" width="84" height="84" loading="lazy">' +
        '<div class="menu-item-body"><h3>' + item.label + "</h3>" +
          '<p class="menu-source">' + product.name + ' · from <a href="' + farmProfileUrl(product.farm) + '">' + product.farm + "</a></p></div>" +
        '<p class="menu-price"><strong>' + formatPrice(item.price) + "</strong><span>per " + item.unit + "</span></p>" +
      "</li>";
    }).join("");

    return '<section class="profile-section reveal" id="produce" aria-labelledby="produce-title">' +
      sectionHead("produce", "Street prices", "On the stall today") +
      '<p class="profile-intro">Prices set by ' + firstName + ". Everything is sourced from FarmGate farms and collected fresh each morning.</p>" +
      (rows ? '<ul class="menu-list">' + rows + "</ul>" : '<p class="profile-empty">' + firstName + " is setting up the stall menu. Check back soon.</p>") +
      '<p class="profile-note">Want to stock the same produce? <a href="vendors.html">See wholesale prices for street retailers</a>.</p>' +
    "</section>";
  }

  function locationHTML() {
    const rows = isFarmer
      ? [["Farm address", profile.address], ["Area", profile.area], ["Drop-off hub", hub.hub.name + " · " + formatKm(hub.km)],
         ["Hub address", hub.hub.address], ["Hub hours", formatTime(hub.hub.open) + " – " + formatTime(hub.hub.close) + " daily"]]
      : [["Address", profile.address], ["How to find it", profile.landmark], ["Opening hours", daysLabel(profile.hours.days) + ", " + formatTime(profile.hours.open) + " – " + formatTime(profile.hours.close)],
         ["Collects from", hub.hub.name + " · " + formatKm(hub.km)], ["Payment", profile.payment.join(", ")]];

    return '<section class="profile-section reveal" id="location" aria-labelledby="location-title">' +
      sectionHead("location", isFarmer ? "Farm location" : "Find the stall", isFarmer ? "Where the food is grown" : "Where to find " + firstName) +
      '<div class="location-card">' +
        '<div class="region-map region-map--profile" id="profile-map"></div>' +
        mapLegend() +
        '<div class="location-details' + (isFarmer ? "" : " location-details--split") + '">' +
          '<dl class="detail-list">' + rows.map(function (r) {
            return "<div><dt>" + r[0] + "</dt><dd>" + r[1] + "</dd></div>";
          }).join("") + "</dl>" +
          (isFarmer ? "" : hoursTable()) +
        "</div>" +
      "</div>" +
    "</section>";
  }

  function hoursTable() {
    const today = new Date().getDay();
    const order = [1, 2, 3, 4, 5, 6, 0];
    return '<table class="hours hours--compact"><caption>Opening hours</caption><tbody>' +
      order.map(function (d) {
        const isOpen = profile.hours.days.indexOf(d) !== -1;
        return "<tr" + (d === today ? ' class="is-today"' : "") + '><th scope="row">' + DAY_NAMES[d] + (d === today ? " (today)" : "") + "</th>" +
          "<td>" + (isOpen ? formatTime(profile.hours.open) + " – " + formatTime(profile.hours.close) : "Closed") + "</td></tr>";
      }).join("") + "</tbody></table>";
  }

  function mapLegend() {
    return '<ul class="map-legend" aria-label="Map key">' +
      '<li><span class="legend-pin legend-pin--' + profile.type + '"></span>' + (isFarmer ? "This farm" : "This stall") + "</li>" +
      '<li><span class="legend-pin legend-pin--' + (isFarmer ? "retailer" : "farmer") + '"></span>' + (isFarmer ? "Street stalls selling it" : "Supplying farms") + "</li>" +
      '<li><span class="legend-hub"></span>Pickup hub</li>' +
      '<li><span class="legend-route"></span>Supply route</li></ul>';
  }

  function miniProfile(p, note) {
    const s = ratingSummary(p);
    return '<li><a class="mini-profile" href="' + profileUrl(p.id) + '">' +
      '<img src="' + avatarUrl(p.avatar, 120) + '" alt="" width="60" height="60" loading="lazy">' +
      '<span class="mini-profile-body">' +
        "<strong>" + p.name + "</strong>" +
        '<span class="mini-profile-meta">' + (p.type === "retailer" ? p.stallType : p.owner) + " · " + p.area + "</span>" +
        '<span class="mini-profile-rating">' + starMeter(s.average) + s.average.toFixed(1) + " (" + s.total + ")</span>" +
        '<span class="mini-profile-note">' + note + "</span>" +
      "</span>" + PROFILE_ICONS.arrow + "</a></li>";
  }

  function networkHTML() {
    let items;
    let intro;
    if (isFarmer) {
      const products = farmerProducts(profile).map(function (p) { return p.id; });
      items = farmerStockists(profile).map(function (r) {
        const labels = r.sells.filter(function (s) { return products.indexOf(s.product) !== -1; })
          .map(function (s) { return s.label; });
        return miniProfile(r, "Sells: " + labels.join(", "));
      });
      intro = "Prefer to buy a little at a time? These street retailers stock " + profile.name + " produce on their stalls.";
    } else {
      items = retailerSuppliers(profile).map(function (f) {
        const names = farmerProducts(f).filter(function (prod) {
          return profile.sells.some(function (s) { return s.product === prod.id; });
        }).map(function (prod) { return prod.name; });
        return miniProfile(f, "Supplies: " + names.join(", "));
      });
      intro = firstName + " buys directly from these FarmGate farms, so you always know where your food was grown.";
    }

    return '<section class="profile-section reveal" id="network" aria-labelledby="network-title">' +
      sectionHead("network", "Farm to street", isFarmer ? "Where to buy it on the street" : firstName + "'s farmers") +
      '<p class="profile-intro">' + intro + "</p>" +
      (items.length ? '<ul class="mini-profile-list">' + items.join("") + "</ul>"
        : '<p class="profile-empty">' + (isFarmer ? "No street stalls stock " + profile.name + " yet." : firstName + " hasn't added any FarmGate suppliers yet.") + "</p>") +
    "</section>";
  }

  function galleryHTML() {
    const count = profile.gallery.length;
    return '<section class="profile-section reveal" id="gallery" aria-labelledby="gallery-title">' +
      sectionHead("gallery", "Photos", "Inside " + profile.name) +
      '<ul class="gallery-grid gallery-grid--' + count + '">' +
        profile.gallery.map(function (g, i) {
          return '<li><button class="gallery-item" type="button" data-gallery-index="' + i + '">' +
            '<img src="' + photoUrl(g.photo, i === 0 ? 1000 : 600) + '" alt="' + g.caption + '" width="600" height="450" loading="lazy">' +
            '<span class="gallery-caption" aria-hidden="true">' + g.caption + "</span></button></li>";
        }).join("") +
      "</ul></section>";
  }

  function reviewsHTML() {
    const boughtOptions = isFarmer
      ? farmerProducts(profile).map(function (p) { return p.name; })
      : profile.sells.map(function (s) { return s.label; });

    return '<section class="profile-section reveal" id="reviews" aria-labelledby="reviews-title">' +
      sectionHead("reviews", "What people say", "Ratings &amp; reviews",
        '<button class="btn btn--primary btn--sm" type="button" id="write-review-btn" aria-expanded="false" aria-controls="review-form-wrap">Write a review</button>') +
      '<div class="review-summary">' +
        '<div class="review-score">' +
          '<span class="review-score-num" data-rating-average>0.0</span>' +
          '<span data-rating-stars data-size="lg"></span>' +
          '<p><span data-rating-total>0</span> ratings</p>' +
        "</div>" +
        '<ul class="rating-bars" id="rating-bars" aria-label="Filter reviews by star rating"></ul>' +
        reviewPhotosHTML() +
      "</div>" +

      '<div class="review-form-wrap" id="review-form-wrap" hidden>' +
        '<form class="form review-form" id="review-form" novalidate>' +
          "<h3>Rate " + profile.name + "</h3>" +
          '<fieldset class="form-group star-input" id="rv-rating-group" aria-describedby="rv-rating-error">' +
            '<legend>Your rating <span class="required" aria-hidden="true">*</span></legend>' +
            '<div class="star-input-row">' +
              [1, 2, 3, 4, 5].map(function (n) {
                return '<input type="radio" id="rv-star-' + n + '" name="rating" value="' + n + '">' +
                  '<label for="rv-star-' + n + '" data-star="' + n + '" title="' + RATING_WORDS[n] + '"><span aria-hidden="true">★</span><span class="visually-hidden">' + n + " star" + (n > 1 ? "s" : "") + ", " + RATING_WORDS[n] + "</span></label>";
              }).join("") +
              '<span class="star-input-word" id="rv-rating-word" aria-hidden="true">Tap a star</span>' +
            "</div>" +
            '<p class="error-message" id="rv-rating-error" aria-live="polite"></p>' +
          "</fieldset>" +
          '<div class="form-row">' +
            '<div class="form-group"><label for="rv-name">Your name <span class="required" aria-hidden="true">*</span></label>' +
              '<input class="input" type="text" id="rv-name" name="name" autocomplete="name" maxlength="40" aria-describedby="rv-name-error">' +
              '<p class="error-message" id="rv-name-error" aria-live="polite"></p></div>' +
            '<div class="form-group"><label for="rv-item">What did you buy?</label>' +
              '<select class="select" id="rv-item" name="bought"><option value="">Choose (optional)</option>' +
                boughtOptions.map(function (o) { return '<option value="' + o + '">' + o + "</option>"; }).join("") +
              "</select></div>" +
          "</div>" +
          '<div class="form-group"><label for="rv-text">Your review <span class="required" aria-hidden="true">*</span></label>' +
            '<textarea class="textarea" id="rv-text" name="text" maxlength="500" placeholder="What did you like? How was the quality, price and service?" aria-describedby="rv-text-hint rv-text-error"></textarea>' +
            '<div class="field-meta"><span id="rv-text-hint">At least 20 characters.</span><span id="rv-text-count">0 / 500</span></div>' +
            '<p class="error-message" id="rv-text-error" aria-live="polite"></p></div>' +
          '<div class="btn-group"><button class="btn btn--primary" type="submit">Post review</button>' +
            '<button class="btn btn--outline" type="button" id="rv-cancel">Cancel</button></div>' +
        "</form>" +
      "</div>" +

      '<div class="review-toolbar">' +
        '<div class="review-filters" role="group" aria-label="Show">' +
          '<button class="filter-chip" type="button" data-review-filter="all" aria-pressed="true">All reviews</button>' +
          '<button class="filter-chip" type="button" data-review-filter="photos" aria-pressed="false">' + ICON.camera + "With photos</button>" +
        "</div>" +
        '<label class="visually-hidden" for="rv-sort">Sort reviews</label>' +
        '<select class="select" id="rv-sort"><option value="recent">Most recent</option><option value="helpful">Most helpful</option>' +
          '<option value="high">Highest rated</option><option value="low">Lowest rated</option></select>' +
      "</div>" +
      '<p class="results-count" id="rv-count" aria-live="polite"></p>' +
      '<ol class="review-list" id="review-list"></ol>' +
    "</section>";
  }

  function reviewPhotosHTML() {
    const photos = allReviewPhotos();
    if (!photos.length) return "";
    return '<div class="review-photo-strip"><h3>' + ICON.camera + "Photos from buyers</h3><ul>" +
      photos.slice(0, 6).map(function (p, i) {
        return '<li><button type="button" data-review-photo-index="' + i + '">' +
          '<img src="' + photoUrl(p.photo, 200) + '" alt="' + p.caption + '" width="88" height="88" loading="lazy"></button></li>';
      }).join("") + "</ul></div>";
  }

  function asideHTML() {
    const s = ratingSummary(profile);
    const glance = isFarmer
      ? [["Farm size", profile.size], ["Farming since", profile.since], ["Drop-off hub", hub.hub.name], ["Response time", capitalise(profile.response)], ["Orders delivered", profile.orders.toLocaleString()]]
      : [["Stall type", profile.stallType], ["Trading since", profile.since], ["Collects from", hub.hub.name], ["Payment", profile.payment.join(", ")], ["Customers", profile.customers]];

    const trust = profile.isMember
      ? ["Joined FarmGate in " + profile.joined, "Phone number on file", "Sells through FarmGate pickup hubs", "Payments handled by FarmGate"]
      : isFarmer
      ? ["Identity and phone number checked", "Farm visited by the FarmGate team", "Produce quality-checked at the hub", "Payments protected by FarmGate"]
      : ["Identity and phone number checked", "Stall location confirmed in person", "Buys only from verified farms", "Pays suppliers through FarmGate"];

    return '<aside class="profile-aside" aria-label="Profile details">' +
      '<div class="aside-card">' +
        "<h2>At a glance</h2>" +
        '<dl class="glance-list">' +
          '<div><dt>Rating</dt><dd class="glance-rating"><span data-rating-stars></span><span><span data-rating-average>' + ratingValue(s) + "</span>" + (s.total ? "/5" : "") + "</span></dd></div>" +
          glance.map(function (g) { return "<div><dt>" + g[0] + "</dt><dd>" + g[1] + "</dd></div>"; }).join("") +
        "</dl>" +
      "</div>" +
      '<div class="aside-card aside-card--dark">' +
        '<div class="aside-person"><img src="' + avatarUrl(profile.avatar, 120) + '" alt="" width="56" height="56">' +
          "<div><h2>Contact " + firstName + "</h2><p>Usually replies " + profile.response + "</p></div></div>" +
        (isFarmer
          ? "<p>Questions about an order, bulk quantities or a pre-order? Get in touch directly.</p>"
          : '<p class="aside-status">' + statusPill(profile) + "</p>") +
        '<a class="btn btn--accent btn--block" href="tel:' + phoneLink + '">' + ICON.phone + "Call " + phoneText + "</a>" +
        (viaFarmGate ? '<p class="aside-note">FarmGate order line: our team connects you with ' + firstName + ".</p>" : "") +
        '<a class="btn btn--light btn--block" href="contact.html?role=' + (isFarmer ? "buyer" : "retailer") + '">' + ICON.chat + "Send a message</a>" +
      "</div>" +
      (isFarmer && profile.extras && profile.extras.length
        ? '<div class="aside-card"><h2>Also available</h2><p class="aside-muted">Ask ' + firstName + " about pre-orders for:</p>" +
            '<ul class="chip-list">' + profile.extras.map(function (e) { return "<li>" + e + "</li>"; }).join("") + "</ul></div>"
        : "") +
      '<div class="aside-card trust-card">' +
        "<h2>" + PROFILE_ICONS.verified + (profile.isMember ? "FarmGate member" : "Verified by FarmGate") + "</h2>" +
        '<ul class="check-list">' + trust.map(function (t) { return "<li>" + t + "</li>"; }).join("") + "</ul>" +
      "</div>" +
    "</aside>";
  }

  function similarHTML() {
    return '<section class="section section--alt" aria-labelledby="similar-title">' +
      '<div class="container">' +
        '<header class="section-head section-head--split reveal">' +
          '<div><span class="subtitle">' + ICON.leaf + "Keep exploring</span>" +
          '<h2 id="similar-title">' + (isFarmer ? "More farmers on FarmGate" : "More street retailers") + "</h2></div>" +
          '<a class="btn btn--outline" href="community.html?type=' + profile.type + '">See all ' + (isFarmer ? "farmers" : "street retailers") + " " + PROFILE_ICONS.arrow + "</a>" +
        "</header>" +
        '<div class="profile-grid profile-grid--3" id="similar-list"></div>' +
      "</div></section>";
  }

  /* ---------- Fill dynamic parts ---------- */

  function fillProducts() {
    const grid = document.getElementById("profile-products");
    if (!grid) return;
    const products = farmerProducts(profile);
    products.forEach(function (product) {
      grid.appendChild(createProductCard(product)); // from cart.js: basket, wishlist and quick view all work
    });
    if (!products.length) {
      const empty = document.createElement("p");
      empty.className = "profile-empty";
      empty.textContent = firstName + " hasn't listed any produce yet. Ask about a pre-order below.";
      grid.appendChild(empty);
    }

    const card = document.createElement("article");
    card.className = "preorder-card";
    card.innerHTML = '<span class="card-icon">' + ICON.leaf + "</span>" +
      "<h3>Need something else?</h3>" +
      "<p>" + (profile.extras.length ? firstName + " also grows " + listJoin(profile.extras.map(function (e) { return e.toLowerCase(); })) + ". " : "") +
        "Ask about a pre-order for your stall or kitchen.</p>" +
      '<a class="btn btn--outline btn--sm" href="contact.html?role=buyer">Request a pre-order</a>';
    grid.appendChild(card);
  }

  function fillMap() {
    const map = document.getElementById("profile-map");
    let pins;
    let routes;
    if (isFarmer) {
      // Farm → its drop-off hub → the street stalls that sell its produce
      const stockists = farmerStockists(profile);
      pins = [profile].concat(stockists);
      routes = [{ from: profile, to: hub.hub }].concat(stockists.map(function (r) { return { from: hub.hub, to: r }; }));
    } else {
      // Each supplying farm → this stall
      const suppliers = retailerSuppliers(profile);
      pins = suppliers.concat([profile]);
      routes = suppliers.map(function (f) { return { from: f, to: profile }; });
    }
    map.innerHTML = regionMapSVG({
      pins: pins,
      focus: profile.id,
      routes: routes,
      label: isFarmer
        ? "Map showing " + profile.name + " in " + profile.area + ", its drop-off hub and the street stalls that sell its produce"
        : "Map showing " + profile.name + " and the farms that supply it"
    });
  }

  function fillSimilar() {
    const list = document.getElementById("similar-list");
    const others = (isFarmer ? FARMERS : RETAILERS).filter(function (p) { return p.id !== profile.id; });
    topRated(others).slice(0, 3).forEach(function (p) {
      const card = createProfileCard(p);
      card.classList.add("reveal");
      list.appendChild(card);
    });
  }

  /* ======================================================================
     3. REVIEWS
     ====================================================================== */

  function allReviews() {
    const seeded = profile.reviews.map(function (r, i) {
      return Object.assign({ key: profile.id + "#" + i, mine: false }, r);
    });
    const mine = visitorReviewsFor(profile.id).map(function (r) {
      return Object.assign({ role: "FarmGate member", helpful: 0, mine: true }, r, { key: "v:" + r.created });
    });
    return mine.concat(seeded);
  }

  function allReviewPhotos() {
    const out = [];
    profile.reviews.forEach(function (r) {
      (r.photos || []).forEach(function (photo) {
        out.push({ photo: photo, caption: "Photo by " + r.name + ", " + formatDate(r.date) });
      });
    });
    return out;
  }

  function updateRatingDisplays() {
    const s = ratingSummary(profile);
    root.querySelectorAll("[data-rating-average]").forEach(function (el) { el.textContent = ratingValue(s); });
    root.querySelectorAll("[data-rating-total]").forEach(function (el) { el.textContent = s.total.toLocaleString(); });
    root.querySelectorAll("[data-rating-stars]").forEach(function (el) {
      el.innerHTML = starMeter(s.average, el.dataset.size === "lg" ? "star-meter--lg" : "");
    });

    const bars = document.getElementById("rating-bars");
    bars.innerHTML = s.counts.map(function (count, i) {
      const stars = 5 - i;
      const pct = s.total ? Math.round((count / s.total) * 100) : 0;
      return '<li><button type="button" data-star-filter="' + stars + '" aria-pressed="' + (reviewState.filter === String(stars)) + '">' +
        '<span class="bar-label">' + stars + " ★</span>" +
        '<span class="bar-track" aria-hidden="true"><span style="width:' + pct + '%"></span></span>' +
        '<span class="bar-count">' + count + '<span class="visually-hidden"> ratings, ' + pct + "%</span></span></button></li>";
    }).join("");
  }

  function reviewHTML(r) {
    const author = r.profile ? getProfile(r.profile) : null;
    const avatar = author
      ? '<img class="review-avatar" src="' + avatarUrl(author.avatar, 96) + '" alt="" width="48" height="48" loading="lazy">'
      : '<span class="avatar review-avatar ' + avatarTone(r.name) + '" aria-hidden="true">' + initials(r.name) + "</span>";
    const name = author
      ? '<a href="' + profileUrl(author.id) + '">' + escapeHtml(r.name) + "</a>"
      : escapeHtml(r.name);
    const role = escapeHtml(r.role) + (author ? " · " + author.name : "") + (r.item ? " · bought " + escapeHtml(r.item) : "");
    const helpedByMe = loadHelpful().indexOf(r.key) !== -1;
    const helpfulCount = (r.helpful || 0) + (helpedByMe ? 1 : 0);

    return '<li class="review' + (r.mine ? " review--mine" : "") + '">' +
      '<div class="review-head">' + avatar +
        '<div class="review-who"><p class="review-author">' + name + (r.mine ? ' <span class="badge badge--accent">Your review</span>' : "") + "</p>" +
          '<p class="review-role">' + role + "</p></div>" +
        '<p class="review-meta">' + starMeter(r.rating) + '<time datetime="' + r.date + '">' + formatDate(r.date) + "</time></p>" +
      "</div>" +
      '<p class="review-text">' + escapeHtml(r.text) + "</p>" +
      ((r.photos && r.photos.length)
        ? '<ul class="review-photos">' + r.photos.map(function (photo) {
            const index = allReviewPhotos().findIndex(function (p) { return p.photo === photo; });
            return '<li><button type="button" data-review-photo-index="' + index + '">' +
              '<img src="' + photoUrl(photo, 240) + '" alt="Photo from ' + escapeHtml(r.name) + '\'s review" width="96" height="96" loading="lazy"></button></li>';
          }).join("") + "</ul>"
        : "") +
      (r.reply
        ? '<div class="review-reply"><p class="review-reply-head">' + ICON.chat + "Reply from " + profile.owner + "</p><p>" + escapeHtml(r.reply) + "</p></div>"
        : "") +
      '<div class="review-foot">' +
        (r.mine
          ? '<button class="text-btn" type="button" data-delete-review="' + r.created + '">Delete my review</button>'
          : '<button class="helpful-btn" type="button" data-helpful="' + r.key + '" aria-pressed="' + helpedByMe + '">' + ICON.thumb +
              "Helpful" + (helpfulCount ? " (" + helpfulCount + ")" : "") + "</button>") +
      "</div>" +
    "</li>";
  }

  function renderReviews() {
    const f = reviewState.filter;
    let list = allReviews().filter(function (r) {
      if (f === "photos") return r.photos && r.photos.length;
      if (/^[1-5]$/.test(f)) return r.rating === Number(f);
      return true;
    });

    const sorters = {
      recent: function (a, b) { return b.date.localeCompare(a.date) || (b.mine - a.mine); },
      helpful: function (a, b) { return (b.helpful || 0) - (a.helpful || 0); },
      high: function (a, b) { return b.rating - a.rating || b.date.localeCompare(a.date); },
      low: function (a, b) { return a.rating - b.rating || b.date.localeCompare(a.date); }
    };
    list = list.sort(sorters[reviewState.sort]);

    const listEl = document.getElementById("review-list");
    listEl.innerHTML = list.length
      ? list.map(reviewHTML).join("")
      : '<li class="review-empty">No written reviews match this filter yet. <button class="text-btn" type="button" data-review-filter="all">Show all reviews</button></li>';

    const total = ratingSummary(profile).total;
    const filterText = f === "photos" ? " with photos" : /^[1-5]$/.test(f) ? " rated " + f + " star" + (f === "1" ? "" : "s") : "";
    document.getElementById("rv-count").innerHTML = "Showing <strong>" + list.length + "</strong> written review" + (list.length === 1 ? "" : "s") +
      filterText + " · " + total.toLocaleString() + " ratings in total";

    root.querySelectorAll("[data-review-filter]").forEach(function (btn) {
      btn.setAttribute("aria-pressed", String(btn.dataset.reviewFilter === f));
    });
    root.querySelectorAll("[data-star-filter]").forEach(function (btn) {
      btn.setAttribute("aria-pressed", String(btn.dataset.starFilter === f));
    });
  }

  function loadHelpful() {
    try {
      const value = JSON.parse(localStorage.getItem(HELPFUL_KEY));
      return Array.isArray(value) ? value : [];
    } catch (e) {
      return [];
    }
  }

  function toggleHelpful(key) {
    const list = loadHelpful();
    const i = list.indexOf(key);
    if (i === -1) list.push(key);
    else list.splice(i, 1);
    store(HELPFUL_KEY, list);
    renderReviews();
    if (i === -1) showToast("Thanks for your feedback");
  }

  /* ======================================================================
     4. WRITE A REVIEW
     ====================================================================== */

  function setFormOpen(open) {
    const wrap = document.getElementById("review-form-wrap");
    const btn = document.getElementById("write-review-btn");
    wrap.hidden = !open;
    btn.setAttribute("aria-expanded", String(open));
    if (open) {
      const me = typeof currentUser === "function" && currentUser();
      const nameInput = document.getElementById("rv-name");
      if (me && !nameInput.value) nameInput.value = me.name;
      document.getElementById("rv-star-1").focus();
    }
    else btn.focus();
  }

  function fieldError(groupEl, errorId, message) {
    groupEl.classList.toggle("has-error", Boolean(message));
    document.getElementById(errorId).textContent = message;
    const input = groupEl.querySelector("input:not([type=radio]), textarea");
    if (input) {
      if (message) input.setAttribute("aria-invalid", "true");
      else input.removeAttribute("aria-invalid");
    }
    return !message;
  }

  function validateReview(form) {
    const rating = form.querySelector("input[name=rating]:checked");
    const name = form.elements.name.value.trim();
    const text = form.elements.text.value.trim();

    const okRating = fieldError(document.getElementById("rv-rating-group"), "rv-rating-error",
      rating ? "" : "Please choose a star rating.");
    const okName = fieldError(form.elements.name.closest(".form-group"), "rv-name-error",
      name.length < 2 ? "Please enter your name (at least 2 characters)." :
      !/^[\p{L}\s'.-]+$/u.test(name) ? "Use letters only in your name." : "");
    const okText = fieldError(form.elements.text.closest(".form-group"), "rv-text-error",
      text.length < 20 ? "Please write at least 20 characters (" + text.length + " so far)." : "");

    if (!okRating) document.getElementById("rv-star-1").focus();
    else if (!okName) form.elements.name.focus();
    else if (!okText) form.elements.text.focus();
    return okRating && okName && okText;
  }

  function saveReview(form) {
    const all = loadVisitorReviews();
    const list = Array.isArray(all[profile.id]) ? all[profile.id] : [];
    const now = new Date();
    list.push({
      name: form.elements.name.value.trim(),
      rating: Number(form.querySelector("input[name=rating]:checked").value),
      text: form.elements.text.value.trim(),
      item: form.elements.bought.value,
      date: now.getFullYear() + "-" + String(now.getMonth() + 1).padStart(2, "0") + "-" + String(now.getDate()).padStart(2, "0"),
      created: now.getTime()
    });
    all[profile.id] = list;
    store(REVIEWS_KEY, all);
    if (profile.isMember) {
      notify(profile.userId, list[list.length - 1].name + " rated " + profile.name + " " + list[list.length - 1].rating + " stars.", "profile.html?id=" + profile.id + "#reviews");
    }
  }

  function deleteReview(created) {
    const all = loadVisitorReviews();
    all[profile.id] = (all[profile.id] || []).filter(function (r) { return String(r.created) !== String(created); });
    store(REVIEWS_KEY, all);
    updateRatingDisplays();
    renderReviews();
    showToast("Your review was deleted");
  }

  /* ======================================================================
     5. LIGHTBOX, FOLLOW, SHARE, TABS
     ====================================================================== */

  function openLightbox(items, index) {
    lightboxItems = items;
    lightboxIndex = index;
    showLightboxImage();
    const box = document.getElementById("lightbox");
    openPanel(box, box.querySelector(".lightbox-close")); // from cart.js; Escape and overlay close it
  }

  function showLightboxImage() {
    const item = lightboxItems[lightboxIndex];
    const img = document.getElementById("lb-img");
    img.src = photoUrl(item.photo, 1400);
    img.alt = item.caption;
    document.getElementById("lb-caption").textContent = item.caption;
    document.getElementById("lb-count").textContent = (lightboxIndex + 1) + " / " + lightboxItems.length;
    const single = lightboxItems.length < 2;
    document.querySelectorAll(".lightbox-nav").forEach(function (b) { b.hidden = single; });
  }

  function stepLightbox(step) {
    lightboxIndex = (lightboxIndex + step + lightboxItems.length) % lightboxItems.length;
    showLightboxImage();
  }

  function loadFollowing() {
    try {
      const value = JSON.parse(localStorage.getItem(FOLLOW_KEY));
      return Array.isArray(value) ? value : [];
    } catch (e) {
      return [];
    }
  }

  function syncFollow() {
    const btn = document.getElementById("follow-btn");
    const on = loadFollowing().indexOf(profile.id) !== -1;
    btn.setAttribute("aria-pressed", String(on));
    btn.setAttribute("aria-label", (on ? "Unfollow " : "Follow ") + profile.name);
    btn.title = on ? "Following" : "Follow";
  }

  function toggleFollow() {
    const list = loadFollowing();
    const i = list.indexOf(profile.id);
    if (i === -1) list.push(profile.id);
    else list.splice(i, 1);
    store(FOLLOW_KEY, list);
    syncFollow();
    if (i === -1) {
      const me = typeof currentUser === "function" && currentUser();
      showNotice({
        image: avatarUrl(profile.avatar),
        icon: "heart",
        tone: "love",
        title: "You're following " + profile.name,
        text: "We'll let you know about new harvests and offers.",
        actions: [me ? { label: "See who you follow", href: "dashboard.html#favourites" } : { label: "Create a free account", href: "login.html?mode=signup" }]
      });
    } else {
      showToast("You unfollowed " + profile.name);
    }
  }

  function share() {
    const data = { title: profile.name + " on FarmGate", text: profile.tagline, url: location.href };
    if (navigator.share) {
      navigator.share(data).catch(function () { /* closed the share sheet */ });
    } else if (navigator.clipboard) {
      navigator.clipboard.writeText(location.href)
        .then(function () { showToast("Profile link copied"); })
        .catch(function () { showToast("Copy the link from the address bar to share"); });
    } else {
      showToast("Copy the link from the address bar to share");
    }
  }

  /** Highlight the tab for the section currently on screen. */
  function initScrollSpy() {
    const links = Array.from(root.querySelectorAll(".profile-tabs a"));
    if (!("IntersectionObserver" in window)) return;
    const observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        links.forEach(function (link) {
          const active = link.getAttribute("href") === "#" + entry.target.id;
          if (active) link.setAttribute("aria-current", "true");
          else link.removeAttribute("aria-current");
        });
      });
    }, { rootMargin: "-35% 0px -60% 0px" });
    root.querySelectorAll(".profile-section").forEach(function (s) { observer.observe(s); });
  }

  /* ---------- Events ---------- */

  function wireUp() {
    syncFollow();
    initScrollSpy();
    document.getElementById("follow-btn").addEventListener("click", toggleFollow);
    document.getElementById("share-btn").addEventListener("click", share);

    // Review list, filters, photos, gallery: one delegated listener
    root.addEventListener("click", function (event) {
      const t = event.target;
      const filterBtn = t.closest("[data-review-filter]");
      const starBtn = t.closest("[data-star-filter]");
      const helpfulBtn = t.closest("[data-helpful]");
      const deleteBtn = t.closest("[data-delete-review]");
      const galleryBtn = t.closest("[data-gallery-index]");
      const photoBtn = t.closest("[data-review-photo-index]");

      if (filterBtn) {
        reviewState.filter = filterBtn.dataset.reviewFilter;
        renderReviews();
      } else if (starBtn) {
        const value = starBtn.dataset.starFilter;
        reviewState.filter = reviewState.filter === value ? "all" : value;
        renderReviews();
      } else if (helpfulBtn) {
        toggleHelpful(helpfulBtn.dataset.helpful);
      } else if (deleteBtn) {
        deleteReview(deleteBtn.dataset.deleteReview);
      } else if (galleryBtn) {
        openLightbox(profile.gallery, Number(galleryBtn.dataset.galleryIndex));
      } else if (photoBtn) {
        openLightbox(allReviewPhotos(), Number(photoBtn.dataset.reviewPhotoIndex));
      }
    });

    document.getElementById("rv-sort").addEventListener("change", function () {
      reviewState.sort = this.value;
      renderReviews();
    });

    // Review form
    const form = document.getElementById("review-form");
    const text = document.getElementById("rv-text");
    const word = document.getElementById("rv-rating-word");
    document.getElementById("write-review-btn").addEventListener("click", function () {
      setFormOpen(this.getAttribute("aria-expanded") !== "true");
    });
    document.getElementById("rv-cancel").addEventListener("click", function () { setFormOpen(false); });
    // Light up the stars up to the one hovered or chosen
    const starRow = form.querySelector(".star-input-row");
    function checkedStars() {
      const checked = form.querySelector("input[name=rating]:checked");
      return checked ? Number(checked.value) : 0;
    }
    function paintStars(n) {
      starRow.querySelectorAll("label").forEach(function (label) {
        label.classList.toggle("is-lit", Number(label.dataset.star) <= n);
      });
      word.textContent = n ? RATING_WORDS[n] : "Tap a star";
    }
    starRow.addEventListener("mouseover", function (event) {
      const label = event.target.closest("label");
      if (label) paintStars(Number(label.dataset.star));
    });
    starRow.addEventListener("mouseleave", function () { paintStars(checkedStars()); });
    form.addEventListener("change", function (event) {
      if (event.target.name === "rating") {
        paintStars(checkedStars());
        fieldError(document.getElementById("rv-rating-group"), "rv-rating-error", "");
      }
    });
    text.addEventListener("input", function () {
      document.getElementById("rv-text-count").textContent = text.value.length + " / 500";
    });
    form.addEventListener("submit", function (event) {
      event.preventDefault();
      if (!validateReview(form)) return;
      saveReview(form);
      form.reset();
      paintStars(0);
      document.getElementById("rv-text-count").textContent = "0 / 500";
      setFormOpen(false);
      reviewState.filter = "all";
      reviewState.sort = "recent";
      document.getElementById("rv-sort").value = "recent";
      updateRatingDisplays();
      renderReviews();
      showToast("Thanks! Your review of " + profile.name + " is live.");
    });

    // Lightbox controls
    document.querySelector(".lightbox-prev").addEventListener("click", function () { stepLightbox(-1); });
    document.querySelector(".lightbox-next").addEventListener("click", function () { stepLightbox(1); });
    document.addEventListener("keydown", function (event) {
      if (!document.getElementById("lightbox").classList.contains("is-open")) return;
      if (event.key === "ArrowLeft") stepLightbox(-1);
      if (event.key === "ArrowRight") stepLightbox(1);
    });
  }

  /* ---------- Small helpers ---------- */

  function renderNotFound() {
    document.title = "Profile not found | FarmGate Market";
    root.innerHTML = '<section class="section"><div class="container"><div class="empty-state">' +
      "<h1>We couldn't find that profile</h1>" +
      "<p>The link may be out of date, or the farm or stall may have left FarmGate.</p>" +
      '<a class="btn btn--primary" href="community.html">Browse farmers &amp; retailers ' + PROFILE_ICONS.arrow + "</a></div></div></section>";
  }

  function store(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch (e) {
      /* storage unavailable: change lasts for this page view only */
    }
  }

  function formatDate(iso) {
    return new Date(iso + "T12:00:00").toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
  }

  function initials(name) {
    return name.trim().split(/\s+/).slice(0, 2).map(function (w) { return w.charAt(0).toUpperCase(); }).join("");
  }

  function avatarTone(name) {
    const tones = ["", "avatar--gold", "avatar--dark"];
    let sum = 0;
    for (let i = 0; i < name.length; i++) sum += name.charCodeAt(i);
    return tones[sum % tones.length];
  }

  /** "About 200 cups a day" → ["200", "cups a day"]; "About 150 a day" → ["150", "customers a day"] */
  function customerStat() {
    const m = profile.customers.match(/(\d[\d,]*)\s*(.*)/);
    return m ? [m[1], m[2] === "a day" ? "customers a day" : m[2]] : [profile.customers, "customers"];
  }

  function capitalise(text) {
    return text.charAt(0).toUpperCase() + text.slice(1);
  }

  function listJoin(items) {
    if (items.length < 2) return items.join("");
    return items.slice(0, -1).join(", ") + " and " + items[items.length - 1];
  }
})();
