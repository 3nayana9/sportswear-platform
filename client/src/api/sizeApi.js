import api from "./axiosInstance";

export const fetchSizeProfile = () =>
  api.get("/size-advice/profile").then((res) => res.data.measurements);

export const requestSizeAdvice = (productId, measurements, save) =>
  api.post("/size-advice", { productId, measurements, save }).then((res) => res.data);