import mongoose from "mongoose";

// A permanent record of every price change, with the reason
const pricingLogSchema = new mongoose.Schema({
  product: { type: mongoose.Schema.Types.ObjectId, ref: "Product", required: true },
  productName: String,
  oldPrice: { type: Number, required: true },
  newPrice: { type: Number, required: true },
  demandScore: Number,
  seasonBoost: Number,
  reason: String,
  source: { type: String, enum: ["auto", "admin"], default: "auto" },
  createdAt: { type: Date, default: Date.now },
});

pricingLogSchema.index({ product: 1, createdAt: -1 });

export default mongoose.model("PricingLog", pricingLogSchema);