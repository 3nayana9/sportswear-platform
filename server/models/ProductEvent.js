import mongoose from "mongoose";

// One record each time something happens to a product.
// The pricing engine counts these to measure demand.
const productEventSchema = new mongoose.Schema({
  product: { type: mongoose.Schema.Types.ObjectId, ref: "Product", required: true },
  type: { type: String, enum: ["view", "cart", "purchase"], required: true },
  quantity: { type: Number, default: 1, min: 1 }, // for purchases
  createdAt: { type: Date, default: Date.now },
});

// Speeds up "events for this product in the last 24 hours"
productEventSchema.index({ product: 1, createdAt: -1 });

// Old events are deleted automatically after 30 days (keeps the database small)
productEventSchema.index({ createdAt: 1 }, { expireAfterSeconds: 60 * 60 * 24 * 30 });

export default mongoose.model("ProductEvent", productEventSchema);