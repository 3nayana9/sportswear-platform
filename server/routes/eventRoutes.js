import { Router } from "express";
import rateLimit from "express-rate-limit";
import { recordEvent } from "../controllers/eventController.js";

const router = Router();

// Stops one visitor from inflating a product's demand by spamming requests
const limiter = rateLimit({ windowMs: 60 * 1000, limit: 30 });

router.post("/", limiter, recordEvent);

export default router;