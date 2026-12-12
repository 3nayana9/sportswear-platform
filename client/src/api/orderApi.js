import api from "./axiosInstance";

export const createOrder = (payload) =>
  api.post("/orders", payload).then((res) => res.data.order);

export const payOrder = (id) =>
  api.post(`/orders/${id}/pay`).then((res) => res.data.order);

export const cancelOrder = (id) =>
  api.post(`/orders/${id}/cancel`).then((res) => res.data.order);

export const fetchMyOrders = () =>
  api.get("/orders/mine").then((res) => res.data.orders);

export const fetchOrder = (id) =>
  api.get(`/orders/${id}`).then((res) => res.data.order);