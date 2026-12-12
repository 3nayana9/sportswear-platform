import api from "./axiosInstance";

export const fetchPricedProducts = () => api.get("/pricing/products").then((r) => r.data.products);
export const fetchPricingLogs = (params) => api.get("/pricing/logs", { params }).then((r) => r.data.logs);
export const runPricingNow = () => api.post("/pricing/run").then((r) => r.data);
export const updateProductPricing = (id, body) =>
  api.put(`/pricing/products/${id}`, body).then((r) => r.data.product);

export const fetchSeasonRules = () => api.get("/seasons").then((r) => r.data.rules);
export const createSeasonRule = (body) => api.post("/seasons", body).then((r) => r.data.rule);
export const updateSeasonRule = (id, body) => api.put(`/seasons/${id}`, body).then((r) => r.data.rule);
export const deleteSeasonRule = (id) => api.delete(`/seasons/${id}`);