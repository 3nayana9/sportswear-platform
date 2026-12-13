import { body } from "express-validator";

export const updateStatusRules = [
  body("status")
    .isIn(["shipped", "delivered", "cancelled"])
    .withMessage("Status must be shipped, delivered or cancelled"),
];