import { body } from "express-validator";

const CATEGORIES = ["jersey", "footwear", "equipment", "accessories"];

const sizeRules = [
  body("sizes").optional().isArray().withMessage("Sizes must be a list"),
  body("sizes.*.label").optional().notEmpty().withMessage("Each size needs a label"),
  body("sizes.*.stock").optional().isInt({ min: 0 }).withMessage("Stock must be 0 or more"),
];

// For creating: these fields are required
export const createProductRules = [
  body("name").trim().notEmpty().withMessage("Name is required"),
  body("category").isIn(CATEGORIES).withMessage(`Category must be one of: ${CATEGORIES.join(", ")}`),
  body("brand").trim().notEmpty().withMessage("Brand is required"),
  body("basePrice").isFloat({ min: 0 }).withMessage("Base price must be 0 or more"),
  ...sizeRules,
];

// For updating: every field is optional, but if sent it must be valid
export const updateProductRules = [
  body("name").optional().trim().notEmpty().withMessage("Name cannot be empty"),
  body("category").optional().isIn(CATEGORIES).withMessage(`Category must be one of: ${CATEGORIES.join(", ")}`),
  body("brand").optional().trim().notEmpty().withMessage("Brand cannot be empty"),
  body("basePrice").optional().isFloat({ min: 0 }).withMessage("Base price must be 0 or more"),
  ...sizeRules,
];