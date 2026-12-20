// Brand-specific size charts. Each brand cuts a little differently.
export const jerseySizes = ["S", "M", "L", "XL"];
export const shoeSizes = ["6", "7", "8", "9", "10", "11"];

const JERSEY_CHEST_RANGES = {
  Nike: [[86, 94], [94, 102], [102, 110], [110, 118]],
  Adidas: [[88, 96], [96, 104], [104, 112], [112, 120]],
  Puma: [[85, 93], [93, 101], [101, 109], [109, 117]],
  Decathlon: [[84, 92], [92, 100], [100, 108], [108, 116]],
};
const SHOE_OFFSET_CM = { Nike: 0, Adidas: 0.3, Puma: -0.2, Decathlon: 0 };

export const makeJerseyChart = (brand) =>
  (JERSEY_CHEST_RANGES[brand] || JERSEY_CHEST_RANGES.Nike).map(([min, max], i) => ({
    label: jerseySizes[i],
    chestMinCm: min,
    chestMaxCm: max,
  }));

export const makeShoeChart = (brand) => {
  const offset = SHOE_OFFSET_CM[brand] ?? 0;
  return shoeSizes.map((label, i) => {
    const min = 24.0 + i * 0.7 + offset;
    return {
      label,
      footMinCm: Math.round(min * 10) / 10,
      footMaxCm: Math.round((min + 0.6) * 10) / 10,
    };
  });
};