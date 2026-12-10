import AppError from "../utils/AppError.js";

// Runs when no route matched
export default function notFound(req, res, next) {
  next(new AppError(`Route not found: ${req.originalUrl}`, 404));
}