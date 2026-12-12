import { Router } from "express";
import { protect } from "../middleware/authMiddleware.js";
import authorize from "../middleware/roleMiddleware.js";
import asyncHandler from "../utils/asyncHandler.js";
import { repriceAll } from "../services/pricingEngine.js";

const router = Router();
router.use(protect, authorize("admin"));

// POST /api/pricing/run  -> recalculates every product now and returns the details
router.post("/run", asyncHandler(async (req, res) => {
  const results = await repriceAll();
  res.json({ count: results.length, results });
}));

export default router;