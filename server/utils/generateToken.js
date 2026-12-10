import jwt from "jsonwebtoken";

// Creates the "login pass". It holds the user's id and role,
// is signed with our secret, and expires in 7 days.
export default function generateToken(user) {
  return jwt.sign(
    { id: user._id, role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: "7d" }
  );
}