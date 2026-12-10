import mongoose from "mongoose";
import bcrypt from "bcryptjs";

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: {
      type: String,
      required: true,
      unique: true,      // no two users with the same email
      lowercase: true,   // always saved in lowercase
      trim: true,
    },
    password: {
      type: String,
      required: true,
      minlength: 6,
      select: false,     // hidden from query results unless we ask for it
    },
    role: { type: String, enum: ["customer", "admin"], default: "customer" },
    // Used later by the size advisor. All optional.
    measurements: {
      heightCm: Number,
      weightKg: Number,
      footLengthCm: Number,
      chestCm: Number,
      fitPreference: {
        type: String,
        enum: ["snug", "regular", "loose"],
        default: "regular",
      },
    },
  },
  { timestamps: true } // adds createdAt and updatedAt automatically
);

// Before saving, turn the plain password into a hash (only if it changed)
userSchema.pre("save", async function () {
  if (!this.isModified("password")) return;
  this.password = await bcrypt.hash(this.password, 10);
});

// Helper: compares a typed password with the stored hash
userSchema.methods.comparePassword = function (typedPassword) {
  return bcrypt.compare(typedPassword, this.password);
};

export default mongoose.model("User", userSchema);