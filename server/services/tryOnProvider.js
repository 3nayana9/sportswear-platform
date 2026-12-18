import AppError from "../utils/AppError.js";

// The one place that talks to a try-on service.
// TRYON_PROVIDER=mock returns the person's photo unchanged (for building and testing).
export async function generateTryOn({ person }) {
  const provider = process.env.TRYON_PROVIDER || "mock";

  if (provider === "mock") {
    await new Promise((resolve) => setTimeout(resolve, 1500)); // pretend to work
    return { buffer: person.buffer, mime: person.mime, mock: true };
  }

  throw new AppError(`Try-on provider "${provider}" is not set up yet`, 501);
}