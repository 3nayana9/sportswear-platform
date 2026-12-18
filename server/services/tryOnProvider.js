import { spawn } from "node:child_process";
import crypto from "node:crypto";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import AppError from "../utils/AppError.js";

const SERVER_ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const CACHE_DIR = path.join(SERVER_ROOT, "tryon-cache");
const PRODUCT_PHOTOS = path.join(SERVER_ROOT, "..", "client", "public", "products");
const SCRIPT = path.join(SERVER_ROOT, "scripts", "tryon_space.py");
const TIMEOUT_MS = 120000;

// Only one try-on at a time: the free GPU quota is small and the Space queues anyway
let queue = Promise.resolve();
const runOneAtATime = (task) => {
  const result = queue.then(task, task);
  queue = result.catch(() => {});
  return result;
};

// Works out the garment photo for a product: a web link, or a file in client/public/products
async function garmentSource(product) {
  const image = product.images?.[0] || "";

  if (/^https?:\/\//i.test(image)) {
    if (image.includes("placehold.co")) {
      throw new AppError("This product needs a real photo before it can be tried on", 400);
    }
    return image;
  }

  const match = image.match(/^\/products\/([A-Za-z0-9._-]+)$/);
  if (!match || match[1].includes("..")) {
    throw new AppError("This product has no usable photo for try-on", 400);
  }
  const file = path.join(PRODUCT_PHOTOS, match[1]);
  try {
    await fs.access(file);
  } catch {
    throw new AppError("The product photo file could not be found on the server", 400);
  }
  return file;
}

function sniffMime(buf) {
  if (buf[0] === 0xff && buf[1] === 0xd8) return "image/jpeg";
  if (buf.toString("ascii", 1, 4) === "PNG") return "image/png";
  if (buf.toString("ascii", 0, 4) === "RIFF") return "image/webp";
  return "image/png";
}

function runPython(args) {
  return new Promise((resolve, reject) => {
    const bin = process.env.PYTHON_BIN || "python";
    const child = spawn(bin, [SCRIPT, ...args], { env: process.env });
    let out = "";
    let err = "";

    const timer = setTimeout(() => {
      child.kill();
      reject(new AppError("The try-on service took too long. Please try again.", 504));
    }, TIMEOUT_MS);

    child.stdout.on("data", (d) => { out += d; });
    child.stderr.on("data", (d) => { err += d; });
    child.on("error", () => {
      clearTimeout(timer);
      reject(new AppError(`Python could not be started (command: ${bin}). Is it installed?`, 500));
    });
    child.on("close", () => {
      clearTimeout(timer);
      const line = out.trim().split("\n").filter(Boolean).pop();
      try {
        resolve(JSON.parse(line));
      } catch {
        console.error("tryon_space.py gave an unexpected reply:", out, err);
        reject(new AppError("The try-on service returned an unexpected reply", 502));
      }
    });
  });
}

function mapError(reply) {
  switch (reply.error) {
    case "quota":
      return new AppError("The free try-on service has reached its daily limit. Please try again tomorrow.", 429);
    case "unavailable":
      return new AppError("The try-on service is not available right now. Please try again later.", 503);
    case "timeout":
      return new AppError("The try-on service took too long. Please try again.", 504);
    default:
      console.error("Try-on failed:", reply.message);
      return new AppError(
        "The try-on could not be created. Try a clearer, front-facing photo with your upper body visible.",
        502
      );
  }
}

export async function generateTryOn({ person, product }) {
  const provider = process.env.TRYON_PROVIDER || "mock";

  if (provider === "mock") {
    await new Promise((resolve) => setTimeout(resolve, 1500)); // pretend to work
    return { buffer: person.buffer, mime: person.mime, mock: true };
  }
  if (provider !== "space") {
    throw new AppError(`Try-on provider "${provider}" is not set up`, 501);
  }

  const space = process.env.TRYON_SPACE || "yisol/IDM-VTON";
  const garment = await garmentSource(product);

  // The same photo and the same jersey give the same result, so we save it and reuse it
  const useCache = process.env.TRYON_CACHE !== "off";
  const key = crypto
    .createHash("sha256")
    .update(person.buffer)
    .update(`|${product._id}|${garment}|${space}`)
    .digest("hex");
  const cachePath = path.join(CACHE_DIR, `${key}.img`);

  if (useCache) {
    try {
      const buffer = await fs.readFile(cachePath);
      return { buffer, mime: sniffMime(buffer), cached: true };
    } catch {
      // not saved yet: carry on and generate it
    }
  }

  const buffer = await runOneAtATime(async () => {
    const dir = await fs.mkdtemp(path.join(os.tmpdir(), "tryon-"));
    try {
      const personPath = path.join(dir, "person.jpg");
      const outPath = path.join(dir, "result.img");
      await fs.writeFile(personPath, person.buffer);

      const reply = await runPython([personPath, garment, outPath, product.name, space]);
      if (!reply.ok) throw mapError(reply);
      return await fs.readFile(outPath);
    } finally {
      await fs.rm(dir, { recursive: true, force: true }); // the photo never stays on disk
    }
  });

  if (useCache) {
    try {
      await fs.mkdir(CACHE_DIR, { recursive: true });
      await fs.writeFile(cachePath, buffer);
    } catch {
      // caching is a bonus: never fail the request because of it
    }
  }
  return { buffer, mime: sniffMime(buffer), cached: false };
}