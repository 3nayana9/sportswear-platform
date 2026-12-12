import ProductEvent from "../models/ProductEvent.js";
import Product from "../models/Product.js";
import asyncHandler from "../utils/asyncHandler.js";

// POST /api/events  { productId, type: "view" | "cart" }
// Public: anyone browsing counts as demand. Purchases are recorded by the order code, not here.
export const recordEvent = asyncHandler(async (req, res) => {
  const { productId, type } = req.body;

  if (!["view", "cart"].includes(type)) {
    return res.status(400).json({ message: "Invalid event type" });
  }
  const exists = await Product.exists({ _id: productId });
  if (!exists) return res.status(404).json({ message: "Product not found" });

  await ProductEvent.create({ product: productId, type });
  res.status(201).json({ ok: true });
});