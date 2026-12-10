import AppError from "../utils/AppError.js";

// Usage: authorize("admin") only lets admins through.
// 401 means "who are you?", 403 means "I know you, but you may not do this".
export default function authorize(...roles) {
  return (req, res, next) => {
    if (!roles.includes(req.user.role)) {
      throw new AppError("You do not have permission to do this", 403);
    }
    next();
  };
}