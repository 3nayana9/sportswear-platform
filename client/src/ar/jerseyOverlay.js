// Draws a simple T-shirt shape that follows the shoulder and hip points.
// pts = { ls, rs, lh, rh } in canvas pixels (lh and rh are null when the hips are hidden).
export function drawJersey(ctx, pts, fit, color) {
  const { ls, rs, lh, rh } = pts;

  const dx = ls.x - rs.x;
  const dy = ls.y - rs.y;
  const w = Math.hypot(dx, dy); // shoulder-dot distance: the ruler for every other size
  if (w < 20) return;           // too small or turned side-on, so skip

  const angle = Math.atan2(dy, dx);              // tilt of the shoulder line
  const cx = (ls.x + rs.x) / 2;
  const cy = (ls.y + rs.y) / 2;
  const downX = -Math.sin(angle);                // "down the body" direction
  const downY = Math.cos(angle);

  // Key heights, measured down from the shoulder line (negative = above it)
  const top = -fit.topOffset * w;
  const shoulderY = top + 0.12 * w;
  const sleeveEndY = shoulderY + 0.5 * w;
  const armpitY = sleeveEndY + 0.12 * w;

  // Where the hem ends, and how wide it must be to cover the hips
  let hemY;
  let hipHalf = 0;
  if (lh && rh) {
    const hx = (lh.x + rh.x) / 2;
    const hy = (lh.y + rh.y) / 2;
    const alongBody = (hx - cx) * downX + (hy - cy) * downY;
    hemY = alongBody + fit.hemBelowHip * w;
    hipHalf = Math.hypot(lh.x - rh.x, lh.y - rh.y) / 2;
  } else {
    hemY = fit.noHipsLength * w;
  }
  hemY = Math.max(hemY, armpitY + 0.3 * w);

  const half = (fit.widthFactor * w) / 2;
  const hemHalf = Math.max(half * 0.95, hipHalf + fit.hipMargin * w);
  const sleeve = fit.sleeve * w;
  const neckHalf = 0.17 * w;
  const neckDrop = 0.16 * w;

  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(angle); // from here on, x runs along the shoulders and y runs down the body

  ctx.beginPath();
  ctx.moveTo(-neckHalf, top);
  ctx.quadraticCurveTo(0, top + neckDrop, neckHalf, top); // neckline
  ctx.lineTo(half, shoulderY);
  ctx.lineTo(half + sleeve, sleeveEndY);
  ctx.lineTo(half, armpitY);
  ctx.lineTo(hemHalf, hemY);
  ctx.lineTo(-hemHalf, hemY);
  ctx.lineTo(-half, armpitY);
  ctx.lineTo(-half - sleeve, sleeveEndY);
  ctx.lineTo(-half, shoulderY);
  ctx.closePath();

  ctx.globalAlpha = 0.92;
  ctx.fillStyle = color;
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.lineWidth = Math.max(2, w * 0.02);
  ctx.strokeStyle = "rgba(0,0,0,0.35)";
  ctx.stroke();

  // White collar trim
  ctx.beginPath();
  ctx.moveTo(-neckHalf, top);
  ctx.quadraticCurveTo(0, top + neckDrop, neckHalf, top);
  ctx.lineWidth = Math.max(3, w * 0.04);
  ctx.strokeStyle = "rgba(255,255,255,0.9)";
  ctx.stroke();

  ctx.restore();
}