import mongoose from "mongoose";

// One size of a product, with its own stock (e.g. label "M", stock 12)
const sizeSchema = new mongoose.Schema(
  {
    label: { type: String, required: true },
    stock: { type: Number, required: true, min: 0, default: 0 },
  },
  { _id: false }
);

// One row of the brand's size chart. Used later by the size advisor.
// Jerseys use chest measurements, footwear uses foot length.
const sizeChartRowSchema = new mongoose.Schema(
  {
    label: { type: String, required: true },
    chestMinCm: Number,
    chestMaxCm: Number,
    footMinCm: Number,
    footMaxCm: Number,
  },
  { _id: false }
);

const productSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    description: { type: String, default: "" },
    category: {
      type: String,
      required: true,
      enum: ["jersey", "footwear", "equipment", "accessories"],
    },
    sport: { type: String, default: "general", lowercase: true, trim: true },
    brand: { type: String, required: true, trim: true },
    // -1 = runs small, 0 = true to size, 1 = runs large (used by the size advisor)
    fitTendency: { type: Number, enum: [-1, 0, 1], default: 0 },
    images: [String],
    sizes: [sizeSchema],
    sizeChart: [sizeChartRowSchema],

    // Pricing fields (used by the dynamic pricing engine in Phase 5)
    basePrice: { type: Number, required: true, min: 0 },
    currentPrice: { type: Number, min: 0 },
    minPrice: { type: Number, min: 0 },
    maxPrice: { type: Number, min: 0 },
    initialStock: { type: Number, min: 0 },
    pricingEnabled: { type: Boolean, default: true },

    isSpecial: { type: Boolean, default: false }, // shown in the Special Collection
  },
  { timestamps: true, toJSON: { virtuals: true } }
);

// A calculated field: total stock across all sizes (not stored in the database)
productSchema.virtual("totalStock").get(function () {
  return this.sizes.reduce((sum, s) => sum + s.stock, 0);
});

// Fill in sensible defaults before saving
productSchema.pre("validate", async function () {
  if (this.currentPrice == null) this.currentPrice = this.basePrice;
  if (this.minPrice == null) this.minPrice = Math.round(this.basePrice * 0.85);
  if (this.maxPrice == null) this.maxPrice = Math.round(this.basePrice * 1.15);
  if (this.initialStock == null) this.initialStock = this.totalStock;
});

export default mongoose.model("Product", productSchema);