import Product from "../models/Product.js";
import PricingLog from "../models/PricingLog.js";
import AppError from "../utils/AppError.js";
import asyncHandler from "../utils/asyncHandler.js";
import { repriceAll } from "../services/pricingEngine.js";

// POST /api/pricing/run
export const runNow = asyncHandler(async (req, res) => {
  const results = await repriceAll();
  res.json({
    count: results.length,
    changed: results.filter((r) => r.changed).length,
    results,
  });
});

// GET /api/pricing/products
export const listPricedProducts = asyncHandler(async (req, res) => {
  const products = await Product.find()
    .sort({ name: 1 })
    .select("name category sport basePrice currentPrice minPrice maxPrice pricingEnabled initialStock sizes");
  res.json({ products });
});

// GET /api/pricing/logs?productId=&limit=
export const listLogs = asyncHandler(async (req, res) => {
  const filter = {};
  if (typeof req.query.productId === "string" && req.query.productId) {
    filter.product = req.query.productId; // a bad id becomes a clean 400
  }
  const limit = Math.min(Math.max(parseInt(req.query.limit) || 30, 1), 100);
  const logs = await PricingLog.find(filter).sort({ createdAt: -1 }).limit(limit);
  res.json({ logs });
});

// PUT /api/pricing/products/:id   (admin override and pause)
export const updateProductPricing = asyncHandler(async (req, res) => {
  const product = await Product.findById(req.params.id);
  if (!product) throw new AppError("Product not found", 404);

  const oldPrice = product.currentPrice;
  for (const field of ["basePrice", "minPrice", "maxPrice", "currentPrice", "pricingEnabled"]) {
    if (req.body[field] !== undefined) product[field] = req.body[field];
  }

  if (product.minPrice > product.maxPrice) {
    throw new AppError("Min price cannot be above max price", 400);
  }
  if (product.currentPrice < product.minPrice || product.currentPrice > product.maxPrice) {
    throw new AppError("Current price must be between the min and max price", 400);
  }

  await product.save();

  if (product.currentPrice !== oldPrice) {
    await PricingLog.create({
      product: product._id,
      productName: product.name,
      oldPrice,
      newPrice: product.currentPrice,
      reason: "Changed manually by an admin",
      source: "admin",
    });
  }
  res.json({ product });
});