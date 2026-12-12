import cron from "node-cron";
import { repriceAll } from "../services/pricingEngine.js";

let running = false; // stops two runs from overlapping

// Runs the pricing engine on a schedule. Default: at minute 0 of every hour.
// Set PRICING_CRON in .env to change it ("*/5 * * * *" = every 5 minutes, "off" = disabled).
export function startPricingJob() {
  const schedule = process.env.PRICING_CRON || "0 * * * *";
  if (schedule === "off") {
    console.log("Pricing job disabled");
    return;
  }
  if (!cron.validate(schedule)) {
    console.error(`Invalid PRICING_CRON value: ${schedule}`);
    return;
  }

  cron.schedule(schedule, async () => {
    if (running) return;
    running = true;
    try {
      const results = await repriceAll();
      const changed = results.filter((r) => r.changed).length;
      console.log(`[pricing] ${results.length} checked, ${changed} changed`);
    } catch (err) {
      console.error("[pricing] run failed:", err.message);
    } finally {
      running = false;
    }
  });
  console.log(`Pricing job scheduled: ${schedule}`);
}