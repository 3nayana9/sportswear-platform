import Product from "../models/Product.js";
import AppError from "../utils/AppError.js";
import asyncHandler from "../utils/asyncHandler.js";

// Makes user text safe to use in a search pattern
const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// Only accept plain text from the URL. Blocks tricks like ?category[$ne]=x
const str = (value) => (typeof value === "string" && value.trim() ? value.trim() : undefined);

// Only these fields can be set by an admin when creating or editing a product
const ALLOWED_FIELDS = [
  "name", "description", "category", "sport", "brand", "fitTendency",
  "images", "sizes", "sizeChart", "basePrice", "currentPrice",
  "minPrice", "maxPrice", "pricingEnabled", "isSpecial",
];
const pickAllowed = (body) =>
  Object.fromEntries(ALLOWED_FIELDS.filter((f) => body[f] !== undefined).map((f) => [f, body[f]]));

// GET /api/products?q=&category=&brand=&sport=&minPrice=&maxPrice=&sort=&page=&limit=
export const listProducts = asyncHandler(async (req, res) => {
  const q = str(req.query.q);
  const category = str(req.query.category);
  const brand = str(req.query.brand);
  const sport = str(req.query.sport);
  const sort = str(req.query.sort);
  const minPrice = Number(req.query.minPrice);
  const maxPrice = Number(req.query.maxPrice);

  const page = Math.max(parseInt(req.query.page) || 1, 1);
  const limit = Math.min(Math.max(parseInt(req.query.limit) || 12, 1), 50);

  const filter = {};
  if (q) {
    const pattern = new RegExp(escapeRegex(q), "i"); // "i" = ignore capital letters
    filter.$or = [{ name: pattern }, { brand: pattern }, { sport: pattern }];
  }
  if (category) filter.category = category;
  if (brand) filter.brand = brand;
  if (sport) filter.sport = sport.toLowerCase();
  if (req.query.special === "true") filter.isSpecial = true;

  const priceFilter = {};
  if (Number.isFinite(minPrice) && req.query.minPrice !== "") priceFilter.$gte = minPrice;
  if (Number.isFinite(maxPrice) && req.query.maxPrice !== "") priceFilter.$lte = maxPrice;
  if (Object.keys(priceFilter).length) filter.currentPrice = priceFilter;

  const sorts = {
  price_asc: { currentPrice: 1, _id: 1 },
  price_desc: { currentPrice: -1, _id: 1 },
  newest: { createdAt: -1, _id: -1 },
};

  const total = await Product.countDocuments(filter);
  const products = await Product.find(filter)
    .sort(sorts[sort] || sorts.newest)
    .skip((page - 1) * limit)
    .limit(limit);

  res.json({ products, page, pages: Math.ceil(total / limit), total });
});

// GET /api/products/filters -> the choices to show in the filter sidebar
export const getFilters = asyncHandler(async (req, res) => {
  const [brands, categories, sports] = await Promise.all([
    Product.distinct("brand"),
    Product.distinct("category"),
    Product.distinct("sport"),
  ]);
  res.json({ brands: brands.sort(), categories: categories.sort(), sports: sports.sort() });
});

// GET /api/products/:id
export const getProduct = asyncHandler(async (req, res) => {
  const product = await Product.findById(req.params.id);
  if (!product) throw new AppError("Product not found", 404);
  res.json({ product });
});

// POST /api/products  (admin)
export const createProduct = asyncHandler(async (req, res) => {
  const product = await Product.create(pickAllowed(req.body));
  res.status(201).json({ product });
});

// PUT /api/products/:id  (admin)
// PUT /api/products/:id  (admin)
export const updateProduct = asyncHandler(async (req, res) => {
  const product = await Product.findById(req.params.id);
  if (!product) throw new AppError("Product not found", 404);

  const baseChanged =
    req.body.basePrice !== undefined && Number(req.body.basePrice) !== product.basePrice;

  Object.assign(product, pickAllowed(req.body));

  // A new base price resets the price band, unless the admin set those fields too
  if (baseChanged) {
    if (req.body.currentPrice === undefined) product.currentPrice = product.basePrice;
    if (req.body.minPrice === undefined) product.minPrice = Math.round(product.basePrice * 0.85);
    if (req.body.maxPrice === undefined) product.maxPrice = Math.round(product.basePrice * 1.15);
  }

  // Restocking raises the "starting stock" the pricing engine compares against
  if (product.totalStock > product.initialStock) product.initialStock = product.totalStock;

  await product.save();
  res.json({ product });
});

// DELETE /api/products/:id  (admin)
export const deleteProduct = asyncHandler(async (req, res) => {
  const product = await Product.findByIdAndDelete(req.params.id);
  if (!product) throw new AppError("Product not found", 404);
  res.json({ message: "Product deleted" });
});