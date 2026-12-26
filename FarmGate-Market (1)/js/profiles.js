/* ==========================================================================
   FarmGate Market — profiles.js
   Farmer and street-retailer profiles, shared by the directory
   (community.html), the profile page (profile.html) and the "Meet our
   farmers / retailers" sections on farmers.html and vendors.html.
   1. Sierra Leone: map position of a place, pickup hubs, regions and
      districts (farming areas)
   2. Farmer profiles
   3. Street-retailer profiles
   4. Helpers: lookups, supply links, ratings, opening hours, saved reviews
   5. Shared UI: star meter, profile card, region map
   6. Member profiles: farmers and retailers who sign up (js/account.js)
   7. Fill every [data-profile-list] section
   Depends on: products.js, account.js

   Places are real latitudes and longitudes in Sierra Leone; geo() turns
   them into positions (x, y) on the 800 × 480 map (about 1.3 units = 1 km).
   ratingCounts lists how many 5, 4, 3, 2 and 1-star ratings a profile has.
   ========================================================================== */

"use strict";

/* 1. SIERRA LEONE: MAP, HUBS, REGIONS AND DISTRICTS -------------------- */
/* The map is a simplified drawing of Sierra Leone (about 6.9–10.0° N and
   10.3–13.3° W) on an 800 × 480 grid. geo() places a latitude/longitude on it. */
const MAP_ORIGIN = { lat: 10.05, lon: -13.4, x: 170, y: 10 };
const MAP_SCALE = 143.75;                   // map units per degree
const MAP_UNITS_PER_KM = MAP_SCALE / 111;   // about 1.3 units = 1 km

/** Map position { x, y } of a latitude and longitude. */
function geo(lat, lon) {
  return {
    x: Math.round(MAP_ORIGIN.x + (lon - MAP_ORIGIN.lon) * MAP_SCALE),
    y: Math.round(MAP_ORIGIN.y + (MAP_ORIGIN.lat - lat) * MAP_SCALE)
  };
}

const REGIONS = ["Western Area", "North West Province", "Northern Province", "Southern Province", "Eastern Province"];

/* Pickup hubs, at least one in every region. The first four keys come from
   the first version of the site, so hubs saved in accounts and orders still match. */
const HUBS = {
  central:   { name: "Freetown Central Hub", region: "Western Area", address: "Wallace Johnson Street, near Big Market, Freetown", open: "05:00", close: "14:00", ...geo(8.489, -13.233) },
  eastside:  { name: "Freetown East End Hub", region: "Western Area", address: "Kissy Road, East End, Freetown", open: "04:30", close: "11:00", ...geo(8.468, -13.190) },
  riverside: { name: "Waterloo Hub", region: "Western Area", address: "Waterloo lorry park, Western Area Rural", open: "05:00", close: "12:00", ...geo(8.338, -13.071) },
  portloko:  { name: "Port Loko Hub", region: "North West Province", address: "Port Loko town centre, Port Loko District", open: "05:30", close: "13:00", ...geo(8.766, -12.787) },
  north:     { name: "Makeni Hub", region: "Northern Province", address: "Makeni lorry park, Bombali District", open: "05:30", close: "13:00", ...geo(8.882, -12.044) },
  bo:        { name: "Bo Hub", region: "Southern Province", address: "Bo town centre, near the main market", open: "05:00", close: "14:00", ...geo(7.964, -11.739) },
  kenema:    { name: "Kenema Hub", region: "Eastern Province", address: "Kenema town centre, near the main market", open: "05:00", close: "13:00", ...geo(7.877, -11.190) },
  koidu:     { name: "Koidu Hub", region: "Eastern Province", address: "Koidu Town, Kono District", open: "05:30", close: "12:00", ...geo(8.644, -10.971) }
};

/* Freetown, the capital: the directory sorts by distance from here */
const CITY_CENTRE = geo(8.484, -13.234);

/* Farming areas members can choose: the 16 districts, by region */
const MAP_ZONES = [
  { name: "Western Area Urban", region: "Western Area", ...geo(8.45, -13.22) },
  { name: "Western Area Rural", region: "Western Area", ...geo(8.30, -13.10) },
  { name: "Kambia District", region: "North West Province", ...geo(9.20, -12.85) },
  { name: "Karene District", region: "North West Province", ...geo(9.35, -12.35) },
  { name: "Port Loko District", region: "North West Province", ...geo(8.75, -12.75) },
  { name: "Bombali District", region: "Northern Province", ...geo(9.25, -12.05) },
  { name: "Tonkolili District", region: "Northern Province", ...geo(8.70, -11.85) },
  { name: "Koinadugu District", region: "Northern Province", ...geo(9.35, -11.60) },
  { name: "Falaba District", region: "Northern Province", ...geo(9.72, -11.55) },
  { name: "Bo District", region: "Southern Province", ...geo(7.90, -11.80) },
  { name: "Bonthe District", region: "Southern Province", ...geo(7.50, -12.40) },
  { name: "Moyamba District", region: "Southern Province", ...geo(8.05, -12.50) },
  { name: "Pujehun District", region: "Southern Province", ...geo(7.30, -11.60) },
  { name: "Kenema District", region: "Eastern Province", ...geo(7.85, -11.15) },
  { name: "Kailahun District", region: "Eastern Province", ...geo(8.10, -10.70) },
  { name: "Kono District", region: "Eastern Province", ...geo(8.70, -10.95) }
];

const DAY_NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const MON_TO_SAT = [1, 2, 3, 4, 5, 6];
const EVERY_DAY = [0, 1, 2, 3, 4, 5, 6];

/* 2. FARMERS ------------------------------------------------------------- */
const FARMERS = [
  {
    id: "green-valley-farm", type: "farmer",
    name: "Green Valley Farm", owner: "Grace Kallon", ownerRole: "Founder & head grower",
    avatar: "photo-1507152832244-10d45c7eda57", cover: "photo-1592982537447-7440770cbfc9",
    tagline: "Organic tomatoes and chillies, picked at dawn",
    area: "Western Area Rural", address: "Plot 7, Valley Road, Grafton", ...geo(8.4, -13.14),
    since: 2009, joined: 2021, size: "12 hectares", verified: true, organic: true,
    response: "within 1 hour", phone: "",
    orders: 2140, repeat: 78, onTime: 98, ratingCounts: [168, 24, 6, 1, 1],
    bio: [
      "Grace started Green Valley Farm on two hectares of family land in 2009. Today it covers twelve hectares of terraced beds along the valley floor, watered by a spring-fed drip system.",
      "Everything is grown without synthetic pesticides and picked in the cool of the early morning, so tomatoes reach the hub within hours of leaving the vine."
    ],
    practices: ["Certified organic since 2016", "Spring-fed drip irrigation", "Hand-picked before 6:00 a.m.", "Compost made on the farm"],
    extras: ["Spinach", "Okra", "Garden eggs", "Spring onions"],
    gallery: [
      { photo: "photo-1582284540020-8acbe03f4924", caption: "Vine-ripened tomatoes, ready for the morning run" },
      { photo: "photo-1621459555843-9a77f1d03fae", caption: "Harvesting leafy greens by hand" },
      { photo: "photo-1526346698789-22fd84314424", caption: "This week's chilli harvest" },
      { photo: "photo-1530836369250-ef72a3f5cda8", caption: "Planting out new seedlings" },
      { photo: "photo-1523348837708-15d4a09cfac2", caption: "Seedlings in the nursery shed" },
      { photo: "photo-1464226184884-fa280b87c399", caption: "A mixed crate for a restaurant order" }
    ],
    reviews: [
      { name: "Theresa Williams", profile: "mama-tees-veg-stall", role: "Street retailer", rating: 5, date: "2026-12-09", helpful: 14,
        text: "I've bought Grace's tomatoes for two years. They hold up all day on my stall without going soft, and customers come back asking for \"the valley ones\".",
        photos: ["photo-1582284540020-8acbe03f4924"] },
      { name: "Mohamed Kamara", role: "Verified buyer", rating: 5, date: "2026-11-27", helpful: 6,
        text: "Ordered 5 kg for a family event. Every tomato was firm and ripe, and the chillies were seriously hot. Pickup at Waterloo Hub was quick.",
        photos: ["photo-1526346698789-22fd84314424", "photo-1464226184884-fa280b87c399"],
        reply: "Thank you, Mohamed! Glad the chillies brought the heat." },
      { name: "Isatu Bangura", role: "Restaurant buyer", rating: 4, date: "2026-11-12", helpful: 3,
        text: "Excellent quality and fair prices. One crate arrived a little later than booked, but Grace called ahead to let us know." }
    ]
  },
  {
    id: "sunrise-fields", type: "farmer",
    name: "Sunrise Fields", owner: "Ibrahim Kamara", ownerRole: "Grower & co-owner",
    avatar: "photo-1522529599102-193c0d76b5b6", cover: "photo-1500382017468-9049fed747ef",
    tagline: "Sweet maize and red onions from the Bombali plains",
    area: "Bombali District", address: "Km 12, Makeni–Kabala Road", ...geo(9.0, -11.98),
    since: 2014, joined: 2022, size: "30 hectares", verified: true, organic: false,
    response: "within 3 hours", phone: "",
    orders: 1580, repeat: 71, onTime: 96, ratingCounts: [96, 30, 7, 2, 1],
    bio: [
      "Ibrahim and his brother farm thirty hectares of open plains north of Makeni. Maize goes in with the first rains and is followed by onions in the dry season.",
      "Most of the sweet maize goes straight to street roasters in Makeni and Freetown, so it is picked young and delivered the same day for the sweetest cobs."
    ],
    practices: ["Crop rotation with legumes", "Solar-powered irrigation", "Onions cured for three weeks", "Harvest to hub in under 24 hours"],
    extras: ["Groundnuts", "Cowpeas", "Sorghum", "Watermelon"],
    gallery: [
      { photo: "photo-1629570585008-27e194a5d0f8", caption: "Fresh-picked sweet maize" },
      { photo: "photo-1625246333195-78d9c38ad449", caption: "Maize standing tall after the rains" },
      { photo: "photo-1618512496248-a07fe83aa8cb", caption: "Red onions, cured and sorted" },
      { photo: "photo-1551754655-cd27e38d2076", caption: "Cobs bundled for the street roasters" },
      { photo: "photo-1586771107445-d3ca888129ff", caption: "New rows planted for the next harvest" },
      { photo: "photo-1717702576954-c07131c54169", caption: "Preparing the plains for planting" }
    ],
    reviews: [
      { name: "Musa Conteh", profile: "roast-and-go-maize", role: "Street retailer", rating: 5, date: "2026-12-11", helpful: 11,
        text: "The sweetest maize I can buy. My customers can taste the difference when it's picked the same morning, and Ibrahim never misses a delivery.",
        photos: ["photo-1551754655-cd27e38d2076"] },
      { name: "Theresa Williams", profile: "mama-tees-veg-stall", role: "Street retailer", rating: 5, date: "2026-11-30", helpful: 4,
        text: "Their red onions keep for weeks without sprouting. Good weight in every bag." },
      { name: "Aminata Conteh", role: "Verified buyer", rating: 4, date: "2026-11-08", helpful: 2,
        text: "Great maize for roasting at home. A couple of cobs were small, but the price more than made up for it.",
        reply: "Thanks Aminata. We've started grading cobs by size so every bag is even." }
    ]
  },
  {
    id: "happy-hen-poultry", type: "farmer",
    name: "Happy Hen Poultry", owner: "Esther Bangura", ownerRole: "Owner",
    avatar: "photo-1611432579699-484f7990b127", cover: "photo-1548550023-2bdb3c5beed7",
    tagline: "Free-range eggs, collected and graded by hand every day",
    area: "Port Loko District", address: "Hen House Lane, Lunsar", ...geo(8.69, -12.52),
    since: 2016, joined: 2021, size: "4 hectares · 2,400 hens", verified: true, organic: false,
    response: "within 30 minutes", phone: "",
    orders: 3120, repeat: 84, onTime: 99, ratingCounts: [190, 18, 3, 0, 0],
    bio: [
      "Esther keeps 2,400 free-range hens on four hectares of pasture outside Lunsar. The birds are out from sunrise and back in the houses at dusk.",
      "Eggs are collected twice a day, checked over a candling lamp and graded by hand, so every tray that leaves the farm is clean, whole and less than two days old."
    ],
    practices: ["Free-range, outdoors from sunrise", "Eggs candled and graded by hand", "Collected twice a day", "Monthly visits from the vet"],
    extras: ["Duck eggs", "Quail eggs", "Hen-house compost"],
    gallery: [
      { photo: "photo-1506976785307-8732e854ad03", caption: "Trays graded and ready to go" },
      { photo: "photo-1582722872445-44dc5f7e3c8f", caption: "Today's first collection" },
      { photo: "photo-1548550023-2bdb3c5beed7", caption: "One of our 2,400 hens" },
      { photo: "photo-1498654077810-12c21d4d6dc3", caption: "Large brown eggs, sorted by size" }
    ],
    reviews: [
      { name: "Fatima Kamara", profile: "eastside-corner-kiosk", role: "Street retailer", rating: 5, date: "2026-12-12", helpful: 17,
        text: "Not a single cracked egg in six months of orders. Esther's trays sell out at my kiosk before the 8 o'clock bus.",
        photos: ["photo-1506976785307-8732e854ad03"] },
      { name: "Sophie Decker", profile: "morning-glory-breakfast", role: "Street retailer", rating: 5, date: "2026-11-25", helpful: 8,
        text: "Deep orange yolks and the shells peel cleanly when boiled. My breakfast customers notice." },
      { name: "Peter Kanu", role: "Verified buyer", rating: 4, date: "2026-11-03", helpful: 1,
        text: "Lovely fresh eggs at a fair price. I'd love a half-tray option for smaller households.",
        reply: "Good idea, Peter. Half trays are coming in January!" }
    ]
  },
  {
    id: "riverbend-orchard", type: "farmer",
    name: "Riverbend Orchard", owner: "Joseph Koroma", ownerRole: "Orchard manager",
    avatar: "photo-1741874299706-2b8e16839aaa", cover: "photo-1610832958506-aa56368176cf",
    tagline: "Plantain, oranges and tropical fruit from the river bend",
    area: "Kenema District", address: "River Farm Road, near Kenema", ...geo(7.95, -11.05),
    since: 2005, joined: 2021, size: "18 hectares", verified: true, organic: true,
    response: "within 2 hours", phone: "",
    orders: 2610, repeat: 80, onTime: 97, ratingCounts: [180, 46, 10, 2, 1],
    bio: [
      "Riverbend Orchard sits on rich alluvial soil where the river turns south. Joseph has managed the orchard for almost twenty years, growing plantain under a canopy of citrus trees.",
      "Fruit is picked to order rather than stored, which is why street juice sellers and fruit barrows from Kenema to Bo rely on Riverbend for their stock."
    ],
    practices: ["Certified organic", "River-fed irrigation", "Plantain and citrus grown together", "Fruit picked to order"],
    extras: ["Pawpaw", "Mangoes (in season)", "Limes", "Sweet bananas"],
    gallery: [
      { photo: "photo-1617631716600-6a454b430367", caption: "Plantain bunches ripening on the tree" },
      { photo: "photo-1611080626919-7cf5a9dbab5b", caption: "Thin-skinned sweet oranges" },
      { photo: "photo-1557800636-894a64c1696f", caption: "Fresh from the citrus rows" },
      { photo: "photo-1600271886742-f049cd451bba", caption: "Our oranges, juiced on the street by Fresh Squeeze" },
      { photo: "photo-1610832958506-aa56368176cf", caption: "A mixed tropical fruit box" }
    ],
    reviews: [
      { name: "Daniel Momoh", profile: "fresh-squeeze-juice-cart", role: "Street retailer", rating: 5, date: "2026-12-10", helpful: 12,
        text: "The best juice yield I've found anywhere. Thin skins, very sweet, and Joseph sorts out the soft ones before they leave the orchard.",
        photos: ["photo-1611080626919-7cf5a9dbab5b", "photo-1600271886742-f049cd451bba"] },
      { name: "Leo Macauley", profile: "leos-fruit-barrow", role: "Street retailer", rating: 5, date: "2026-11-21", helpful: 5,
        text: "My barrow is stocked almost entirely from Riverbend. The plantain ripens evenly, which means less waste for me." },
      { name: "Amina Sankoh", role: "Verified buyer", rating: 4, date: "2026-10-30", helpful: 2,
        text: "Plantain was perfect for frying after three days. Would be great to choose how ripe they are when ordering." }
    ]
  },
  {
    id: "cotton-tree-farmstead", type: "farmer",
    name: "Cotton Tree Farmstead", owner: "Thomas Rogers", ownerRole: "Third-generation farmer",
    avatar: "photo-1545830790-68595959c491", cover: "photo-1563514227147-6d2ff665a6a0",
    tagline: "Sweet potatoes and tubers from a third-generation family farm",
    area: "Moyamba District", address: "The Farmstead, Cotton Tree Road, Moyamba", ...geo(8.12, -12.4),
    since: 1987, joined: 2023, size: "9 hectares", verified: true, organic: true,
    response: "within 4 hours", phone: "",
    orders: 720, repeat: 66, onTime: 95, ratingCounts: [42, 15, 4, 1, 1],
    bio: [
      "Thomas took over the farmstead from his father, who took it over from his. The old cotton tree by the farmhouse gave the farm its name, and the family still saves seed from its own crop every year.",
      "Sweet potatoes are lifted by hand and cured for ten days before sale, which sweetens them and helps them keep for weeks."
    ],
    practices: ["Certified organic", "No-dig beds", "Tubers cured before sale", "Seed saved from our own crop"],
    extras: ["Cassava", "Yams", "Cocoyam", "Pumpkins"],
    gallery: [
      { photo: "photo-1730815048561-45df6f7f331d", caption: "Freshly lifted sweet potatoes" },
      { photo: "photo-1783553642630-792e38bf992a", caption: "Tubers sorted by size" },
      { photo: "photo-1518977676601-b53f82aba655", caption: "Potatoes from the lower field" },
      { photo: "photo-1416879595882-3373a0480b5b", caption: "Hand-turned soil in the no-dig beds" },
      { photo: "photo-1589923188900-85dae523342b", caption: "Weeding the young beds" }
    ],
    reviews: [
      { name: "Sophie Decker", profile: "morning-glory-breakfast", role: "Street retailer", rating: 5, date: "2026-12-06", helpful: 6,
        text: "These sweet potatoes fry up golden and sweet every time. Thomas always throws in a few extra for the road.",
        photos: ["photo-1730815048561-45df6f7f331d"] },
      { name: "Musa Conteh", profile: "roast-and-go-maize", role: "Street retailer", rating: 4, date: "2026-11-18", helpful: 3,
        text: "Great flavour on the grill. Sizes can vary a bit from week to week, so I order a little extra." },
      { name: "Hannah Thomas", role: "Verified buyer", rating: 5, date: "2026-10-26", helpful: 2,
        text: "Earthy, sweet and kept for nearly a month in my pantry. Lovely family to deal with.",
        reply: "Thank you, Hannah. Dad says hello!" }
    ]
  },
  {
    id: "meadow-dairy-co-op", type: "farmer",
    name: "Meadow Dairy Co-op", owner: "Mariama Jalloh", ownerRole: "Co-op chair",
    avatar: "photo-1531123897727-8f129e1688ce", cover: "photo-1500595046743-cd271d694d30",
    tagline: "Fresh milk from 14 grass-fed family herds",
    area: "Falaba District", address: "Co-op Collection Centre, Falaba", ...geo(9.72, -11.52),
    since: 2012, joined: 2021, size: "14 member farms · 310 cows", verified: true, organic: false,
    response: "within 1 hour", phone: "",
    orders: 2890, repeat: 82, onTime: 99, ratingCounts: [150, 20, 4, 1, 0],
    bio: [
      "Meadow Dairy is a cooperative of fourteen small family herds that share one collection centre, one cold room and one fair price per litre.",
      "Milk is chilled within two hours of milking and tested in the co-op's own lab before it is bottled, so every batch is safe, fresh and full-flavoured."
    ],
    practices: ["Grass-fed herds", "Chilled within 2 hours of milking", "Every batch lab-tested", "One fair price for every member"],
    extras: ["Natural yoghurt", "Butter", "Fresh cheese", "Ghee"],
    gallery: [
      { photo: "photo-1570042225831-d98fa7577f1e", caption: "Grazing on the high meadow" },
      { photo: "photo-1550583724-b2692b85b150", caption: "Morning milk, chilled and bottled" },
      { photo: "photo-1527153857715-3908f2bae5e8", caption: "One of this year's calves" },
      { photo: "photo-1495107334309-fcf20504a5ab", caption: "The meadows at sunset" },
      { photo: "photo-1546445317-29f4545e9d53", caption: "Say hello to Daisy" }
    ],
    reviews: [
      { name: "Fatima Kamara", profile: "eastside-corner-kiosk", role: "Street retailer", rating: 5, date: "2026-12-08", helpful: 9,
        text: "Cold, creamy and always on time at the East End hub. I've never had a batch turn early, even in the hot season.",
        photos: ["photo-1550583724-b2692b85b150"] },
      { name: "Sophie Decker", profile: "morning-glory-breakfast", role: "Street retailer", rating: 5, date: "2026-11-19", helpful: 4,
        text: "Makes the best milk tea. The co-op team is friendly and quick to answer messages." },
      { name: "Victor Johnson", role: "Verified buyer", rating: 4, date: "2026-11-02", helpful: 1,
        text: "Really fresh milk. I'd buy more if it came in a returnable glass bottle.",
        reply: "Glass bottles are on our 2027 plan. Thanks for the push, Victor!" }
    ]
  },
  {
    id: "lowland-paddy-growers", type: "farmer",
    name: "Lowland Paddy Growers", owner: "Abdul Turay", ownerRole: "Association secretary",
    avatar: "photo-1463453091185-61582044d556", cover: "photo-1574943320219-553eb213f72d",
    tagline: "Clean, stone-free local rice from 40 paddy farmers",
    area: "Bonthe District", address: "Paddy Growers' Mill, Mattru Jong", ...geo(7.62, -12.18),
    since: 2010, joined: 2022, size: "40 member farmers · 85 hectares", verified: true, organic: false,
    response: "within 3 hours", phone: "",
    orders: 1340, repeat: 69, onTime: 94, ratingCounts: [52, 30, 7, 2, 1],
    bio: [
      "Forty smallholders farm the flooded paddies near Mattru Jong and share a mill on the causeway. Abdul handles orders and quality for the whole association.",
      "Rice is milled in the week you order it, machine-cleaned twice to remove stones and husk, then bagged in 5, 25 and 50 kg sacks."
    ],
    practices: ["Stone-free, cleaned twice", "Milled the week you order", "Bagged in 5, 25 and 50 kg", "Fair pricing for every member"],
    extras: ["Parboiled rice", "Brown rice", "Rice bran", "Fonio"],
    gallery: [
      { photo: "photo-1574943320219-553eb213f72d", caption: "Preparing the paddies for planting" },
      { photo: "photo-1586201375761-83865001e31c", caption: "Long-grain rice, freshly milled" },
      { photo: "photo-1505471768190-275e2ad7b3f9", caption: "Transplanting seedlings by hand" },
      { photo: "photo-1710149484964-d966b771c204", caption: "Checking the grain before milling" },
      { photo: "photo-1535379453347-1ffd615e2e08", caption: "Harvest season in Bonthe District" }
    ],
    reviews: [
      { name: "Fatima Kamara", profile: "eastside-corner-kiosk", role: "Street retailer", rating: 4, date: "2026-12-02", helpful: 5,
        text: "Clean rice, no stones, and customers say it cooks up fluffy. Delivery was a day late once during the harvest rush." },
      { name: "Joseph Fofanah", role: "Restaurant buyer", rating: 5, date: "2026-11-16", helpful: 7,
        text: "We switched our whole kitchen to Lowland rice. Better flavour than imported, and we know exactly where it comes from.",
        photos: ["photo-1586201375761-83865001e31c"],
        reply: "Thank you, Joseph. It's great to have your kitchen on board." },
      { name: "Mary Collier", role: "Verified buyer", rating: 4, date: "2026-10-28", helpful: 1,
        text: "Good value 25 kg bag. Would love a smaller 2 kg bag to try the brown rice first." }
    ]
  },
  {
    id: "highland-greens", type: "farmer",
    name: "Highland Greens", owner: "Hawa Kargbo", ownerRole: "Owner & grower",
    avatar: "photo-1530507629858-e4977d30e9e0", cover: "photo-1529313780224-1a12b68bed16",
    tagline: "Crisp cabbage and cool-climate greens from the hills",
    area: "Koinadugu District", address: "Hilltop Terrace 3, Kabala", ...geo(9.56, -11.58),
    since: 2018, joined: 2023, size: "6 hectares", verified: true, organic: true,
    response: "within 2 hours", phone: "",
    orders: 610, repeat: 72, onTime: 96, ratingCounts: [28, 11, 3, 1, 1],
    bio: [
      "High in the hills around Kabala the air stays cool all year, which is perfect for cabbage, lettuce and carrots. Hawa farms six hectares of rain-fed terraces cut into the hillside.",
      "Greens travel down the mountain in an insulated truck early each morning, so they arrive at the hub as crisp as when they were cut."
    ],
    practices: ["Certified organic", "Grown at 1,200 m altitude", "Rain-fed terraces", "Insulated truck to the hub"],
    extras: ["Lettuce", "Carrots", "Irish potatoes", "Kale"],
    gallery: [
      { photo: "photo-1697346327617-c333613a349a", caption: "Cabbage heads, tightly packed" },
      { photo: "photo-1529313780224-1a12b68bed16", caption: "Lettuce rows on the upper terrace" },
      { photo: "photo-1540420773420-3366772f4999", caption: "Salad greens from the terraces" },
      { photo: "photo-1516253593875-bd7ba052fbc5", caption: "Seedlings in the hill greenhouse" },
      { photo: "photo-1509099381441-ea3c0cf98b94", caption: "Planting out the terraces" }
    ],
    reviews: [
      { name: "Theresa Williams", profile: "mama-tees-veg-stall", role: "Street retailer", rating: 5, date: "2026-12-07", helpful: 6,
        text: "Hawa's cabbages are heavy and tight, and they stay fresh on my stall for days. Worth every cent.",
        photos: ["photo-1697346327617-c333613a349a"] },
      { name: "Clara Nicol", role: "Restaurant buyer", rating: 5, date: "2026-11-22", helpful: 3,
        text: "The lettuce is the crispest we have found. Delivery to Makeni Hub is always early." },
      { name: "Ben Sesay", role: "Verified buyer", rating: 4, date: "2026-11-05", helpful: 1,
        text: "Great quality greens. It's a long way down the mountain, so order a day ahead in the rainy season." }
    ]
  },
  {
    id: "busy-bee-apiary", type: "farmer",
    name: "Busy Bee Apiary", owner: "Samuel Cole", ownerRole: "Beekeeper",
    avatar: "photo-1492562080023-ab3db95bfbce", cover: "photo-1473973266408-ed4e27abdd47",
    tagline: "Raw wildflower honey from hives on the eastern hills",
    area: "Kailahun District", address: "Apiary Track, Kailahun", ...geo(8.3, -10.62),
    since: 2015, joined: 2021, size: "220 hives", verified: true, organic: true,
    response: "within 1 hour", phone: "",
    orders: 1960, repeat: 88, onTime: 99, ratingCounts: [182, 6, 0, 0, 0],
    bio: [
      "Samuel keeps 220 hives on the hills around Kailahun, where the bees forage on native flowers, sunflowers and citrus blossom from nearby orchards.",
      "The honey is never heated or filtered, only strained and hand-bottled in small batches, so it keeps all of its natural flavour and pollen."
    ],
    practices: ["Raw and unfiltered", "Hives beside wildflower meadows", "No sugar feeding", "Hand-bottled in small batches"],
    extras: ["Beeswax", "Honeycomb", "Propolis", "Bee pollen"],
    gallery: [
      { photo: "photo-1473973266408-ed4e27abdd47", caption: "Checking the hives on the east slope" },
      { photo: "photo-1587049352851-8d4e89133924", caption: "Wildflower honey in 500 g jars" },
      { photo: "photo-1568526381923-caf3fd520382", caption: "A forager at work" },
      { photo: "photo-1558642452-9d2a7deb7f62", caption: "Thick, slow-pouring honey" },
      { photo: "photo-1471943311424-646960669fbc", caption: "Small-batch bottling" },
      { photo: "photo-1597848212624-a19eb35e2651", caption: "Sunflowers planted beside the hives" }
    ],
    reviews: [
      { name: "Daniel Momoh", profile: "fresh-squeeze-juice-cart", role: "Street retailer", rating: 5, date: "2026-12-13", helpful: 10,
        text: "My honey-ginger shots only work because of Samuel's honey. Thick, floral and never runny.",
        photos: ["photo-1558642452-9d2a7deb7f62"] },
      { name: "Sophie Decker", profile: "morning-glory-breakfast", role: "Street retailer", rating: 5, date: "2026-11-29", helpful: 5,
        text: "Honey bread is now our best seller. Customers ask where the honey comes from every day." },
      { name: "Nadia Koroma", role: "Verified buyer", rating: 5, date: "2026-11-10", helpful: 4,
        text: "Hands down the best honey I've tasted. Beautiful jars too. Bought three more as gifts.",
        photos: ["photo-1587049352851-8d4e89133924"],
        reply: "That's so kind, Nadia. The bees thank you!" }
    ]
  }
];

/* 3. STREET RETAILERS ---------------------------------------------------- */
/* sells: what is on the stall. product links to PRODUCTS, so the farms that
   supply each retailer are worked out automatically. */
const RETAILERS = [
  {
    id: "mama-tees-veg-stall", type: "retailer",
    name: "Mama Tee's Veg Stall", owner: "Theresa Williams", ownerRole: "Owner",
    avatar: "photo-1580489944761-15a19d654956", cover: "photo-1488459716781-31db52582fe9",
    stallType: "Market stall", tagline: "The freshest vegetable stall in Big Market",
    area: "Central Freetown", address: "Stall 14, Row C, Big Market, Wallace Johnson Street", ...geo(8.483, -13.24),
    landmark: "Look for the green umbrella in Row C, near the Wallace Johnson Street entrance.",
    since: 2011, joined: 2021, verified: true, response: "within 1 hour", phone: "",
    hours: { days: MON_TO_SAT, open: "06:00", close: "18:30" },
    payment: ["Cash", "Mobile money"], customers: "About 150 a day",
    orders: 412, ratingCounts: [88, 14, 3, 1, 0],
    bio: [
      "Everyone in Big Market knows Mama Tee. Theresa has run Stall 14 for fifteen years and buys almost all of her vegetables directly from FarmGate farms.",
      "She collects from Freetown Central Hub before sunrise, so her tomatoes, peppers and greens are on the stall within an hour of arriving from the farm."
    ],
    sells: [
      { product: "tomato", label: "Tomatoes", price: 20, unit: "heap (about 400 g)" },
      { product: "peppers", label: "Hot chilli peppers", price: 10, unit: "cup" },
      { product: "onions", label: "Red onions", price: 15, unit: "heap" },
      { product: "cabbage", label: "Green cabbage", price: 35, unit: "head" }
    ],
    gallery: [
      { photo: "photo-1488459716781-31db52582fe9", caption: "The stall on a Saturday morning" },
      { photo: "photo-1550989460-0adf9ea622e2", caption: "Fresh in from the hub today" },
      { photo: "photo-1611693424421-3db00de93a89", caption: "Greens from Highland Greens" },
      { photo: "photo-1572402123736-c79526db405a", caption: "Choosing the best heap" },
      { photo: "photo-1533900298318-6b8da08a523e", caption: "Big Market at opening time" }
    ],
    reviews: [
      { name: "Adama Conteh", role: "Regular customer", rating: 5, date: "2026-12-12", helpful: 9,
        text: "Mama Tee always picks out the best heap for me and tells me which farm it came from. The tomatoes are miles better than the supermarket.",
        photos: ["photo-1550989460-0adf9ea622e2"] },
      { name: "Grace Kallon", profile: "green-valley-farm", role: "Supplier", rating: 5, date: "2026-11-28", helpful: 4,
        text: "Theresa collects at 5:30 sharp every Tuesday and Friday and always pays on time. A pleasure to supply." },
      { name: "Joel Wright", role: "Customer", rating: 5, date: "2026-11-14", helpful: 2,
        text: "Friendly, fair prices and happy to split a heap if you only need a little." },
      { name: "Yusufu Bah", role: "Customer", rating: 4, date: "2026-10-31", helpful: 1,
        text: "Great produce. It gets very busy on Saturdays, so go early for the best choice." }
    ]
  },
  {
    id: "fresh-squeeze-juice-cart", type: "retailer",
    name: "Fresh Squeeze Juice Cart", owner: "Daniel Momoh", ownerRole: "Owner",
    avatar: "photo-1531384441138-2736e62e0919", cover: "photo-1600271886742-f049cd451bba",
    stallType: "Juice cart", tagline: "Orange juice pressed in front of you",
    area: "Bo", address: "Bo town centre, by the main lorry park", ...geo(7.985, -11.72),
    landmark: "The bright orange cart beside the lorry park entrance.",
    since: 2019, joined: 2022, verified: true, response: "within 2 hours", phone: "",
    hours: { days: EVERY_DAY, open: "07:00", close: "17:00" },
    payment: ["Cash", "Mobile money", "Card"], customers: "About 200 cups a day",
    orders: 296, ratingCounts: [61, 15, 3, 1, 0],
    bio: [
      "Daniel built his juice cart by hand in 2019 and parks it on the river promenade every day of the week.",
      "Every cup is pressed to order from Riverbend oranges, and his honey-ginger shots use raw honey from Busy Bee Apiary."
    ],
    sells: [
      { product: "oranges", label: "Fresh orange juice", price: 20, unit: "350 ml cup" },
      { product: "honey", label: "Honey-ginger shot", price: 15, unit: "shot" },
      { product: "oranges", label: "Bag of 6 oranges", price: 25, unit: "bag" }
    ],
    gallery: [
      { photo: "photo-1600271886742-f049cd451bba", caption: "Pressed to order, every cup" },
      { photo: "photo-1611080626919-7cf5a9dbab5b", caption: "Oranges from Riverbend Orchard" },
      { photo: "photo-1557800636-894a64c1696f", caption: "Only the juiciest make the cut" },
      { photo: "photo-1587049352851-8d4e89133924", caption: "Busy Bee honey for the ginger shots" }
    ],
    reviews: [
      { name: "Fatmata Sesay", role: "Customer", rating: 5, date: "2026-12-14", helpful: 7,
        text: "My morning stop on the walk to work. Freshly pressed, never watered down, and Daniel remembers everyone's order.",
        photos: ["photo-1600271886742-f049cd451bba"] },
      { name: "Joseph Koroma", profile: "riverbend-orchard", role: "Supplier", rating: 5, date: "2026-11-24", helpful: 3,
        text: "Daniel orders ahead so we can pick to order. Reliable partner and always on time at the hub." },
      { name: "Tom Davies", role: "Customer", rating: 4, date: "2026-11-09", helpful: 1,
        text: "Great juice. There can be a queue at lunchtime, but it moves quickly." }
    ]
  },
  {
    id: "eastside-corner-kiosk", type: "retailer",
    name: "Eastside Corner Kiosk", owner: "Fatima Kamara", ownerRole: "Owner",
    avatar: "photo-1567532939604-b6b5b0db2604", cover: "photo-1542838132-92c53300491e",
    stallType: "Kiosk", tagline: "Eggs, milk and rice for the morning commute",
    area: "East End, Freetown", address: "Kiosk 3, Kissy Road bus stop", ...geo(8.478, -13.175),
    landmark: "Next to the Kissy Road bus stop.",
    since: 2017, joined: 2021, verified: true, response: "within 1 hour", phone: "",
    hours: { days: MON_TO_SAT, open: "05:00", close: "20:00" },
    payment: ["Cash", "Mobile money"], customers: "About 120 a day",
    orders: 538, ratingCounts: [40, 18, 5, 1, 1],
    bio: [
      "Fatima's kiosk opens before the first bus leaves Kissy Road and stays open until the last commuters head home.",
      "She sells farm-fresh basics by the piece, the cup or the tray, so customers can buy exactly what they need for the day."
    ],
    sells: [
      { product: "eggs", label: "Farm eggs", price: 6, unit: "each" },
      { product: "milk", label: "Fresh cow milk", price: 35, unit: "litre" },
      { product: "rice", label: "Local rice", price: 10, unit: "cup (about 250 g)" },
      { product: "eggs", label: "Tray of 30 eggs", price: 165, unit: "tray" }
    ],
    gallery: [
      { photo: "photo-1542838132-92c53300491e", caption: "Stocked before the first bus" },
      { photo: "photo-1506976785307-8732e854ad03", caption: "Eggs from Happy Hen Poultry" },
      { photo: "photo-1550583724-b2692b85b150", caption: "Milk from Meadow Dairy Co-op" },
      { photo: "photo-1586201375761-83865001e31c", caption: "Rice sold by the cup" },
      { photo: "photo-1535202610320-919f9b13de77", caption: "The morning delivery from the hub" }
    ],
    reviews: [
      { name: "Ibrahim Sesay", role: "Commuter", rating: 5, date: "2026-12-11", helpful: 6,
        text: "Open at 5 a.m. when I catch my bus. Eggs and milk are always fresh, and paying by mobile money is easy." },
      { name: "Esther Bangura", profile: "happy-hen-poultry", role: "Supplier", rating: 5, date: "2026-11-26", helpful: 3,
        text: "Fatima has ordered every week for two years without missing a single payment. Highly recommended partner." },
      { name: "Rita Johnson", role: "Customer", rating: 4, date: "2026-11-15", helpful: 2,
        text: "Handy for buying a few eggs at a time. Prices are fair for the bus park." },
      { name: "Kadiatu Bah", role: "Customer", rating: 3, date: "2026-10-29", helpful: 4,
        text: "Good products, but the milk sometimes sells out by 8 a.m. Wish she stocked a bit more.",
        reply: "Thanks Kemi. I've doubled my Friday milk order so there's more to go round." }
    ]
  },
  {
    id: "roast-and-go-maize", type: "retailer",
    name: "Roast & Go Maize Corner", owner: "Musa Conteh", ownerRole: "Owner & grill master",
    avatar: "photo-1566492031773-4f4e44671857", cover: "photo-1551754655-cd27e38d2076",
    stallType: "Street grill", tagline: "Charcoal-roasted maize, plantain and sweet potato",
    area: "Makeni", address: "Lorry park corner, Makeni", ...geo(8.9, -12.03),
    landmark: "Follow the smoke: the grill is beside the lorry park gate.",
    since: 2013, joined: 2021, verified: true, response: "within 3 hours", phone: "",
    hours: { days: MON_TO_SAT, open: "11:00", close: "21:00" },
    payment: ["Cash", "Mobile money"], customers: "About 300 cobs a day",
    orders: 640, ratingCounts: [120, 22, 4, 1, 1],
    bio: [
      "Musa has been roasting maize on the same Makeni corner for over a decade. His charcoal grill is a landmark for workers heading home.",
      "He buys young, sweet maize from Sunrise Fields, plantain from Riverbend and sweet potatoes from Cotton Tree, all collected at Makeni Hub."
    ],
    sells: [
      { product: "maize", label: "Roasted maize cob", price: 10, unit: "cob" },
      { product: "plantain", label: "Roasted plantain", price: 15, unit: "piece" },
      { product: "sweet-potato", label: "Roasted sweet potato", price: 15, unit: "piece" },
      { product: "maize", label: "Boiled maize", price: 10, unit: "cob" }
    ],
    gallery: [
      { photo: "photo-1551754655-cd27e38d2076", caption: "Cobs ready for the grill" },
      { photo: "photo-1629570585008-27e194a5d0f8", caption: "Sweet maize from Sunrise Fields" },
      { photo: "photo-1555939594-58d7cb561ad1", caption: "The evening grill in full swing" },
      { photo: "photo-1617631716600-6a454b430367", caption: "Plantain from Riverbend Orchard" },
      { photo: "photo-1730815048561-45df6f7f331d", caption: "Sweet potatoes from Cotton Tree Farmstead" }
    ],
    reviews: [
      { name: "Lamin Jallow", role: "Regular customer", rating: 5, date: "2026-12-13", helpful: 12,
        text: "Smoky, sweet and only Le 10. Musa's roasted maize is the best way to end a long shift.",
        photos: ["photo-1551754655-cd27e38d2076"] },
      { name: "Ibrahim Kamara", profile: "sunrise-fields", role: "Supplier", rating: 5, date: "2026-11-27", helpful: 4,
        text: "Musa takes 300 cobs a day from us and pays every Friday without fail. Great partner." },
      { name: "Christiana Grant", role: "Customer", rating: 5, date: "2026-11-13", helpful: 2,
        text: "Tried the roasted plantain with pepper sauce. Incredible. Will be back." },
      { name: "Sam Kargbo", role: "Customer", rating: 4, date: "2026-10-27", helpful: 1,
        text: "Excellent food. It can get smoky if you stand downwind, so order and step back!" }
    ]
  },
  {
    id: "leos-fruit-barrow", type: "retailer",
    name: "Leo's Fruit Barrow", owner: "Leo Macauley", ownerRole: "Owner",
    avatar: "photo-1507003211169-0a1dd7228f2d", cover: "photo-1604124900062-cf98463691ee",
    stallType: "Fruit barrow", tagline: "Ripe fruit, wheeled to your street corner",
    area: "Kenema", address: "Kenema main market (mornings) and Hangha Road (afternoons)", ...geo(7.9, -11.17),
    landmark: "Mornings at Kenema main market, afternoons on Hangha Road.",
    since: 2020, joined: 2023, verified: true, response: "within 2 hours", phone: "",
    hours: { days: MON_TO_SAT, open: "07:00", close: "16:00" },
    payment: ["Cash", "Mobile money"], customers: "About 90 a day",
    orders: 184, ratingCounts: [34, 8, 2, 0, 0],
    bio: [
      "Leo pushes his barrow through Kenema main market every morning and moves to Hangha Road for the lunchtime crowd.",
      "He restocks twice a day from Kenema Hub, so the fruit on the barrow is always ripe and never bruised from sitting in the sun."
    ],
    sells: [
      { product: "oranges", label: "Sweet oranges", price: 5, unit: "each" },
      { product: "plantain", label: "Ripe plantain", price: 40, unit: "hand" },
      { product: "oranges", label: "Peeled orange halves", price: 3, unit: "piece" }
    ],
    gallery: [
      { photo: "photo-1604124900062-cf98463691ee", caption: "Set up for the morning trade" },
      { photo: "photo-1552825898-09a497ef3aff", caption: "Fruit crates, restocked twice a day" },
      { photo: "photo-1611080626919-7cf5a9dbab5b", caption: "Riverbend oranges" },
      { photo: "photo-1758767055025-0e53dc74f985", caption: "Afternoon trade on Hangha Road" }
    ],
    reviews: [
      { name: "Nora Wilson", role: "Customer", rating: 5, date: "2026-12-10", helpful: 5,
        text: "Peeled orange halves on a hot day are a lifesaver. Leo is always cheerful and the fruit is spotless." },
      { name: "Joseph Koroma", profile: "riverbend-orchard", role: "Supplier", rating: 5, date: "2026-11-20", helpful: 2,
        text: "Leo is one of our most careful buyers. He handles the fruit gently and it shows." },
      { name: "Isha Conteh", role: "Customer", rating: 4, date: "2026-11-06", helpful: 1,
        text: "Lovely fruit. It took me a while to find the barrow in the afternoon; Hangha Road is the spot." }
    ]
  },
  {
    id: "morning-glory-breakfast", type: "retailer",
    name: "Morning Glory Breakfast Stand", owner: "Sophie Decker", ownerRole: "Owner & cook",
    avatar: "photo-1494790108377-be9c29b29330", cover: "photo-1582722872445-44dc5f7e3c8f",
    stallType: "Breakfast stand", tagline: "Hot breakfasts made with farm-fresh eggs and milk",
    area: "Waterloo", address: "Main Road, opposite the Waterloo lorry park", ...geo(8.355, -13.05),
    landmark: "Yellow awning across the road from the hub entrance.",
    since: 2016, joined: 2022, verified: true, response: "within 1 hour", phone: "",
    hours: { days: MON_TO_SAT, open: "05:30", close: "11:30" },
    payment: ["Cash", "Mobile money"], customers: "About 180 breakfasts a day",
    orders: 455, ratingCounts: [72, 9, 2, 0, 1],
    bio: [
      "Sophie serves hot breakfasts to hub workers, drivers and commuters from her stand on Main Road, Waterloo.",
      "Everything is cooked from FarmGate ingredients collected across the road at Waterloo Hub: eggs from Happy Hen, milk from Meadow Dairy, honey from Busy Bee and sweet potatoes from Cotton Tree."
    ],
    sells: [
      { product: "eggs", label: "Boiled eggs (2)", price: 15, unit: "plate" },
      { product: "milk", label: "Hot milk tea", price: 10, unit: "cup" },
      { product: "honey", label: "Bread with honey", price: 15, unit: "slice" },
      { product: "sweet-potato", label: "Fried sweet potato", price: 20, unit: "portion" }
    ],
    gallery: [
      { photo: "photo-1582722872445-44dc5f7e3c8f", caption: "Eggs from Happy Hen, collected this morning" },
      { photo: "photo-1550583724-b2692b85b150", caption: "Milk for the morning tea" },
      { photo: "photo-1587049352851-8d4e89133924", caption: "Busy Bee honey for the honey bread" },
      { photo: "photo-1730815048561-45df6f7f331d", caption: "Cotton Tree sweet potatoes, ready to fry" }
    ],
    reviews: [
      { name: "Moses Tarawally", role: "Hub driver", rating: 5, date: "2026-12-14", helpful: 8,
        text: "Two boiled eggs, fried sweet potato and a milk tea before my first run. Best breakfast in Waterloo for under Le 50.",
        photos: ["photo-1582722872445-44dc5f7e3c8f"] },
      { name: "Samuel Cole", profile: "busy-bee-apiary", role: "Supplier", rating: 5, date: "2026-11-23", helpful: 3,
        text: "Sophie tells every customer where her honey comes from. Couldn't ask for a better ambassador." },
      { name: "Ella Pratt", role: "Customer", rating: 4, date: "2026-11-11", helpful: 1,
        text: "Delicious and quick. Closes at 11:30, so don't plan on a late breakfast!" }
    ]
  }
];

/* Seeded profiles only (used to keep member profile addresses unique) */
const SEEDED_IDS = FARMERS.concat(RETAILERS).map(function (p) { return p.id; });

function getSeededProfile(id) {
  return SEEDED_IDS.indexOf(id) !== -1;
}

/* 6. MEMBER PROFILES ----------------------------------------------------- */
/* Farmers and street retailers who sign up get a public profile built from
   their account (js/account.js) and dashboard settings. */
const AREA_POSITIONS = {
  "Central Freetown": { region: "Western Area", ...geo(8.487, -13.236) },
  "East End, Freetown": { region: "Western Area", ...geo(8.470, -13.195) },
  "West End, Freetown": { region: "Western Area", ...geo(8.450, -13.265) },
  "Waterloo": { region: "Western Area", ...geo(8.338, -13.071) },
  "Lungi": { region: "North West Province", ...geo(8.616, -13.211) },
  "Port Loko": { region: "North West Province", ...geo(8.766, -12.787) },
  "Kambia": { region: "North West Province", ...geo(9.125, -12.917) },
  "Makeni": { region: "Northern Province", ...geo(8.882, -12.044) },
  "Magburaka": { region: "Northern Province", ...geo(8.723, -11.949) },
  "Kabala": { region: "Northern Province", ...geo(9.589, -11.553) },
  "Bo": { region: "Southern Province", ...geo(7.964, -11.739) },
  "Moyamba": { region: "Southern Province", ...geo(8.159, -12.433) },
  "Bonthe": { region: "Southern Province", ...geo(7.526, -12.505) },
  "Pujehun": { region: "Southern Province", ...geo(7.351, -11.721) },
  "Kenema": { region: "Eastern Province", ...geo(7.877, -11.190) },
  "Kailahun": { region: "Eastern Province", ...geo(8.278, -10.573) },
  "Koidu": { region: "Eastern Province", ...geo(8.644, -10.971) }
};

/* Area names from the first version of the site, for accounts saved before */
const OLD_AREA_NAMES = {
  "Market Square": "Central Freetown", "Eastside": "East End, Freetown", "Riverside": "Waterloo", "North Gate": "Makeni",
  "Green Valley": "Western Area Rural", "Meadowlands": "Port Loko District", "Sunrise Plains": "Bombali District",
  "Highlands": "Koinadugu District", "Wildflower Hills": "Kailahun District", "Cotton Tree": "Moyamba District",
  "Riverbend": "Kenema District", "Lowlands": "Bonthe District"
};

/** The region an area (district or town) belongs to, or "". */
function regionOf(area) {
  const name = OLD_AREA_NAMES[area] || area;
  const zone = MAP_ZONES.find(function (z) { return z.name === name; });
  return zone ? zone.region : AREA_POSITIONS[name] ? AREA_POSITIONS[name].region : "";
}

const COVER_CHOICES = {
  farmer: ["photo-1592982537447-7440770cbfc9", "photo-1500382017468-9049fed747ef", "photo-1529313780224-1a12b68bed16",
           "photo-1563514227147-6d2ff665a6a0", "photo-1625246333195-78d9c38ad449", "photo-1574943320219-553eb213f72d"],
  retailer: ["photo-1488459716781-31db52582fe9", "photo-1604124900062-cf98463691ee", "photo-1550989460-0adf9ea622e2",
             "photo-1533900298318-6b8da08a523e", "photo-1542838132-92c53300491e", "photo-1556360853-b581cf3c8eb2"]
};

/** Map position for a member: their area, nudged a little so pins don't overlap. */
function areaPosition(area, seed) {
  const name = OLD_AREA_NAMES[area] || area;
  const zone = MAP_ZONES.find(function (z) { return z.name === name; });
  const base = zone || AREA_POSITIONS[name] || CITY_CENTRE;
  let hash = 0;
  for (let i = 0; i < seed.length; i++) hash = (hash * 31 + seed.charCodeAt(i)) | 0;
  // Spread pins up to about 4 km around the place so they don't sit on top of each other
  return { x: base.x + (hash % 6), y: base.y + ((hash >> 5) % 5) };
}

function userProfiles() {
  if (typeof loadUsers !== "function") return [];
  return loadUsers().filter(function (u) { return u.role !== "buyer" && u.business && u.business.slug; }).map(function (u) {
    const b = Object.assign({}, u.business, { area: OLD_AREA_NAMES[u.business.area] || u.business.area });
    const isFarmer = u.role === "farmer";
    const joined = new Date(u.createdAt).getFullYear();
    const pos = areaPosition(b.area, u.id);
    const listings = loadListings().filter(function (l) { return l.ownerId === u.id && l.active; });
    const profile = {
      id: b.slug, type: u.role, userId: u.id, isMember: true,
      name: b.name, owner: u.name, ownerRole: isFarmer ? "Farmer" : "Owner",
      avatar: u.avatar || initialsAvatar(u.name, u.role),
      cover: b.cover || COVER_CHOICES[u.role][0],
      tagline: b.tagline || (isFarmer ? "Fresh produce from " + b.area : "Fresh food in " + b.area),
      area: b.area, address: b.address || b.area, x: pos.x, y: pos.y,
      since: Number(b.since) || joined, joined: joined,
      size: b.size || "Family farm", verified: Boolean(b.verification && b.verification.status === "verified"), organic: Boolean(b.organic),
      response: "within 1 day", phone: u.phone,
      orders: 0, repeat: null, onTime: null, ratingCounts: [0, 0, 0, 0, 0],
      bio: [b.about || (isFarmer
        ? u.name + " sells fresh produce on FarmGate from " + b.area + "."
        : u.name + " runs a street stall in " + b.area + " stocked with produce from FarmGate farms.")],
      practices: (b.practices && b.practices.length) ? b.practices : ["Fresh produce picked to order", "Delivered to the nearest FarmGate hub"],
      extras: b.extras || [],
      gallery: [{ photo: b.cover || COVER_CHOICES[u.role][0], caption: b.name }].concat(listings.slice(0, 5).map(function (l) {
        return { photo: l.photo, caption: l.name };
      })),
      reviews: []
    };
    if (!isFarmer) {
      profile.stallType = b.stallType || "Market stall";
      profile.landmark = b.landmark || "Ask for " + firstNameOf(u.name) + " at " + b.area + ".";
      profile.hours = b.hours || { days: MON_TO_SAT, open: "07:00", close: "18:00" };
      profile.payment = b.payment && b.payment.length ? b.payment : ["Cash", "Mobile money"];
      profile.customers = b.customers || "New stall";
      profile.sells = loadMenu(u.id).filter(function (m) { return m.active && getProduct(m.product); }).map(function (m) {
        return { product: m.product, label: m.label, price: m.price, unit: m.unit };
      });
    }
    return profile;
  });
}

userProfiles().forEach(function (p) {
  (p.type === "farmer" ? FARMERS : RETAILERS).push(p);
});

const PROFILES = FARMERS.concat(RETAILERS);

/* 4. HELPERS ------------------------------------------------------------- */

/** Find one profile by id. Returns undefined if it does not exist. */
function getProfile(id) {
  return PROFILES.find(function (p) { return p.id === id; });
}

function profileUrl(id) {
  return "profile.html?id=" + encodeURIComponent(id);
}

/** Square, face-centred photo for avatars, or a member's uploaded photo. */
function avatarUrl(id, size) {
  if (!id) return initialsAvatar("?");
  if (/^(data:|https?:|images\/)/.test(id)) return id;
  const px = size || 240;
  return "https://images.unsplash.com/" + id + "?auto=format&fit=crop&crop=faces&w=" + px + "&h=" + px + "&q=75";
}

/** A round avatar with initials, as an SVG image (for members without a photo). */
function initialsAvatar(name, role) {
  const colours = { farmer: ["#1e6b3a", "#f4a300"], retailer: ["#d98e00", "#10231a"], buyer: ["#134a27", "#ffffff"] };
  const c = colours[role] || colours.buyer;
  const svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><rect width="120" height="120" fill="' + c[0] + '"/>' +
    '<text x="60" y="60" dy=".35em" text-anchor="middle" font-family="Arial, sans-serif" font-size="48" font-weight="700" fill="' + c[1] + '">' +
    escapeHtml(initialsOf(name)) + "</text></svg>";
  return "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
}

/** Escape text before putting it into HTML (used for visitor reviews). */
function escapeHtml(text) {
  return String(text).replace(/[&<>"']/g, function (c) {
    return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
  });
}

/** Products a farmer sells in the marketplace (matched by farm name). */
function farmerProducts(farmer) {
  return PRODUCTS.filter(function (p) { return slugify(p.farmId || p.farm) === farmer.id; });
}

/** Farms that supply a retailer, worked out from what is on the stall. */
function retailerSuppliers(retailer) {
  const ids = [];
  retailer.sells.forEach(function (item) {
    const product = getProduct(item.product);
    const id = product ? slugify(product.farm) : null;
    if (id && ids.indexOf(id) === -1 && getProfile(id)) ids.push(id);
  });
  return ids.map(getProfile);
}

/** Street retailers that sell a farmer's produce. */
function farmerStockists(farmer) {
  return RETAILERS.filter(function (r) {
    return retailerSuppliers(r).indexOf(farmer) !== -1;
  });
}

/** Foods shown on cards: { name, photo } */
function profileFoods(profile) {
  if (profile.type === "farmer") {
    return farmerProducts(profile).map(function (p) { return { name: p.name, photo: p.photo }; });
  }
  const seen = [];
  return profile.sells.filter(function (item) {
    if (seen.indexOf(item.product) !== -1) return false;
    seen.push(item.product);
    return true;
  }).map(function (item) { return { name: item.label, photo: getProduct(item.product).photo }; });
}

/** Distance in km between two map points, as the crow flies. */
function mapDistance(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y) / MAP_UNITS_PER_KM;
}

function formatKm(km) {
  return (km < 10 ? km.toFixed(1) : Math.round(km)) + " km";
}

/** The pickup hub closest to a profile: { key, hub, km } */
function nearestHub(profile) {
  let best = null;
  Object.keys(HUBS).forEach(function (key) {
    const km = mapDistance(profile, HUBS[key]);
    if (!best || km < best.km) best = { key: key, hub: HUBS[key], km: km };
  });
  return best;
}

/* ---------- Ratings ---------- */

const REVIEWS_KEY = "fg-reviews";

/** Reviews visitors have written on this device: { profileId: [review, …] } */
function loadVisitorReviews() {
  try {
    const value = JSON.parse(localStorage.getItem(REVIEWS_KEY));
    return value && typeof value === "object" && !Array.isArray(value) ? value : {};
  } catch (e) {
    return {};
  }
}

function visitorReviewsFor(id) {
  const list = loadVisitorReviews()[id];
  return Array.isArray(list) ? list.filter(function (r) {
    return r && r.rating >= 1 && r.rating <= 5 && typeof r.text === "string";
  }) : [];
}

/**
 * Rating summary including visitor reviews.
 * @returns {{average:number, total:number, counts:number[]}} counts = [5★, 4★, 3★, 2★, 1★]
 */
function ratingSummary(profile) {
  const counts = profile.ratingCounts.slice();
  visitorReviewsFor(profile.id).forEach(function (r) { counts[5 - r.rating] += 1; });
  let total = 0;
  let sum = 0;
  counts.forEach(function (n, i) {
    total += n;
    sum += n * (5 - i);
  });
  return { average: total ? sum / total : 0, total: total, counts: counts };
}

/* ---------- Opening hours ---------- */

function toMinutes(time) {
  const parts = time.split(":");
  return Number(parts[0]) * 60 + Number(parts[1]);
}

/** "06:00" → "6:00 a.m.", "18:30" → "6:30 p.m." */
function formatTime(time) {
  const mins = toMinutes(time);
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  const hour12 = h % 12 === 0 ? 12 : h % 12;
  return hour12 + ":" + String(m).padStart(2, "0") + (h < 12 ? " a.m." : " p.m.");
}

/** [1,2,3,4,5,6] → "Mon–Sat" */
function daysLabel(days) {
  if (days.length === 7) return "Every day";
  const short = function (d) { return DAY_NAMES[d].slice(0, 3); };
  const isRun = days.every(function (d, i) { return i === 0 || d === days[i - 1] + 1; });
  return isRun ? short(days[0]) + "–" + short(days[days.length - 1]) : days.map(short).join(", ");
}

/** Is the stall open right now? { open, text, detail } */
function openStatus(hours, now) {
  now = now || new Date();
  const mins = now.getHours() * 60 + now.getMinutes();
  const today = now.getDay();
  const open = toMinutes(hours.open);
  const close = toMinutes(hours.close);

  if (hours.days.indexOf(today) !== -1 && mins >= open && mins < close) {
    return { open: true, text: "Open now", detail: "until " + formatTime(hours.close) };
  }
  for (let i = 0; i < 8; i++) {
    const day = (today + i) % 7;
    if (hours.days.indexOf(day) === -1 || (i === 0 && mins >= open)) continue;
    const when = i === 0 ? "" : i === 1 ? "tomorrow " : DAY_NAMES[day] + " ";
    return { open: false, text: "Closed", detail: "opens " + when + "at " + formatTime(hours.open) };
  }
  return { open: false, text: "Closed", detail: "" };
}

/** "4.8" or "New" when a seller has no ratings yet. */
function ratingValue(summary) {
  return summary.total ? summary.average.toFixed(1) : "New";
}

/* 5. SHARED UI ----------------------------------------------------------- */

const PROFILE_ICONS = {
  pin: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 21s7-6.2 7-12a7 7 0 0 0-14 0c0 5.8 7 12 7 12z"/><circle cx="12" cy="9" r="2.5"/></svg>',
  verified: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 1.5l2.6 1.9 3.2-.1 1 3.1 2.6 1.9-1 3.1 1 3.1-2.6 1.9-1 3.1-3.2-.1L12 22.5l-2.6-1.9-3.2.1-1-3.1-2.6-1.9 1-3.1-1-3.1 2.6-1.9 1-3.1 3.2.1z"/><path d="M8 12.2l2.6 2.6L16.2 9" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  farmer: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 21v-9"/><path d="M12 12C12 7 8 4 3 4c0 5 4 8 9 8z"/><path d="M12 14c0-4 3-7 9-7 0 4-3 7-9 7z"/></svg>',
  retailer: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 9l1.5-5h15L21 9"/><path d="M3 9a3 3 0 0 0 6 0 3 3 0 0 0 6 0 3 3 0 0 0 6 0"/><path d="M5 12v8h14v-8"/><path d="M10 20v-5h4v5"/></svg>',
  clock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
  arrow: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>'
};

const TYPE_LABELS = { farmer: "Farmer", retailer: "Street retailer" };

/** Partial-star rating, e.g. 4.7 fills 94% of five stars. */
function starMeter(rating, extraClass) {
  const value = Math.round(rating * 10) / 10;
  return '<span class="star-meter' + (extraClass ? " " + extraClass : "") + '" style="--rating:' + value +
    '" role="img" aria-label="Rated ' + value.toFixed(1) + ' out of 5"></span>';
}

/** One line about where to find a profile, e.g. "Western Area Rural · 9 km from Waterloo Hub" */
function locationLine(profile) {
  const near = nearestHub(profile);
  return profile.area + " · " + formatKm(near.km) + " from " + near.hub.name;
}

/** Status pill: open/closed for retailers, reply time for farmers. */
function statusPill(profile) {
  if (profile.type === "retailer") {
    const status = openStatus(profile.hours);
    return '<span class="status-pill' + (status.open ? " is-open" : "") + '">' + status.text +
      (status.detail ? " · " + status.detail : "") + "</span>";
  }
  return '<span class="status-pill status-pill--muted">' + PROFILE_ICONS.clock + "Replies " + profile.response + "</span>";
}

/**
 * Build a profile card (directory, "Meet our…" sections, similar profiles).
 * @param {object} profile - one item from PROFILES
 * @returns {HTMLElement}
 */
function createProfileCard(profile) {
  const card = document.createElement("article");
  card.className = "profile-card";
  card.dataset.profileId = profile.id;
  const summary = ratingSummary(profile);
  const foods = profileFoods(profile);

  card.innerHTML =
    '<div class="profile-card-cover">' +
      '<img src="' + photoUrl(profile.cover, 640) + '" alt="" width="640" height="360" loading="lazy">' +
      '<span class="type-chip type-chip--' + profile.type + '">' + PROFILE_ICONS[profile.type] + TYPE_LABELS[profile.type] + "</span>" +
      (profile.organic ? '<span class="badge profile-card-flag">Organic</span>' : "") +
    "</div>" +
    '<div class="profile-card-body">' +
      '<img class="profile-card-avatar" src="' + avatarUrl(profile.avatar, 160) + '" alt="" width="80" height="80" loading="lazy">' +
      '<h3 class="profile-card-title"><a href="' + profileUrl(profile.id) + '">' + profile.name + "</a>" +
        (profile.verified ? '<span class="verified" title="Verified by FarmGate">' + PROFILE_ICONS.verified + '<span class="visually-hidden">Verified by FarmGate</span></span>' : "") +
      "</h3>" +
      '<p class="profile-card-owner">' + profile.owner + " · " + (profile.type === "retailer" ? profile.stallType : profile.ownerRole) + "</p>" +
      (summary.total
        ? '<p class="profile-rating">' + starMeter(summary.average) + "<strong>" + summary.average.toFixed(1) + "</strong>" +
          "<span>(" + summary.total.toLocaleString() + " ratings)</span></p>"
        : '<p class="profile-rating"><span class="new-pill">New on FarmGate</span><span>No ratings yet</span></p>') +
      '<p class="profile-location">' + PROFILE_ICONS.pin + "<span>" + locationLine(profile) + "</span></p>" +
      '<p class="profile-card-tagline">' + profile.tagline + "</p>" +
      '<div class="food-strip">' +
        '<ul class="food-thumbs" aria-hidden="true">' +
          foods.slice(0, 4).map(function (f) {
            return '<li><img src="' + photoUrl(f.photo, 120) + '" alt="" width="44" height="44" loading="lazy"></li>';
          }).join("") +
        "</ul>" +
        '<p class="food-names"><span class="visually-hidden">' + (profile.type === "farmer" ? "Grows: " : "Sells: ") + "</span>" +
          (foods.length ? foods.map(function (f) { return f.name; }).join(", ") : (profile.type === "farmer" ? "Products coming soon" : "Menu coming soon")) + "</p>" +
      "</div>" +
      '<div class="profile-card-foot">' + statusPill(profile) +
        '<span class="text-link" aria-hidden="true">View profile ' + PROFILE_ICONS.arrow + "</span></div>" +
    "</div>";

  card.querySelectorAll("img").forEach(function (img) {
    img.addEventListener("error", function () { this.style.visibility = "hidden"; });
  });
  return card;
}

/* ---------- Region map (SVG) ---------- */

/* Simplified outline of Sierra Leone (latitude, longitude), clockwise from
   the coast at the Guinea border. */
const SL_OUTLINE = [
  [9.04, -13.30], [8.86, -13.22], [8.64, -13.25], [8.53, -13.16], [8.50, -13.30], [8.30, -13.26], [8.17, -13.17],
  [8.24, -13.05], [8.05, -12.92], [7.75, -12.98], [7.55, -12.95], [7.40, -12.60], [7.22, -12.20], [7.08, -11.85],
  [6.92, -11.50], [7.15, -11.25], [7.40, -11.05], [7.60, -10.80], [7.85, -10.60], [8.10, -10.40], [8.45, -10.28],
  [8.60, -10.50], [8.90, -10.70], [9.10, -10.95], [9.30, -11.20], [9.65, -11.35], [9.95, -11.55], [10.00, -11.90],
  [9.88, -12.25], [9.70, -12.55], [9.42, -12.80], [9.22, -13.05]
];

/* The five regions, simplified: outline points plus shared inland corners */
const MAP_REGIONS = (function () {
  const o = SL_OUTLINE;
  const w1 = [8.32, -12.98], w2 = [8.47, -12.98], w3 = [8.55, -13.08], b = [8.42, -12.62], c = [8.55, -12.30], d = [9.20, -12.15];
  const e = [8.30, -12.05], f = [8.30, -11.45], g = [8.80, -11.20], h = [7.95, -11.45], i = [7.45, -11.35];
  return [
    { name: "Western Area", tint: 1, label: [8.06, -13.82], shape: [o[3], o[4], o[5], o[6], o[7], w1, w2, w3] },
    { name: "North West", tint: 2, label: [9.22, -12.68], shape: o.slice(28, 32).concat([o[0], o[1], o[2], o[3], w3, w2, b, c, d]) },
    { name: "Northern", tint: 1, label: [9.42, -11.88], shape: o.slice(23, 29).concat([d, c, e, f, g]) },
    { name: "Eastern", tint: 2, label: [8.18, -10.86], shape: o.slice(15, 24).concat([g, f, h, i]) },
    { name: "Southern", tint: 3, label: [7.33, -12.15], shape: o.slice(7, 16).concat([i, h, f, e, c, b, w2, w1]) }
  ];
})();

/* Towns labelled on the map (latitude, longitude) */
const MAP_TOWNS = [
  { name: "Freetown", capital: true, at: [8.484, -13.234] }, { name: "Port Loko", at: [8.766, -12.787] },
  { name: "Kambia", at: [9.125, -12.917] }, { name: "Makeni", at: [8.882, -12.044] }, { name: "Kabala", at: [9.589, -11.553] },
  { name: "Koidu", at: [8.644, -10.971] }, { name: "Kailahun", at: [8.278, -10.573] }, { name: "Kenema", at: [7.877, -11.190] },
  { name: "Bo", at: [7.964, -11.739] }, { name: "Moyamba", at: [8.159, -12.433] }, { name: "Bonthe", at: [7.526, -12.505] },
  { name: "Pujehun", at: [7.351, -11.721] }
];

/* Main roads and rivers, simplified (latitude, longitude) */
const MAP_ROADS = [
  [[8.484, -13.234], [8.338, -13.071], [8.616, -12.967], [8.882, -12.044], [9.589, -11.553]],
  [[8.616, -12.967], [8.470, -12.220], [7.964, -11.739], [7.877, -11.190], [8.278, -10.573]],
  [[8.882, -12.044], [8.723, -11.949], [8.644, -10.971]],
  [[8.616, -12.967], [8.766, -12.787], [9.125, -12.917]],
  [[7.964, -11.739], [7.351, -11.721]],
  [[8.470, -12.220], [8.159, -12.433]]
];
const MAP_RIVERS = [
  [[9.40, -11.62], [9.10, -11.85], [8.85, -12.15], [8.62, -12.55], [8.58, -12.85], [8.56, -13.05]],
  [[8.75, -11.05], [8.40, -11.35], [8.05, -11.62], [7.75, -11.90], [7.55, -12.25], [7.50, -12.55]],
  [[8.35, -10.60], [8.00, -10.85], [7.70, -11.05], [7.35, -11.30], [7.02, -11.58]]
];

function mapPath(points, close) {
  return points.map(function (pt, n) {
    const xy = geo(pt[0], pt[1]);
    return (n ? "L" : "M") + xy.x + " " + xy.y;
  }).join(" ") + (close ? " Z" : "");
}

/* Background: sea, neighbouring countries, regions, rivers, roads and towns.
   Drawn as an SVG string; colours come from CSS so the map follows the dark theme. */
function mapTerrain() {
  const coast = mapPath(SL_OUTLINE.slice(0, 15));
  const sea = "M0 20 L127 89 L" + coast.slice(1) + " L470 480 L0 480 Z";
  const regions = MAP_REGIONS.map(function (r) {
    return '<path class="map-region map-region--' + r.tint + '" d="' + mapPath(r.shape, true) + '"><title>' + r.name + (r.name === "Western Area" ? "" : " Province") + "</title></path>";
  }).join("");
  const regionLabels = MAP_REGIONS.map(function (r) {
    const xy = geo(r.label[0], r.label[1]);
    return '<text class="map-zone-label" x="' + xy.x + '" y="' + xy.y + '">' + r.name.toUpperCase() + "</text>";
  }).join("");
  const towns = MAP_TOWNS.map(function (t) {
    const xy = geo(t.at[0], t.at[1]);
    return '<g class="map-town' + (t.capital ? " map-town--capital" : "") + '" transform="translate(' + xy.x + " " + xy.y + ')">' +
      (t.capital ? '<path d="M0 -6 L1.8 -1.9 L6 -1.9 L2.6 0.8 L3.8 5 L0 2.4 L-3.8 5 L-2.6 0.8 L-6 -1.9 L-1.8 -1.9 Z"/>' : '<circle r="3"/>') +
      '<text x="' + (t.capital ? -9 : 7) + '" y="4"' + (t.capital ? ' text-anchor="end"' : "") + ">" + t.name + "</text></g>";
  }).join("");
  const scaleKm = 50;
  const scaleLength = Math.round(scaleKm * MAP_UNITS_PER_KM);

  return '<rect class="map-abroad" width="800" height="480"/>' +
    '<path class="map-sea" d="' + sea + '"/>' +
    '<text class="map-sea-label" x="96" y="392">ATLANTIC</text><text class="map-sea-label" x="96" y="408">OCEAN</text>' +
    '<text class="map-country-label" x="640" y="92">GUINEA</text>' +
    '<text class="map-country-label" x="652" y="436">LIBERIA</text>' +
    '<g class="map-regions">' + regions + "</g>" +
    '<path class="map-border" d="' + mapPath(SL_OUTLINE, true) + '"/>' +
    '<g class="map-rivers">' + MAP_RIVERS.map(function (r) { return '<path class="map-river" d="' + mapPath(r) + '"/>'; }).join("") + "</g>" +
    '<g class="map-roads">' + MAP_ROADS.map(function (r) { return '<path d="' + mapPath(r) + '"/>'; }).join("") + "</g>" +
    regionLabels + towns +
    '<g class="map-compass" transform="translate(764 40)"><circle r="17"/><path d="M0 -11 L5 5 L0 2 L-5 5 Z"/><text y="-21">N</text></g>' +
    '<g class="map-scale" transform="translate(24 456)"><path d="M0 -4V0H' + scaleLength + 'V-4"/><text x="' + Math.round(scaleLength / 2) + '" y="-8">' + scaleKm + " km</text></g>";
}

/** Tooltip label drawn above (or below, near the top edge) a pin. */
function mapTip(text, y, offset) {
  const width = Math.round(text.length * 6.6 + 22);
  const dy = y - offset < 30 ? 22 : -offset;
  return '<g class="map-tip" transform="translate(0 ' + dy + ')">' +
    '<rect x="' + (-width / 2) + '" y="-13" width="' + width + '" height="22" rx="6"/>' +
    '<text y="-2">' + escapeHtml(text) + "</text></g>";
}

const PIN_SHAPE = '<path class="map-pin-shape" d="M0 0 C -2 -6 -11 -12 -11 -21 A 11 11 0 1 1 11 -21 C 11 -12 2 -6 0 0 Z"/><circle class="map-pin-dot" cy="-21" r="4.5"/>';

/**
 * Build the region map.
 * @param {object} opts
 *   pins   - profiles to draw (default: all)
 *   focus  - id of the profile to highlight
 *   routes - [{ from: {x,y}, to: {x,y} }] dashed supply routes
 *   hubs   - hub keys to label permanently
 *   label  - accessible name for the map
 * @returns {string} SVG markup
 */
function regionMapSVG(opts) {
  opts = opts || {};
  const pins = opts.pins || PROFILES;
  const labelledHubs = opts.hubs || [];

  const routes = (opts.routes || []).map(function (r) {
    // Curve the route slightly so lines between nearby points stay readable
    const mx = (r.from.x + r.to.x) / 2;
    const my = (r.from.y + r.to.y) / 2;
    const dx = r.to.x - r.from.x;
    const dy = r.to.y - r.from.y;
    const cx = mx - dy * 0.18;
    const cy = my + dx * 0.18;
    return '<path class="map-route" d="M' + r.from.x + " " + r.from.y + " Q " + cx.toFixed(1) + " " + cy.toFixed(1) + " " + r.to.x + " " + r.to.y + '"/>';
  }).join("");

  const hubs = Object.keys(HUBS).map(function (key) {
    const h = HUBS[key];
    const always = labelledHubs.indexOf(key) !== -1;
    return '<g class="map-hub' + (always ? " is-labelled" : "") + '" transform="translate(' + h.x + " " + h.y + ')">' +
      "<title>" + h.name + " (pickup hub)</title>" +
      '<rect x="-9" y="-9" width="18" height="18" rx="5"/><path d="M-5 1.5 L0 -3.5 L5 1.5 V5 H-5 Z"/>' +
      mapTip(h.name, h.y, 22) + "</g>";
  }).join("");

  // Draw the focused pin last so it sits on top
  const ordered = pins.slice().sort(function (a, b) {
    return (a.id === opts.focus) - (b.id === opts.focus);
  });
  const pinMarkup = ordered.map(function (p) {
    const isFocus = p.id === opts.focus;
    return '<a class="map-pin map-pin--' + p.type + (isFocus ? " is-focus" : "") + '" href="' + profileUrl(p.id) + '" data-pin="' + p.id +
      '" transform="translate(' + p.x + " " + p.y + ')" aria-label="' + escapeHtml(p.name) + ", " + TYPE_LABELS[p.type] + ", " + escapeHtml(p.area) + '">' +
      '<g class="map-pin-body">' + (isFocus ? '<circle class="map-pulse" cy="-21" r="16"/>' : "") + PIN_SHAPE + "</g>" +
      mapTip(p.name, p.y, 46) + "</a>";
  }).join("");

  return '<svg class="region-map-svg" viewBox="0 0 800 480" role="group" aria-label="' + escapeHtml(opts.label || "Map of Sierra Leone with FarmGate farms, street retailers and pickup hubs") + '">' +
    mapTerrain() + '<g class="map-routes">' + routes + "</g>" + hubs + pinMarkup + "</svg>";
}

/* 7. FILL [data-profile-list] SECTIONS ---------------------------------- */
/* Used on farmers.html and vendors.html:
   <div class="profile-grid" data-profile-list="farmer" data-limit="3"></div> */
function topRated(list) {
  return list.slice().sort(function (a, b) {
    return ratingSummary(b).average - ratingSummary(a).average;
  });
}

document.addEventListener("DOMContentLoaded", function () {
  document.querySelectorAll("[data-profile-list]").forEach(function (container) {
    const type = container.dataset.profileList;
    const limit = Number(container.dataset.limit) || 3;
    const list = type === "retailer" ? RETAILERS : type === "farmer" ? FARMERS : PROFILES;
    topRated(list).slice(0, limit).forEach(function (profile) {
      const card = createProfileCard(profile);
      card.classList.add("reveal"); // main.js animates it in on scroll
      container.appendChild(card);
    });
  });
});
