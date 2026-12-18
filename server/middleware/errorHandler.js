// One place where every error becomes a clean JSON reply
export default function errorHandler(err, req, res, next) {
  let status = err.statusCode || 500;
  let message = err.message || "Server error";

  // MongoDB "duplicate key" error (e.g. same email)
  if (err.code === 11000) {
    status = 409;
    message = "That value is already in use";
  }
  // Mongoose validation error
  if (err.name === "ValidationError") {
    status = 400;
    message = Object.values(err.errors)[0].message;
  }
  // Broken JSON sent by the client
  if (err.type === "entity.parse.failed") {
    status = 400;
    message = "Invalid JSON in request";
  }

  // A badly formed id (e.g. /api/products/123)
  if (err.name === "CastError") {
    status = 400;
    message = "Invalid id";
  }

    // Upload problems (file too big, wrong field name)
  if (err.code === "LIMIT_FILE_SIZE") {
    status = 400;
    message = "That photo is too large (maximum 5 MB)";
  } else if (err.name === "MulterError") {
    status = 400;
    message = "Upload failed. Send exactly one photo.";
  }
  
  if (status === 500) console.error(err); // show real crashes in the terminal
  res.status(status).json({ message });
}