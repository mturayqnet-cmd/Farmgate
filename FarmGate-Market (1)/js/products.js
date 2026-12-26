/* ==========================================================================
   FarmGate Market — products.js
   Site settings and the product catalogue shared by every page.
   1. Site settings (phone, inbox emails, currency, delivery)
   2. Helpers: money, photos, links
   3. Product catalogue
   4. Products listed by farmers from their dashboard (localStorage)

   price     = retail price per unit, in Leones (Le)
   oldPrice  = previous price (shows a "Sale" badge), or null
   bulkQty   = quantity at which the wholesale price applies
   bulkPrice = price per unit at or above bulkQty
   photo     = Unsplash photo id (free to use, see README credits)
   ========================================================================== */

"use strict";

/* 1. SITE SETTINGS ------------------------------------------------------- */
const SITE = {
  name: "FarmGate Market",
  phone: "088 170 277",           // shown on the page
  phoneLink: "+23288170277",      // used in tel: links
  emailTo: "llebbie232@gmail.com",  // contact form, orders and sign-ups arrive here
  emailCc: "mturayqnet@gmail.com",  // and a copy here
  freeDeliveryFrom: 900,          // Le
  deliveryFee: 80                 // Le
};

/** Currency symbol used everywhere on the site. Change it in one place. */
const CURRENCY = "Le";

/* 2. HELPERS ------------------------------------------------------------- */

/** Format an amount in Leones, e.g. 1250 → "Le 1,250", 12.5 → "Le 12.50" */
function formatPrice(amount) {
  const value = Number(amount) || 0;
  const whole = Math.abs(value - Math.round(value)) < 0.005;
  return CURRENCY + " " + value.toLocaleString("en-US", {
    minimumFractionDigits: whole ? 0 : 2,
    maximumFractionDigits: 2
  });
}

/**
 * Address of a photo on the Unsplash image CDN, sized for where it is shown.
 * Uploaded photos (data: URLs) and full paths are returned unchanged.
 * @param {string} id    - e.g. "photo-1582284540020-8acbe03f4924"
 * @param {number} width - pixel width to request
 */
function photoUrl(id, width) {
  if (!id) return "images/favicon.svg";
  if (/^(data:|https?:|images\/)/.test(id)) return id;
  return "https://images.unsplash.com/" + id + "?auto=format&fit=crop&w=" + (width || 600) + "&q=75";
}

/** Link to the profile page of the farm that grows a product (see js/profiles.js). */
function farmProfileUrl(farmNameOrId) {
  return "profile.html?id=" + slugify(farmNameOrId);
}

/** URL-friendly id, e.g. "Meadow Dairy Co-op" → "meadow-dairy-co-op" */
function slugify(text) {
  return String(text).toLowerCase()
    .replace(/['’]/g, "")          // "Fatu's" -> "fatus"
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/* 3. PRODUCT CATALOGUE --------------------------------------------------- */
const CATEGORY_NAMES = {
  "vegetables": "Vegetables",
  "fruits": "Fruits",
  "grains": "Grains & Cereals",
  "tubers": "Tubers",
  "dairy-eggs": "Dairy & Eggs",
  "pantry": "Pantry"
};

/** Units farmers can sell by (dashboard product form). */
const PRODUCT_UNITS = ["kg", "bunch", "tray", "litre", "head", "jar", "bag", "crate", "piece", "dozen"];

const PRODUCTS = [
  { id: "tomato", name: "Fresh Red Tomatoes", category: "vegetables", price: 55, oldPrice: 65, unit: "kg", bulkQty: 20, bulkPrice: 45,
    farm: "Green Valley Farm", photo: "photo-1582284540020-8acbe03f4924", rating: 4.8, reviews: 126, organic: true, featured: true,
    desc: "Vine-ripened tomatoes picked at full colour. Ideal for stews, sauces and salads." },
  { id: "maize", name: "Sweet Yellow Maize", category: "grains", price: 25, oldPrice: null, unit: "kg", bulkQty: 50, bulkPrice: 20,
    farm: "Sunrise Fields", photo: "photo-1629570585008-27e194a5d0f8", rating: 4.6, reviews: 84, organic: false, featured: true,
    desc: "Fresh cobs harvested this week. Great roasted, boiled or milled." },
  { id: "eggs", name: "Farm Eggs (Tray of 30)", category: "dairy-eggs", price: 150, oldPrice: null, unit: "tray", bulkQty: 10, bulkPrice: 130,
    farm: "Happy Hen Poultry", photo: "photo-1506976785307-8732e854ad03", rating: 4.9, reviews: 211, organic: false, featured: true,
    desc: "Large brown eggs from free-range hens, collected daily and graded by hand." },
  { id: "plantain", name: "Green Plantain", category: "fruits", price: 75, oldPrice: 85, unit: "bunch", bulkQty: 15, bulkPrice: 60,
    farm: "Riverbend Orchard", photo: "photo-1617631716600-6a454b430367", rating: 4.7, reviews: 97, organic: true, featured: true,
    desc: "Firm, mature plantain bunches, perfect for frying, boiling or roasting." },
  { id: "sweet-potato", name: "Sweet Potatoes", category: "tubers", price: 40, oldPrice: null, unit: "kg", bulkQty: 40, bulkPrice: 33,
    farm: "Cotton Tree Farmstead", photo: "photo-1730815048561-45df6f7f331d", rating: 4.5, reviews: 63, organic: true, featured: true,
    desc: "Naturally sweet tubers with smooth skin. Stores well for weeks." },
  { id: "oranges", name: "Sweet Oranges", category: "fruits", price: 45, oldPrice: null, unit: "kg", bulkQty: 25, bulkPrice: 35,
    farm: "Riverbend Orchard", photo: "photo-1611080626919-7cf5a9dbab5b", rating: 4.7, reviews: 142, organic: false, featured: true,
    desc: "Juicy, thin-skinned oranges, a favourite with street juice sellers." },
  { id: "peppers", name: "Hot Chilli Peppers", category: "vegetables", price: 80, oldPrice: null, unit: "kg", bulkQty: 10, bulkPrice: 68,
    farm: "Green Valley Farm", photo: "photo-1526346698789-22fd84314424", rating: 4.6, reviews: 58, organic: true, featured: false,
    desc: "Fiery red chillies with real heat. Sold fresh by the kilo." },
  { id: "milk", name: "Fresh Cow Milk", category: "dairy-eggs", price: 30, oldPrice: null, unit: "litre", bulkQty: 20, bulkPrice: 24,
    farm: "Meadow Dairy Co-op", photo: "photo-1550583724-b2692b85b150", rating: 4.8, reviews: 175, organic: false, featured: true,
    desc: "Chilled whole milk from grass-fed cows, bottled the morning of collection." },
  { id: "rice", name: "Local Long-Grain Rice", category: "grains", price: 40, oldPrice: 45, unit: "kg", bulkQty: 50, bulkPrice: 31,
    farm: "Lowland Paddy Growers", photo: "photo-1586201375761-83865001e31c", rating: 4.4, reviews: 92, organic: false, featured: false,
    desc: "Clean, stone-free local rice. Available in 5, 25 and 50 kg bags." },
  { id: "onions", name: "Red Onions", category: "vegetables", price: 35, oldPrice: null, unit: "kg", bulkQty: 30, bulkPrice: 26,
    farm: "Sunrise Fields", photo: "photo-1618512496248-a07fe83aa8cb", rating: 4.5, reviews: 71, organic: false, featured: false,
    desc: "Well-cured red onions with a strong flavour and long shelf life." },
  { id: "cabbage", name: "Green Cabbage", category: "vegetables", price: 28, oldPrice: null, unit: "head", bulkQty: 25, bulkPrice: 21,
    farm: "Highland Greens", photo: "photo-1697346327617-c333613a349a", rating: 4.3, reviews: 44, organic: true, featured: false,
    desc: "Crisp, tightly packed heads grown in cool highland soil." },
  { id: "honey", name: "Raw Wildflower Honey", category: "pantry", price: 180, oldPrice: 195, unit: "jar", bulkQty: 12, bulkPrice: 155,
    farm: "Busy Bee Apiary", photo: "photo-1587049352851-8d4e89133924", rating: 5.0, reviews: 188, organic: true, featured: false,
    desc: "Unfiltered honey from hives kept beside wildflower meadows. 500 g jar." }
];

/** Find one product by id. Returns undefined if it does not exist. */
function getProduct(id) {
  return PRODUCTS.find(function (p) { return p.id === id; });
}

/** Unit price for a given quantity — bulk price applies at bulkQty or more. */
function unitPriceFor(product, qty) {
  return qty >= product.bulkQty ? product.bulkPrice : product.price;
}

/** Star string such as "★★★★☆" for a rating out of 5. */
function starString(rating) {
  const full = Math.round(rating);
  return "★".repeat(full) + "☆".repeat(5 - full);
}

/* 4. FARMER LISTINGS ----------------------------------------------------- */
/* Farmers add products from their dashboard (js/dashboard.js). Active
   listings join the catalogue, so they show in the marketplace, basket,
   quick view and on the farmer's public profile. */
const LISTINGS_KEY = "fg-listings";

function loadListings() {
  try {
    const value = JSON.parse(localStorage.getItem(LISTINGS_KEY));
    return Array.isArray(value) ? value : [];
  } catch (e) {
    return [];
  }
}

loadListings().forEach(function (listing) {
  if (!listing || !listing.active || getProduct(listing.id)) return;
  if (typeof listing.stock === "number" && listing.stock <= 0) return; // sold out
  PRODUCTS.push(Object.assign({ rating: 0, reviews: 0, featured: false, oldPrice: null, isListing: true }, listing));
});
