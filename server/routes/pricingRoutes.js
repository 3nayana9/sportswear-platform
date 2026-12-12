import { Router } from "express";
import {
  runNow, listPricedProducts, listLogs, updateProductPricing,
} from "../controllers/pricingController.js";
import { updatePricingRules } from "../validators/pricingValidator.js";
import validate from "../middleware/validate.js";
import { protect } from "../middleware/authMiddleware.js";
import authorize from "../middleware/roleMiddleware.js";

const router = Router();
router.use(protect, authorize("admin"));

router.post("/run", runNow);
router.get("/products", listPricedProducts);
router.get("/logs", listLogs);
router.put("/products/:id", updatePricingRules, validate, updateProductPricing);

export default router;