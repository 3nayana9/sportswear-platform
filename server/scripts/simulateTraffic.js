import "dotenv/config";
import dns from "node:dns";
import mongoose from "mongoose";
import Product from "../models/Product.js";
import ProductEvent from "../models/ProductEvent.js";
import PricingLog from "../models/PricingLog.js";

dns.setServers(["8.8.8.8", "1.1.1.1"]);

// Usage: npm run simulate -- <high|normal|low|reset> [part of product name | all] [--lowstock]
const [mode, query = "all", ...flags] = process.argv.slice(2);
const lowStock = flags.includes("--lowstock");
const DAY = 24 * 60 * 60 * 1000;

if (!["high", "normal", "low", "reset"].includes(mode)) {
  console.log('Usage: npm run simulate -- <high|normal|low|reset> ["product name" | all] [--lowstock]');
  process.exit(1);
}

await mongoose.connect(process.env.MONGO_URI);

const escape = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const filter = query === "all" ? {} : { name: new RegExp(escape(query), "i") };
const products = await Product.find(filter);
if (products.length === 0) {
  console.log("No products matched that name");
  await mongoose.disconnect();
  process.exit(1);
}

const randomTime = (from, to) => new Date(from + Math.random() * (to - from));

function build(productId, type, count, from, to) {
  return Array.from({ length: count }, () => ({
    product: productId, type, quantity: 1, createdAt: randomTime(from, to),
  }));
}

for (const product of products) {
  // Start every run from a clean slate for this product
  await ProductEvent.deleteMany({ product: product._id });
  await PricingLog.deleteMany({ product: product._id });

  if (mode === "reset") {
    product.currentPrice = product.basePrice;
    await product.save();
    console.log(`Reset ${product.name} to ${product.basePrice}`);
    continue;
  }

  const now = Date.now();
  // "Normal" history for the previous 6 days: 10 views, 2 carts, 1 purchase per day
  const history = [
    ...build(product._id, "view", 60, now - 7 * DAY, now - DAY),
    ...build(product._id, "cart", 12, now - 7 * DAY, now - DAY),
    ...build(product._id, "purchase", 6, now - 7 * DAY, now - DAY),
  ];

  // The last 24 hours depends on the mode
  const sizes = { high: [120, 30, 10], normal: [10, 2, 1], low: [1, 0, 0] }[mode];
  const recent = [
    ...build(product._id, "view", sizes[0], now - DAY + 1000, now),
    ...build(product._id, "cart", sizes[1], now - DAY + 1000, now),
    ...build(product._id, "purchase", sizes[2], now - DAY + 1000, now),
  ];

  await ProductEvent.insertMany([...history, ...recent]);

  if (lowStock) {
    const perSize = Math.max(1, Math.round((product.initialStock * 0.15) / product.sizes.length));
    product.sizes.forEach((s) => { s.stock = perSize; });
    await product.save();
  }
  console.log(`${mode} demand created for ${product.name}${lowStock ? " (stock set low)" : ""}`);
}

await mongoose.disconnect();