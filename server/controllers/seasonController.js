import SeasonRule from "../models/SeasonRule.js";
import AppError from "../utils/AppError.js";
import asyncHandler from "../utils/asyncHandler.js";

const FIELDS = ["name", "category", "sport", "boostPercent", "startDate", "endDate", "active"];
const pick = (body) =>
  Object.fromEntries(FIELDS.filter((f) => body[f] !== undefined).map((f) => [f, body[f]]));

// A rule that ends "on 31 Dec" should stay active for the whole of 31 Dec
const endOfDay = (value) => {
  const d = new Date(value);
  d.setUTCHours(23, 59, 59, 999);
  return d;
};

const checkDates = (start, end) => {
  if (new Date(end) < new Date(start)) {
    throw new AppError("End date must be on or after the start date", 400);
  }
};

// GET /api/seasons
export const listRules = asyncHandler(async (req, res) => {
  const rules = await SeasonRule.find().sort({ startDate: -1 });
  res.json({ rules });
});

// POST /api/seasons
export const createRule = asyncHandler(async (req, res) => {
  const data = pick(req.body);
  checkDates(data.startDate, data.endDate);
  data.endDate = endOfDay(data.endDate);
  const rule = await SeasonRule.create(data);
  res.status(201).json({ rule });
});

// PUT /api/seasons/:id
export const updateRule = asyncHandler(async (req, res) => {
  const rule = await SeasonRule.findById(req.params.id);
  if (!rule) throw new AppError("Season rule not found", 404);

  const data = pick(req.body);
  if (data.endDate) data.endDate = endOfDay(data.endDate);
  Object.assign(rule, data);
  checkDates(rule.startDate, rule.endDate);
  await rule.save();
  res.json({ rule });
});

// DELETE /api/seasons/:id
export const deleteRule = asyncHandler(async (req, res) => {
  const rule = await SeasonRule.findByIdAndDelete(req.params.id);
  if (!rule) throw new AppError("Season rule not found", 404);
  res.json({ message: "Season rule deleted" });
});