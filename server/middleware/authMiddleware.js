import jwt from "jsonwebtoken";
import User from "../models/User.js";
import AppError from "../utils/AppError.js";
import asyncHandler from "../utils/asyncHandler.js";

// The "guard". Put it in front of any route that needs a logged-in user.
export const protect = asyncHandler(async (req, res, next) => {
  // The token arrives in a header that looks like: Authorization: Bearer <token>
  const header = req.headers.authorization;
  if (!header || !header.startsWith("Bearer ")) {
    throw new AppError("Not authorized, no token", 401);
  }
  const token = header.split(" ")[1];

  // Check the token is genuine (signed with our secret) and not expired
  let decoded;
  try {
    decoded = jwt.verify(token, process.env.JWT_SECRET);
  } catch {
    throw new AppError("Not authorized, invalid or expired token", 401);
  }

  // Load the user fresh from the database (so role changes apply immediately)
  const user = await User.findById(decoded.id);
  if (!user) throw new AppError("Not authorized, user no longer exists", 401);

  req.user = user; // later code can now use req.user
  next();
});
