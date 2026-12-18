import Product from "../models/Product.js";
import AppError from "../utils/AppError.js";
import asyncHandler from "../utils/asyncHandler.js";
import { generateTryOn } from "../services/tryOnProvider.js";

// The file type a browser reports can be faked, so check the file's first bytes
function detectImageType(buf) {
  if (buf.length < 12) return null;
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return "image/jpeg";
  if (buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return "image/png";
  if (buf.toString("ascii", 0, 4) === "RIFF" && buf.toString("ascii", 8, 12) === "WEBP") return "image/webp";
  return null;
}

// POST /api/try-on   (multipart form: photo + productId)
export const createTryOn = asyncHandler(async (req, res) => {
  if (!req.file) throw new AppError("Please upload a photo", 400);

  const mime = detectImageType(req.file.buffer);
  if (!mime) throw new AppError("Only JPG, PNG or WEBP photos are allowed", 400);

  const { productId } = req.body;
  if (typeof productId !== "string" || !/^[0-9a-fA-F]{24}$/.test(productId)) {
    throw new AppError("Invalid product", 400);
  }
  const product = await Product.findById(productId);
  if (!product) throw new AppError("Product not found", 404);
  if (product.category !== "jersey") throw new AppError("Try-on is available for jerseys only", 400);

  // The photo lives only in memory for this request. It is never saved.
  const result = await generateTryOn({ person: { buffer: req.file.buffer, mime }, product });

  res.json({
    image: `data:${result.mime};base64,${result.buffer.toString("base64")}`,
    mock: Boolean(result.mock),
  });
});