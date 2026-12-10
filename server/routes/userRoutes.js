import { Router } from "express";
import { getMe, updateMe, listUsers } from "../controllers/userController.js";
import { updateProfileRules } from "../validators/userValidator.js";
import validate from "../middleware/validate.js";
import { protect } from "../middleware/authMiddleware.js";
import authorize from "../middleware/roleMiddleware.js";

const router = Router();

router.use(protect); // every route below requires a valid login

router.get("/me", getMe);
router.put("/me", updateProfileRules, validate, updateMe);
router.get("/", authorize("admin"), listUsers); // admins only

export default router;