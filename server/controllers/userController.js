import User from "../models/User.js";
import asyncHandler from "../utils/asyncHandler.js";

// Only these fields are ever sent back to the client
const publicProfile = (user) => ({
  id: user._id,
  name: user.name,
  email: user.email,
  role: user.role,
  measurements: user.measurements,
});

// Only these measurement fields can be changed
const MEASUREMENT_FIELDS = [
  "heightCm", "weightKg", "footLengthCm", "chestCm", "fitPreference",
];

// GET /api/users/me  -> the logged-in user's profile
export const getMe = asyncHandler(async (req, res) => {
  res.json({ user: publicProfile(req.user) });
});

// PUT /api/users/me  -> update name and measurements
// We copy fields one by one (a "whitelist"), so nobody can sneak in role or email.
export const updateMe = asyncHandler(async (req, res) => {
  const user = req.user;

  if (req.body.name !== undefined) user.name = req.body.name;

  const incoming = req.body.measurements || {};
  for (const field of MEASUREMENT_FIELDS) {
    if (incoming[field] !== undefined) user.measurements[field] = incoming[field];
  }

  await user.save();
  res.json({ user: publicProfile(user) });
});

// GET /api/users  -> admin only: list all users
export const listUsers = asyncHandler(async (req, res) => {
  const users = await User.find().sort({ createdAt: -1 });
  res.json({ count: users.length, users: users.map(publicProfile) });
});