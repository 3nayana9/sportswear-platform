import api from "./axiosInstance";

// Sends the photo as a form upload. Do not set the Content-Type yourself.
export const requestTryOn = (productId, photoBlob, signal) => {
  const form = new FormData();
  form.append("productId", productId);
  form.append("photo", photoBlob, "photo.jpg");
  return api.post("/try-on", form, { timeout: 120000, signal }).then((res) => res.data);
};