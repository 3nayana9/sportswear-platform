import Order from "../models/Order.js";
import Product from "../models/Product.js";
import AppError from "../utils/AppError.js";
import asyncHandler from "../utils/asyncHandler.js";
import { releaseStock } from "./orderController.js";

const DAY = 24 * 60 * 60 * 1000;
const REVENUE_STATUSES = ["paid", "shipped", "delivered"];
const ALL_STATUSES = ["pending_payment", "paid", "shipped", "delivered", "cancelled"];

// Which status changes an admin may make
const TRANSITIONS = {
  pending_payment: ["cancelled"],
  paid: ["shipped", "cancelled"],
  shipped: ["delivered"],
  delivered: [],
  cancelled: [],
};

// A date like "2026-12-12" in Indian time
const istDay = (date) => date.toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });

// GET /api/admin/stats
export const getStats = asyncHandler(async (req, res) => {
  const since = new Date(Date.now() - 8 * DAY);

  const [byStatus, revenueAgg, dailyAgg, productCount, products, recentOrders] = await Promise.all([
    Order.aggregate([{ $group: { _id: "$status", count: { $sum: 1 } } }]),
    Order.aggregate([
      { $match: { status: { $in: REVENUE_STATUSES } } },
      { $group: { _id: null, revenue: { $sum: "$totalAmount" }, orders: { $sum: 1 } } },
    ]),
    Order.aggregate([
      { $match: { status: { $in: REVENUE_STATUSES }, createdAt: { $gte: since } } },
      {
        $group: {
          _id: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt", timezone: "Asia/Kolkata" } },
          revenue: { $sum: "$totalAmount" },
          orders: { $sum: 1 },
        },
      },
    ]),
    Product.countDocuments(),
    Product.find().select("name sizes"),
    Order.find().sort({ createdAt: -1 }).limit(5).populate("user", "name email"),
  ]);

  const statusCounts = Object.fromEntries(byStatus.map((s) => [s._id, s.count]));
  const orderCount = byStatus.reduce((sum, s) => sum + s.count, 0);

  // Always return 7 days, including days with no sales
  const dailyMap = new Map(dailyAgg.map((d) => [d._id, d]));
  const salesLast7Days = Array.from({ length: 7 }, (_, i) => {
    const day = istDay(new Date(Date.now() - (6 - i) * DAY));
    const found = dailyMap.get(day);
    return { date: day, revenue: found?.revenue || 0, orders: found?.orders || 0 };
  });

  // Sizes that are nearly sold out
  const lowStock = [];
  for (const p of products) {
    for (const s of p.sizes) {
      if (s.stock <= 3) lowStock.push({ productId: p._id, name: p.name, size: s.label, stock: s.stock });
    }
  }
  lowStock.sort((a, b) => a.stock - b.stock);

  res.json({
    productCount,
    orderCount,
    revenue: revenueAgg[0]?.revenue || 0,
    paidOrders: revenueAgg[0]?.orders || 0,
    statusCounts,
    salesLast7Days,
    lowStock: lowStock.slice(0, 10),
    recentOrders,
  });
});

// GET /api/admin/orders?status=&page=&limit=
export const listOrders = asyncHandler(async (req, res) => {
  const status = typeof req.query.status === "string" ? req.query.status : "";
  const filter = {};
  if (status) {
    if (!ALL_STATUSES.includes(status)) throw new AppError("Invalid status", 400);
    filter.status = status;
  }

  const page = Math.max(parseInt(req.query.page) || 1, 1);
  const limit = Math.min(Math.max(parseInt(req.query.limit) || 10, 1), 50);

  const total = await Order.countDocuments(filter);
  const orders = await Order.find(filter)
    .sort({ createdAt: -1 })
    .skip((page - 1) * limit)
    .limit(limit)
    .populate("user", "name email");

  res.json({ orders, page, pages: Math.ceil(total / limit), total });
});

// PUT /api/admin/orders/:id/status   { status }
export const updateOrderStatus = asyncHandler(async (req, res) => {
  const next = req.body.status;
  const order = await Order.findById(req.params.id);
  if (!order) throw new AppError("Order not found", 404);

  if (!TRANSITIONS[order.status].includes(next)) {
    throw new AppError(`Cannot change an order from ${order.status} to ${next}`, 400);
  }

  // The status check is part of the update, so two admins can't clash
  const updated = await Order.findOneAndUpdate(
    { _id: order._id, status: order.status },
    { $set: { status: next } },
    { new: true }
  ).populate("user", "name email");

  if (!updated) {
    throw new AppError("This order was just changed. Reload the page and try again.", 409);
  }

  // A cancelled order puts its stock back
  if (next === "cancelled") await releaseStock(updated.items);

  res.json({ order: updated });
});