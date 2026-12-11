import api from "./axiosInstance";

export const fetchProducts = (params) =>
  api.get("/products", { params }).then((res) => res.data);

export const fetchFilters = () =>
  api.get("/products/filters").then((res) => res.data);

export const fetchProduct = (id) =>
  api.get(`/products/${id}`).then((res) => res.data.product);