import Product from "../models/Product.js";
import ProductEvent from "../models/ProductEvent.js";
import SeasonRule from "../models/SeasonRule.js";
import PricingLog from "../models/PricingLog.js";

// ---- Settings you can tune and explain in your report ----
export const CONFIG = {
  weights: { view: 1, cart: 5, purchase: 10 }, // a purchase says more than a view
  recentHours: 24,        // the "today" window
  baselineDays: 7,        // the "normal" window to compare against
  minBaseline: 5,         // avoids dividing by tiny numbers for brand-new products
  maxDemandRatio: 2,      // demand is capped at 2x normal
  demandWeight: 0.6,      // how much demand matters in the score
  stockWeight: 0.4,       // how much low stock matters in the score
  maxDemandAdjust: 0.10,  // demand can move the price by at most +/-10%
  maxStepPercent: 0.03,   // price moves at most 3% per run
};

const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;

// Turns a list of events into "interest points"
function points(events) {
  return events.reduce(
    (sum, e) => sum + CONFIG.weights[e.type] * (e.type === "purchase" ? e.quantity : 1),
    0
  );
}

// Seasonal boost for one product: the SUM of all active rules that apply (as a fraction)
export async function seasonBoostFor(product, now = new Date()) {
  const rules = await SeasonRule.find({
    active: true,
    startDate: { $lte: now },
    endDate: { $gte: now },
  });

  let boost = 0;
  for (const rule of rules) {
    const categoryOk = !rule.category || rule.category === product.category;
    const sportOk = !rule.sport || rule.sport === product.sport;
    if (categoryOk && sportOk) boost += rule.boostPercent / 100;
  }
  return boost;
}

// The core calculation. It does NOT save anything, so it is easy to test.
export async function calculatePrice(product, now = new Date()) {
  const since24h = new Date(now - CONFIG.recentHours * HOUR);
  const sinceBaseline = new Date(now - CONFIG.baselineDays * DAY);

  const [recentEvents, baselineEvents] = await Promise.all([
    ProductEvent.find({ product: product._id, createdAt: { $gte: since24h } }),
    ProductEvent.find({ product: product._id, createdAt: { $gte: sinceBaseline } }),
  ]);

  // 1. Demand: today's points compared with a normal day
  const recentPoints = points(recentEvents);
  const normalDaily = Math.max(points(baselineEvents) / CONFIG.baselineDays, CONFIG.minBaseline);
  const ratio = Math.min(recentPoints / normalDaily, CONFIG.maxDemandRatio);
  const demandPart = ratio / CONFIG.maxDemandRatio; // 0 to 1

  // 2. Stock pressure: 0 = plenty of stock, 1 = almost gone
  const stockLeft = product.sizes.reduce((sum, s) => sum + s.stock, 0);
  const initial = product.initialStock || stockLeft || 1;
  const stockPart = Math.min(Math.max(1 - stockLeft / initial, 0), 1);

  // 3. Combine into one score from 0 to 1 (0.5 is neutral)
  const score = CONFIG.demandWeight * demandPart + CONFIG.stockWeight * stockPart;

  // 4. Demand moves the price within +/-10%, season adds its own boost
  const demandAdjust = (score - 0.5) * 2 * CONFIG.maxDemandAdjust;
  const season = await seasonBoostFor(product, now);
  const targetRaw = product.basePrice * (1 + demandAdjust + season);

  // 5. Safety: stay inside the admin's limits, and move only a small step
  const target = Math.min(Math.max(targetRaw, product.minPrice), product.maxPrice);
  const maxStep = product.currentPrice * CONFIG.maxStepPercent;
  const stepped = Math.min(Math.max(target, product.currentPrice - maxStep), product.currentPrice + maxStep);
  const newPrice = Math.round(stepped);

  return {
    newPrice,
    target: Math.round(target),
    score: Number(score.toFixed(3)),
    demandPart: Number(demandPart.toFixed(3)),
    stockPart: Number(stockPart.toFixed(3)),
    season,
    recentPoints,
    normalDaily: Number(normalDaily.toFixed(2)),
  };
}

// Calculates and SAVES the new price for one product (only if it changed)
export async function repriceProduct(product, now = new Date()) {
  const calc = await calculatePrice(product, now);
  if (calc.newPrice === product.currentPrice) return { changed: false, ...calc };

  const oldPrice = product.currentPrice;
  product.currentPrice = calc.newPrice;
  await product.save();

  await PricingLog.create({
    product: product._id,
    productName: product.name,
    oldPrice,
    newPrice: calc.newPrice,
    demandScore: calc.score,
    seasonBoost: calc.season,
    reason: `score ${calc.score}, season ${(calc.season * 100).toFixed(1)}%, target ${calc.target}`,
    source: "auto",
  });
  return { changed: true, oldPrice, ...calc };
}

// Reprices every product that has pricing switched on
export async function repriceAll(now = new Date()) {
  const products = await Product.find({ pricingEnabled: true });
  const results = [];
  for (const product of products) {
    results.push({ name: product.name, ...(await repriceProduct(product, now)) });
  }
  return results;
}