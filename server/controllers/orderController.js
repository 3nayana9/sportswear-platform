import Order from "../models/Order.js";
import Product from "../models/Product.js";
import AppError from "../utils/AppError.js";
import asyncHandler from "../utils/asyncHandler.js";
import ProductEvent from "../models/ProductEvent.js";

// Takes `qty` items of one size out of stock, but ONLY if enough are left.
// It is a single atomic database step, so two buyers can never take the last item.
async function reserveStock(productId, size, qty) {
  const result = await Product.updateOne(
    { _id: productId, sizes: { $elemMatch: { label: size, stock: { $gte: qty } } } },
    { $inc: { "sizes.$.stock": -qty } }
  );
  return result.modifiedCount === 1;
}

// Puts stock back (used when an order fails or is cancelled)
export async function releaseStock(lines) {
  for (const line of lines) {
    await Product.updateOne(
      { _id: line.product, "sizes.label": line.size },
      { $inc: { "sizes.$.stock": line.quantity } }
    );
  }
}

// Copy only the address fields we allow
const pickAddress = (a) => ({
  fullName: a.fullName, phone: a.phone, line1: a.line1, line2: a.line2,
  city: a.city, state: a.state, pincode: a.pincode,
});

// POST /api/orders
export const createOrder = asyncHandler(async (req, res) => {
  const { items, shippingAddress } = req.body;

  // 1. Merge duplicate lines (same product and size)
  const wanted = new Map();
  for (const item of items) {
    const key = `${item.productId}|${item.size}`;
    const existing = wanted.get(key);
    if (existing) existing.quantity += Number(item.quantity);
    else wanted.set(key, { productId: item.productId, size: item.size, quantity: Number(item.quantity) });
  }

  // 2. Build each line from DATABASE data. The price from the client is never used.
  const lines = [];
  for (const { productId, size, quantity } of wanted.values()) {
    if (quantity > 10) throw new AppError("Maximum 10 per item", 400);
    const product = await Product.findById(productId);
    if (!product) throw new AppError("A product in your cart no longer exists", 400);
    if (!product.sizes.some((s) => s.label === size)) {
      throw new AppError(`Size ${size} is not available for ${product.name}`, 400);
    }
    lines.push({
      product: product._id,
      name: product.name,
      image: product.images?.[0],
      size,
      quantity,
      unitPrice: product.currentPrice,
    });
  }

  // 3. Reserve stock. If any line fails, put back what we already took.
  const reserved = [];
  for (const line of lines) {
    const ok = await reserveStock(line.product, line.size, line.quantity);
    if (!ok) {
      await releaseStock(reserved);
      throw new AppError(`Not enough stock for ${line.name} (size ${line.size})`, 409);
    }
    reserved.push(line);
  }

  // 4. Save the order. If that fails, put the stock back.
  const totalAmount = lines.reduce((sum, l) => sum + l.unitPrice * l.quantity, 0);
  try {
    const order = await Order.create({
      user: req.user._id,
      items: lines,
      shippingAddress: pickAddress(shippingAddress),
      totalAmount,
    });
    res.status(201).json({ order });
  } catch (err) {
    await releaseStock(reserved);
    throw err;
  }
});

// GET /api/orders/mine
export const myOrders = asyncHandler(async (req, res) => {
  const orders = await Order.find({ user: req.user._id }).sort({ createdAt: -1 });
  res.json({ orders });
});

// GET /api/orders/:id  (the owner, or an admin)
export const getOrder = asyncHandler(async (req, res) => {
  const order = await Order.findById(req.params.id);
  const isOwner = order && order.user.equals(req.user._id);
  if (!order || (!isOwner && req.user.role !== "admin")) {
    throw new AppError("Order not found", 404);
  }
  res.json({ order });
});

// POST /api/orders/:id/pay   (DEMO payment: Razorpay replaces this later)
// The status check is part of the update itself, so paying twice is impossible.
export const payOrder = asyncHandler(async (req, res) => {
  const order = await Order.findOneAndUpdate(
    { _id: req.params.id, user: req.user._id, status: "pending_payment" },
    {
      $set: {
        status: "paid",
        "payment.method": "demo",
        "payment.status": "paid",
        "payment.transactionId": `DEMO-${Date.now()}`,
        "payment.paidAt": new Date(),
      },
    },
    { new: true }
  );
  if (!order) throw new AppError("Order not found or already processed", 400);
  res.json({ order });
});

// POST /api/orders/:id/cancel   (only unpaid orders)
export const cancelOrder = asyncHandler(async (req, res) => {
  const order = await Order.findOneAndUpdate(
    { _id: req.params.id, user: req.user._id, status: "pending_payment" },
    { $set: { status: "cancelled" } },
    { new: true }
  );
  if (!order) throw new AppError("Only unpaid orders can be cancelled", 400);
  await releaseStock(order.items);
  res.json({ order });
});