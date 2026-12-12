import dns from "node:dns";
dns.setServers(["8.8.8.8", "1.1.1.1"]);

import "dotenv/config"; // loads the values from .env (must stay first)
import app from "./app.js";
import connectDB from "./config/db.js";
import { startPricingJob } from "./jobs/pricingJob.js";

const PORT = process.env.PORT || 5000;

await connectDB();

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
  startPricingJob();
});