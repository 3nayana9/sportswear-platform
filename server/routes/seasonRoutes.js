import { Router } from "express";
import { listRules, createRule, updateRule, deleteRule } from "../controllers/seasonController.js";
import { createSeasonRules, updateSeasonRules } from "../validators/seasonValidator.js";
import validate from "../middleware/validate.js";
import { protect } from "../middleware/authMiddleware.js";
import authorize from "../middleware/roleMiddleware.js";

const router = Router();
router.use(protect, authorize("admin"));

router.get("/", listRules);
router.post("/", createSeasonRules, validate, createRule);
router.put("/:id", updateSeasonRules, validate, updateRule);
router.delete("/:id", deleteRule);

export default router;