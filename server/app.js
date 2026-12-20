import express from "express";
import cors from "cors";
import authRoutes from "./routes/authRoutes.js";
import notFound from "./middleware/notFound.js";
import errorHandler from "./middleware/errorHandler.js";
import userRoutes from "./routes/userRoutes.js";
import productRoutes from "./routes/productRoutes.js";
import orderRoutes from "./routes/orderRoutes.js";
import eventRoutes from "./routes/eventRoutes.js";
import pricingRoutes from "./routes/pricingRoutes.js";
import seasonRoutes from "./routes/seasonRoutes.js";
import adminRoutes from "./routes/adminRoutes.js";
import tryOnRoutes from "./routes/tryOnRoutes.js";
import sizeRoutes from "./routes/sizeRoutes.js";

const app = express();

app.use(cors({ origin: process.env.CLIENT_URL }));
app.use(express.json());

app.get("/api/health", (req, res) => {
  res.json({ status: "ok", message: "Server is running" });
});

app.use("/api/auth", authRoutes);
app.use("/api/users", userRoutes);
app.use("/api/products", productRoutes);
app.use("/api/orders", orderRoutes);
app.use("/api/events", eventRoutes);
app.use("/api/pricing", pricingRoutes);
app.use("/api/seasons", seasonRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/try-on", tryOnRoutes);
app.use("/api/size-advice", sizeRoutes);

// These two must come LAST
app.use(notFound);
app.use(errorHandler);

export default app;