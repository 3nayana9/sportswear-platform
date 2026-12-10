import { body } from "express-validator";

// Every field is optional, but if it is sent it must make sense
export const updateProfileRules = [
  body("name").optional().trim().notEmpty().withMessage("Name cannot be empty"),
  body("measurements.heightCm").optional().isFloat({ min: 50, max: 250 })
    .withMessage("Height must be between 50 and 250 cm"),
  body("measurements.weightKg").optional().isFloat({ min: 20, max: 300 })
    .withMessage("Weight must be between 20 and 300 kg"),
  body("measurements.footLengthCm").optional().isFloat({ min: 10, max: 40 })
    .withMessage("Foot length must be between 10 and 40 cm"),
  body("measurements.chestCm").optional().isFloat({ min: 40, max: 200 })
    .withMessage("Chest must be between 40 and 200 cm"),
  body("measurements.fitPreference").optional().isIn(["snug", "regular", "loose"])
    .withMessage("Fit preference must be snug, regular or loose"),
];