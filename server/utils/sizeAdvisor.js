// Rule-based size advisor. Pure functions only (no database, no Express),
// so every rule can be tested on its own.

const TENDENCY_SHIFT = 0.25; // a product that runs large or small moves the answer by this many sizes
const PREFERENCE_SHIFT = 0.45; // snug or loose preference
const MAX_HISTORY_WEIGHT = 0.5; // past purchases can decide at most half of the answer
const CONFIDENCE = ["low", "medium", "high"];

export const LIMITS = {
  heightCm: [120, 230],
  weightKg: [30, 200],
  chestCm: [60, 160],
  footLengthCm: [18, 36],
};

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const round1 = (v) => Math.round(v * 10) / 10;

// Rough estimates, used only when the exact measurement is missing.
// They are simple approximations, not clinical formulas.
export const estimateChestCm = (heightCm, weightKg) =>
  clamp(0.55 * weightKg + 0.1 * heightCm + 39.5, 70, 140);
export const estimateFootCm = (heightCm) => clamp(0.15 * heightCm, 20, 33);

// Where a measurement sits along the chart: 0 = centre of the first size,
// 1 = centre of the second, 1.5 = halfway between the second and third, and so on.
function chartPosition(x, centres) {
  const n = centres.length;
  if (x <= centres[0]) return (x - centres[0]) / (centres[1] - centres[0]);
  if (x >= centres[n - 1]) return n - 1 + (x - centres[n - 1]) / (centres[n - 1] - centres[n - 2]);
  for (let i = 0; i < n - 1; i++) {
    if (x <= centres[i + 1]) return i + (x - centres[i]) / (centres[i + 1] - centres[i]);
  }
  return n - 1;
}

export function recommendSize({ product, measurements = {}, history = [] }) {
  const isJersey = product.category === "jersey";
  const isShoe = product.category === "footwear";
  if (!isJersey && !isShoe) {
    return { applicable: false, message: "This product comes in one size, so no size advice is needed." };
  }

  const field = isJersey ? "chest" : "foot";
  const stockOf = new Map((product.sizes || []).map((s) => [s.label, s.stock]));

  // Only chart rows that have real numbers and are sizes this product is sold in
  const rows = (product.sizeChart || [])
    .filter(
      (r) =>
        Number.isFinite(r[`${field}MinCm`]) &&
        Number.isFinite(r[`${field}MaxCm`]) &&
        stockOf.has(r.label)
    )
    .map((r) => ({ label: r.label, centre: (r[`${field}MinCm`] + r[`${field}MaxCm`]) / 2 }))
    .sort((a, b) => a.centre - b.centre);
  if (rows.length < 2) {
    return { applicable: false, message: "This product has no size chart yet." };
  }
  const centres = rows.map((r) => r.centre);
  const n = rows.length;
  const indexOf = new Map(rows.map((r, i) => [r.label, i]));
  const tendency = product.fitTendency || 0;
  const pref = measurements.fitPreference || "regular";

  // Layer 1: measurements (the cold-start path, no purchase history needed)
  const { heightCm, weightKg, chestCm, footLengthCm } = measurements;
  let value = null;
  let method = null;
  let level = 0; // 0 low, 1 medium, 2 high
  if (isJersey) {
    if (chestCm) { value = chestCm; method = "chest"; level = 2; }
    else if (heightCm && weightKg) { value = estimateChestCm(heightCm, weightKg); method = "height_weight"; level = 1; }
  } else {
    if (footLengthCm) { value = footLengthCm; method = "foot"; level = 2; }
    else if (heightCm) { value = estimateFootCm(heightCm); method = "height"; level = 0; }
  }

  // Layer 2: what this user bought before in the same category
  const relevant = history.filter((h) => h.category === product.category && indexOf.has(h.label));
  let posH = null;
  let weightH = 0;
  if (relevant.length) {
    let sum = 0;
    for (const h of relevant) {
      const w = h.brand === product.brand ? 2 : 1; // same brand counts double
      sum += w * (indexOf.get(h.label) - TENDENCY_SHIFT * (h.fitTendency || 0));
      weightH += w;
    }
    posH = sum / weightH;
  }

  if (value === null && posH === null) {
    return {
      applicable: true,
      needsInput: true,
      message: isJersey
        ? "Enter your chest measurement, or your height and weight, to get a recommendation."
        : "Enter your foot length (or at least your height) to get a recommendation.",
    };
  }

  const reasons = [];
  const warnings = [];
  const posM = value !== null ? chartPosition(value, centres) : null;

  let body;
  let usedHistory = false;
  if (posM !== null && posH !== null) {
    const wH = Math.min(MAX_HISTORY_WEIGHT, 0.2 * weightH);
    body = (1 - wH) * posM + wH * posH;
    usedHistory = true;
    if (Math.abs(posM - posH) > 0.9) {
      level -= 1;
      warnings.push("Your past purchases point to a different size than your measurements. Check the size chart before ordering.");
    } else if (Math.abs(posM - posH) <= 0.5) {
      level += 1;
    }
  } else if (posM !== null) {
    body = posM;
  } else {
    body = posH;
    usedHistory = true;
    level = weightH >= 3 ? 1 : 0;
  }
  if (posM !== null && (posM < -0.75 || posM > n - 1 + 0.75)) {
    level = 0;
    warnings.push("Your measurement is outside this size chart, so the closest size may not fit well.");
  }

  // Layer 3: this product (runs large or small) and the user's fit preference
  const prefShift = pref === "snug" ? -PREFERENCE_SHIFT : pref === "loose" ? PREFERENCE_SHIFT : 0;
  const final = body - TENDENCY_SHIFT * tendency + prefShift;

  let idx = clamp(Math.round(final), 0, n - 1);
  const wanted = idx;

  // If that size is sold out, use the closest size that is in stock
  if (!(stockOf.get(rows[idx].label) > 0)) {
    let best = -1;
    rows.forEach((r, i) => {
      if (!(stockOf.get(r.label) > 0)) return;
      const better =
        best === -1 ||
        Math.abs(i - final) < Math.abs(best - final) ||
        (Math.abs(i - final) === Math.abs(best - final) && i > best);
      if (better) best = i;
    });
    if (best === -1) {
      warnings.push("Every size is currently out of stock.");
    } else {
      warnings.push(`Size ${rows[idx].label} fits best but is out of stock, so ${rows[best].label} is the closest available size.`);
      idx = best;
    }
  }

  // "Between sizes" hint
  let alternative = null;
  if (idx === wanted) {
    const frac = final - idx;
    const altIdx = idx + (frac > 0 ? 1 : -1);
    if (Math.abs(frac) >= 0.25 && altIdx >= 0 && altIdx < n && stockOf.get(rows[altIdx].label) > 0) {
      alternative = rows[altIdx].label;
    }
  }

  const size = rows[idx].label;
  const left = stockOf.get(size);
  if (left > 0 && left <= 5) warnings.push(`Only ${left} left in size ${size}.`);

  // Plain-language reasons
  if (posM !== null) {
    const chartLabel = rows[clamp(Math.round(posM), 0, n - 1)].label;
    if (method === "chest") reasons.push(`Your chest measurement (${value} cm) is closest to size ${chartLabel} on the ${product.brand} chart.`);
    if (method === "height_weight") reasons.push(`We estimated your chest at about ${round1(value)} cm from your height and weight. A measured chest gives a more accurate result.`);
    if (method === "foot") reasons.push(`Your foot length (${value} cm) is closest to size ${chartLabel} on the ${product.brand} chart.`);
    if (method === "height") reasons.push(`We estimated your foot length at about ${round1(value)} cm from your height. Measure your foot for a reliable result.`);
  } else {
    reasons.push("No measurements were given, so this is based on your earlier purchases only. Add your measurements for a better result.");
  }
  if (usedHistory && posM !== null) {
    reasons.push("Your earlier purchases in this category were also taken into account.");
  }
  if (tendency === 1) reasons.push("This product runs large, so we leaned towards a smaller size.");
  if (tendency === -1) reasons.push("This product runs small, so we leaned towards a larger size.");
  if (pref === "snug") reasons.push("You prefer a snug fit, so we leaned towards a smaller size.");
  if (pref === "loose") reasons.push("You prefer a loose fit, so we leaned towards a larger size.");

  return {
    applicable: true,
    needsInput: false,
    size,
    alternative,
    confidence: CONFIDENCE[clamp(level, 0, 2)],
    method: method || "history",
    usedHistory,
    reasons,
    warnings,
  };
}