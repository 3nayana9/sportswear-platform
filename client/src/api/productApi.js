import api from "./axiosInstance";

export const fetchProducts = (params) =>
  api.get("/products", { params }).then((res) => res.data);

export const fetchFilters = () =>
  api.get("/products/filters").then((res) => res.data);

export const fetchProduct = (id) =>
  api.get(`/products/${id}`).then((res) => res.data.product);

export const createProduct = (body) =>
  api.post("/products", body).then((res) => res.data.product);

export const updateProduct = (id, body) =>
  api.put(`/products/${id}`, body).then((res) => res.data.product);

export const deleteProduct = (id) => api.delete(`/products/${id}`);