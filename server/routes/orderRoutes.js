import { Router } from "express";
import {
  createOrder, myOrders, getOrder, payOrder, cancelOrder,
} from "../controllers/orderController.js";
import { createOrderRules } from "../validators/orderValidator.js";
import validate from "../middleware/validate.js";
import { protect } from "../middleware/authMiddleware.js";

const router = Router();

router.use(protect); // every order route needs a login

router.post("/", createOrderRules, validate, createOrder);
router.get("/mine", myOrders); // must come BEFORE "/:id"
router.get("/:id", getOrder);
router.post("/:id/pay", payOrder);
router.post("/:id/cancel", cancelOrder);

export default router;