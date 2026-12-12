import { body } from "express-validator";

const CATEGORIES = ["jersey", "footwear", "equipment", "accessories"];

const common = [
  body("category").optional({ values: "falsy" }).isIn(CATEGORIES).withMessage("Invalid category"),
  body("sport").optional().isString().trim(),
  body("active").optional().isBoolean().toBoolean(),
];

export const createSeasonRules = [
  body("name").trim().notEmpty().withMessage("Name is required"),
  body("boostPercent").isFloat({ min: -30, max: 30 }).withMessage("Boost must be between -30 and 30").toFloat(),
  body("startDate").isISO8601().withMessage("Enter a valid start date"),
  body("endDate").isISO8601().withMessage("Enter a valid end date"),
  ...common,
];

export const updateSeasonRules = [
  body("name").optional().trim().notEmpty().withMessage("Name cannot be empty"),
  body("boostPercent").optional().isFloat({ min: -30, max: 30 }).withMessage("Boost must be between -30 and 30").toFloat(),
  body("startDate").optional().isISO8601().withMessage("Enter a valid start date"),
  body("endDate").optional().isISO8601().withMessage("Enter a valid end date"),
  ...common,
];