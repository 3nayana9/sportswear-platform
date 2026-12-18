// MediaPipe pose landmark numbers
export const LM = { NOSE: 0, L_SHOULDER: 11, R_SHOULDER: 12, L_HIP: 23, R_HIP: 24 };

export const MIN_VISIBILITY = 0.5;   // ignore points the model is unsure about
export const LOST_AFTER_MS = 300;    // keep drawing this long after tracking is lost
export const REQUIRE_FACE = true;    // a real body has a visible face (stops fake torsos on legs)

// Default jersey fit. Every size is relative to "w", the distance between the two shoulder dots.
export const DEFAULT_FIT = {
  widthFactor: 1.45,  // jersey body width compared with the shoulder-dot distance
  topOffset: 0.12,    // how far ABOVE the shoulder dots the jersey starts
  hemBelowHip: 0.5,   // how far below the hip dots the hem ends
  noHipsLength: 2.0,  // jersey length when the hips are not visible
  sleeve: 0.45,       // how far each sleeve sticks out beyond the body
  hipMargin: 0.3,     // extra room around the hips, so wide hips are covered
  smoothing: 0.4,     // 1 = follow instantly, lower = smoother but slightly laggy
};