import { body } from "express-validator";

// Prices are whole rupees. All fields are optional.
export const updatePricingRules = [
  body("basePrice").optional().isInt({ min: 0 }).withMessage("Base price must be a whole number, 0 or more").toInt(),
  body("minPrice").optional().isInt({ min: 0 }).withMessage("Min price must be a whole number, 0 or more").toInt(),
  body("maxPrice").optional().isInt({ min: 0 }).withMessage("Max price must be a whole number, 0 or more").toInt(),
  body("currentPrice").optional().isInt({ min: 0 }).withMessage("Current price must be a whole number, 0 or more").toInt(),
  body("pricingEnabled").optional().isBoolean().withMessage("pricingEnabled must be true or false").toBoolean(),
];