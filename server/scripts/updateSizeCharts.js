import "dotenv/config";
import dns from "node:dns";
import mongoose from "mongoose";
import Product from "../models/Product.js";
import { makeJerseyChart, makeShoeChart } from "../data/sizeCharts.js";

// Same DNS fix as the seed script
dns.setServers(["8.8.8.8", "1.1.1.1"]);

await mongoose.connect(process.env.MONGO_URI);

let count = 0;
const products = await Product.find({ category: { $in: ["jersey", "footwear"] } });
for (const product of products) {
  product.sizeChart =
    product.category === "jersey" ? makeJerseyChart(product.brand) : makeShoeChart(product.brand);
  await product.save();
  count++;
}

console.log(`Updated brand-specific size charts on ${count} products`);
await mongoose.disconnect();