import "dotenv/config";
import dns from "node:dns";
import mongoose from "mongoose";
import Product from "../models/Product.js";
import SeasonRule from "../models/SeasonRule.js";
import ProductEvent from "../models/ProductEvent.js";
import PricingLog from "../models/PricingLog.js";

// Same DNS fix your server needed
dns.setServers(["8.8.8.8", "1.1.1.1"]);

const jerseySizes = ["S", "M", "L", "XL"];
const shoeSizes = ["6", "7", "8", "9", "10", "11"];

const jerseyChart = [
  { label: "S", chestMinCm: 86, chestMaxCm: 94 },
  { label: "M", chestMinCm: 94, chestMaxCm: 102 },
  { label: "L", chestMinCm: 102, chestMaxCm: 110 },
  { label: "XL", chestMinCm: 110, chestMaxCm: 118 },
];
const shoeChart = [
  { label: "6", footMinCm: 24.0, footMaxCm: 24.6 },
  { label: "7", footMinCm: 24.7, footMaxCm: 25.4 },
  { label: "8", footMinCm: 25.5, footMaxCm: 26.2 },
  { label: "9", footMinCm: 26.3, footMaxCm: 27.0 },
  { label: "10", footMinCm: 27.1, footMaxCm: 27.8 },
  { label: "11", footMinCm: 27.9, footMaxCm: 28.6 },
];

// [name, category, sport, brand, price in rupees, fitTendency, isSpecial]
const items = [
  ["Cricket Team Home Jersey", "jersey", "cricket", "Nike", 1999, 0, false],
  ["Cricket Training Jersey", "jersey", "cricket", "Puma", 1299, -1, false],
  ["Cricket World Cup Edition Jersey", "jersey", "cricket", "Adidas", 2999, 0, true],
  ["Football Club Home Jersey", "jersey", "football", "Adidas", 2499, 1, false],
  ["Football Club Away Jersey", "jersey", "football", "Nike", 2499, 0, false],
  ["Football Retro Jersey", "jersey", "football", "Puma", 3499, -1, true],
  ["Running Performance Tee", "jersey", "running", "Decathlon", 899, 0, false],
  ["Basketball Training Jersey", "jersey", "basketball", "Nike", 1599, 1, false],
  ["Football Boots Pro", "footwear", "football", "Adidas", 5499, 0, false],
  ["Running Shoes Aero", "footwear", "running", "Nike", 6999, -1, false],
  ["Cricket Spikes Elite", "footwear", "cricket", "Puma", 4599, 0, false],
  ["Basketball High-Tops", "footwear", "basketball", "Nike", 7499, 1, false],
  ["Training Sneakers", "footwear", "general", "Decathlon", 2999, 0, false],
  ["Cricket Bat Willow Pro", "equipment", "cricket", "Decathlon", 4999, 0, false],
  ["Football Size 5", "equipment", "football", "Adidas", 1499, 0, false],
  ["Yoga Mat 6mm", "equipment", "general", "Decathlon", 999, 0, false],
  ["Sports Cap", "accessories", "general", "Puma", 599, 0, false],
  ["Gym Duffel Bag", "accessories", "general", "Nike", 1899, 0, false],
  ["Insulated Water Bottle", "accessories", "general", "Decathlon", 499, 0, false],
];

const randomStock = () => 5 + Math.floor(Math.random() * 26); // 5 to 30

const REAL_IMAGES = {
  "Football Club Home Jersey": "/products/football-home.jpg",
  "Cricket Team Home Jersey": "/products/cricket-home.jpg",
  "Football Club Away Jersey": "/products/football-away.jpg",
};

const docs = items.map(([name, category, sport, brand, basePrice, fitTendency, isSpecial]) => {
  let labels = ["One Size"];
  let sizeChart = [];
  if (category === "jersey") { labels = jerseySizes; sizeChart = jerseyChart; }
  if (category === "footwear") { labels = shoeSizes; sizeChart = shoeChart; }

  return {
    name, category, sport, brand, basePrice, fitTendency, isSpecial, sizeChart,
    description: `${name} by ${brand}. Comfortable, durable and made for ${sport === "general" ? "everyday training" : sport}.`,
    images: [REAL_IMAGES[name] || `https://placehold.co/600x600/png?text=${encodeURIComponent(name)}`],
    sizes: labels.map((label) => ({ label, stock: randomStock() })),
  };
});

await mongoose.connect(process.env.MONGO_URI);
await Product.deleteMany({}); // start clean so you can re-run safely
await ProductEvent.deleteMany({});
await PricingLog.deleteMany({});
await SeasonRule.deleteMany({});
await Product.create(docs);

const DAY = 24 * 60 * 60 * 1000;
const now = Date.now();
await SeasonRule.create([
  { name: "Football season", sport: "football", boostPercent: 5,
    startDate: new Date(now - 30 * DAY), endDate: new Date(now + 60 * DAY) },
  { name: "Cricket tournament", sport: "cricket", boostPercent: 8,
    startDate: new Date(now - 5 * DAY), endDate: new Date(now + 25 * DAY) },
  { name: "Running slow season", sport: "running", boostPercent: -5,
    startDate: new Date(now - 10 * DAY), endDate: new Date(now + 40 * DAY) },
]);

console.log(`Seeded ${docs.length} products and 3 season rules`);
await mongoose.disconnect();