import { Router } from "express";
import multer from "multer";
import rateLimit from "express-rate-limit";
import { createTryOn } from "../controllers/tryOnController.js";
import { protect } from "../middleware/authMiddleware.js";

const router = Router();

// Photos are held in memory, max 5 MB, one file per request
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 5 * 1024 * 1024, files: 1 } });

// Limits how often one user can request a try-on. Failed requests (400s and so on) do not count.
// Set TRYON_HOURLY_LIMIT in .env: a high number while testing, about 10 for the demo.
const limiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: Number(process.env.TRYON_HOURLY_LIMIT) || 10,
  skipFailedRequests: true,
  keyGenerator: (req) => String(req.user._id),
  message: { message: "Too many try-ons in a short time. Please wait a little and try again." },
});

router.post("/", protect, limiter, upload.single("photo"), createTryOn);

export default router;