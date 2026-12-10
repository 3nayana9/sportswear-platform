// Wraps async route functions so any error goes to our error handler
// (otherwise we'd need try/catch in every controller)
export default function asyncHandler(fn) {
  return (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
}