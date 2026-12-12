import api from "./axiosInstance";

// Fire and forget: a failed event must never break the page
export const recordEvent = (productId, type) =>
  api.post("/events", { productId, type }).catch(() => {});