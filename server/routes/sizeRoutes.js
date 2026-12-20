import { Router } from "express";
import rateLimit from "express-rate-limit";
import { getProfile, getSizeAdvice } from "../controllers/sizeController.js";
import { protect } from "../middleware/authMiddleware.js";

const router = Router();

// Failed requests (validation errors) do not count towards the limit
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 60,
  skipFailedRequests: true,
  keyGenerator: (req) => String(req.user._id),
  message: { message: "Too many size requests. Please wait a few minutes and try again." },
});

router.get("/profile", protect, getProfile);
router.post("/", protect, limiter, getSizeAdvice);

export default router;