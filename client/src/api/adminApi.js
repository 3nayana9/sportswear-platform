import api from "./axiosInstance";

export const fetchStats = () => api.get("/admin/stats").then((r) => r.data);

export const fetchAdminOrders = (params) =>
  api.get("/admin/orders", { params }).then((r) => r.data);

export const updateOrderStatus = (id, status) =>
  api.put(`/admin/orders/${id}/status`, { status }).then((r) => r.data.order);