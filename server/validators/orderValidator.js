import { body } from "express-validator";

export const createOrderRules = [
  body("items").isArray({ min: 1, max: 20 }).withMessage("Your cart is empty"),
  body("items.*.productId").isMongoId().withMessage("Invalid product in cart"),
  body("items.*.size").trim().notEmpty().withMessage("Choose a size for every item"),
  body("items.*.quantity").isInt({ min: 1, max: 10 }).withMessage("Quantity must be between 1 and 10"),

  body("shippingAddress.fullName").trim().notEmpty().withMessage("Full name is required"),
  body("shippingAddress.phone").matches(/^[6-9]\d{9}$/).withMessage("Enter a valid 10-digit mobile number"),
  body("shippingAddress.line1").trim().notEmpty().withMessage("Address line 1 is required"),
  body("shippingAddress.city").trim().notEmpty().withMessage("City is required"),
  body("shippingAddress.state").trim().notEmpty().withMessage("State is required"),
  body("shippingAddress.pincode").matches(/^\d{6}$/).withMessage("Enter a valid 6-digit pincode"),
];