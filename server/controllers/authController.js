import User from "../models/User.js";
import AppError from "../utils/AppError.js";
import asyncHandler from "../utils/asyncHandler.js";
import generateToken from "../utils/generateToken.js";

// What we are allowed to send back about a user (never the password)
const publicUser = (user) => ({
  id: user._id,
  name: user.name,
  email: user.email,
  role: user.role,
});

// POST /api/auth/register
export const register = asyncHandler(async (req, res) => {
  const { name, email, password } = req.body; // note: role is NOT taken from the request

  const exists = await User.findOne({ email: email.toLowerCase() });
  if (exists) throw new AppError("An account with this email already exists", 409);

  const user = await User.create({ name, email, password }); // role defaults to customer
  res.status(201).json({ token: generateToken(user), user: publicUser(user) });
});

// POST /api/auth/login
export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  // password is hidden by default, so we ask for it with +password
  const user = await User.findOne({ email: email.toLowerCase() }).select("+password");

  // Same message for wrong email and wrong password, so attackers can't tell which
  if (!user || !(await user.comparePassword(password))) {
    throw new AppError("Invalid email or password", 401);
  }

  res.json({ token: generateToken(user), user: publicUser(user) });
});