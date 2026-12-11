import { Router } from "express";
import {
  listProducts, getFilters, getProduct,
  createProduct, updateProduct, deleteProduct,
} from "../controllers/productController.js";
import { createProductRules, updateProductRules } from "../validators/productValidator.js";
import validate from "../middleware/validate.js";
import { protect } from "../middleware/authMiddleware.js";
import authorize from "../middleware/roleMiddleware.js";

const router = Router();

// Public: anyone can browse
router.get("/", listProducts);
router.get("/filters", getFilters); // must come BEFORE "/:id", or "filters" is read as an id
router.get("/:id", getProduct);

// Admin only
router.post("/", protect, authorize("admin"), createProductRules, validate, createProduct);
router.put("/:id", protect, authorize("admin"), updateProductRules, validate, updateProduct);
router.delete("/:id", protect, authorize("admin"), deleteProduct);

export default router;