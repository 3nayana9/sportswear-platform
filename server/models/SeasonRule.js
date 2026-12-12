import mongoose from "mongoose";

// "Football season: +5% on football products from 1 Aug to 30 Nov"
const seasonRuleSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    // Either a category ("jersey") or a sport ("football") or both. Empty means "any".
    category: { type: String, default: "" },
    sport: { type: String, default: "", lowercase: true },
    boostPercent: { type: Number, required: true, min: -30, max: 30 }, // can be negative (off-season)
    startDate: { type: Date, required: true },
    endDate: { type: Date, required: true },
    active: { type: Boolean, default: true },
  },
  { timestamps: true }
);

export default mongoose.model("SeasonRule", seasonRuleSchema);