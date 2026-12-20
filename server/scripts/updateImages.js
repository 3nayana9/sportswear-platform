import "dotenv/config";
import dns from "node:dns";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import mongoose from "mongoose";
import Product from "../models/Product.js";

// Same DNS fix as the seed script
dns.setServers(["8.8.8.8", "1.1.1.1"]);

const PHOTO_DIR = path.join(
  path.dirname(fileURLToPath(import.meta.url)), "..", "..", "client", "public", "products"
);

// Product name -> photo file in client/public/products/
const IMAGES = {
  "Cricket Team Home Jersey": "cricket-home.jpg",
  "Cricket Training Jersey": "cricket-training.jpg",
  "Cricket World Cup Edition Jersey": "cricket-worldcup.jpg",
  "Football Club Home Jersey": "football-home.jpg",
  "Football Club Away Jersey": "football-away.jpg",
  "Football Retro Jersey": "football-retro.jpg",
  "Running Performance Tee": "running-tee.jpg",
  "Basketball Training Jersey": "basketball-jersey.jpg",
  "Football Boots Pro": "football-boots.jpg",
  "Running Shoes Aero": "running-shoes.jpg",
  "Cricket Spikes Elite": "cricket-spikes.jpg",
  "Basketball High-Tops": "basketball-shoes.jpg",
  "Training Sneakers": "training-sneakers.jpg",
  "Cricket Bat Willow Pro": "cricket-bat.jpg",
  "Football Size 5": "football.jpg",
  "Yoga Mat 6mm": "yoga-mat.jpg",
  "Sports Cap": "sports-cap.jpg",
  "Gym Duffel Bag": "duffel-bag.jpg",
  "Insulated Water Bottle": "water-bottle.jpg",
};

await mongoose.connect(process.env.MONGO_URI);

let updated = 0;
for (const [name, file] of Object.entries(IMAGES)) {
  if (!fs.existsSync(path.join(PHOTO_DIR, file))) {
    console.log(`MISSING FILE, skipped: ${file}  (${name})`);
    continue; // the product keeps its current image
  }
  const result = await Product.updateOne({ name }, { $set: { images: [`/products/${file}`] } });
  if (result.matchedCount === 0) console.log(`No product named "${name}"`);
  else updated++;
}

console.log(`Updated images on ${updated} of ${Object.keys(IMAGES).length} products`);
await mongoose.disconnect();