import { Router } from "express";
import { getStats, listOrders, updateOrderStatus } from "../controllers/adminController.js";
import { updateStatusRules } from "../validators/adminValidator.js";
import validate from "../middleware/validate.js";
import { protect } from "../middleware/authMiddleware.js";
import authorize from "../middleware/roleMiddleware.js";

const router = Router();
router.use(protect, authorize("admin"));

router.get("/stats", getStats);
router.get("/orders", listOrders);
router.put("/orders/:id/status", updateStatusRules, validate, updateOrderStatus);

export default router;