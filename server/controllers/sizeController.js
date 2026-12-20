import Product from "../models/Product.js";
import Order from "../models/Order.js";
import User from "../models/User.js";
import AppError from "../utils/AppError.js";
import asyncHandler from "../utils/asyncHandler.js";
import { recommendSize, LIMITS } from "../utils/sizeAdvisor.js";

const NAMES = {
  heightCm: "Height",
  weightKg: "Weight",
  chestCm: "Chest",
  footLengthCm: "Foot length",
};
const PREFERENCES = ["snug", "regular", "loose"];

// Checks every number and keeps only the fields we know about
function cleanMeasurements(input) {
  const clean = {};
  if (input === undefined || input === null) return clean;
  if (typeof input !== "object" || Array.isArray(input)) {
    throw new AppError("Invalid measurements", 400);
  }
  for (const key of Object.keys(LIMITS)) {
    const raw = input[key];
    if (raw === undefined || raw === null || raw === "") continue;
    const value = Number(raw);
    const [min, max] = LIMITS[key];
    if (!Number.isFinite(value) || value < min || value > max) {
      throw new AppError(`${NAMES[key]} must be a number between ${min} and ${max}`, 400);
    }
    clean[key] = value;
  }
  const pref = input.fitPreference;
  if (pref !== undefined && pref !== null && pref !== "") {
    if (!PREFERENCES.includes(pref)) throw new AppError("Invalid fit preference", 400);
    clean.fitPreference = pref;
  }
  return clean;
}

// GET /api/size-advice/profile
export const getProfile = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id).select("measurements").lean();
  res.json({ measurements: user?.measurements || {} });
});

// POST /api/size-advice   body: { productId, measurements?, save? }
export const getSizeAdvice = asyncHandler(async (req, res) => {
  const { productId, measurements, save } = req.body || {};
  if (typeof productId !== "string" || !/^[0-9a-fA-F]{24}$/.test(productId)) {
    throw new AppError("Invalid product", 400);
  }
  const product = await Product.findById(productId).lean();
  if (!product) throw new AppError("Product not found", 404);

  // Measurements typed in the form win. If none were sent, use the saved profile.
  let measured;
  if (measurements === undefined) {
    const user = await User.findById(req.user._id).select("measurements").lean();
    measured = cleanMeasurements(user?.measurements || {});
  } else {
    measured = cleanMeasurements(measurements);
    if (save === true) {
      await User.updateOne(
        { _id: req.user._id },
        { $set: { measurements: { ...measured, fitPreference: measured.fitPreference || "regular" } } }
      );
    }
  }

  // Earlier purchases: paid orders and later (not cancelled, not waiting for payment)
  const orders = await Order.find({
    user: req.user._id,
    status: { $in: ["paid", "shipped", "delivered"] },
  })
    .select("items")
    .populate("items.product", "category brand fitTendency")
    .lean();

  const history = orders
    .flatMap((order) => order.items)
    .filter((item) => item.product) // the product may have been deleted
    .map((item) => ({
      label: item.size,
      category: item.product.category,
      brand: item.product.brand,
      fitTendency: item.product.fitTendency || 0,
    }));

  res.json(recommendSize({ product, measurements: measured, history }));
});