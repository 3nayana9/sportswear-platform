import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { loadLandmarker } from "../../ar/landmarker";
import { startStream, cameraErrorMessage } from "../../ar/camera";
import { drawJersey } from "../../ar/jerseyOverlay";
import { LM, MIN_VISIBILITY, LOST_AFTER_MS, REQUIRE_FACE, DEFAULT_FIT } from "../../ar/poseConfig";
import { useCart } from "../../hooks/useCart";
import { recordEvent } from "../../api/eventApi";
import PriceTag from "../common/PriceTag";

const visible = (pose, ids) => ids.every((i) => pose[i].visibility > MIN_VISIBILITY);
const lerp = (a, b, t) => a + (b - a) * t;
// Eases a point toward its newest position. A missing target means "no point".
const easePoint = (current, target, t) => {
  if (!target) return null;
  if (!current) return { ...target };
  return { x: lerp(current.x, target.x, t), y: lerp(current.y, target.y, t) };
};

const FIT_SLIDERS = [
  ["widthFactor", "Jersey width", 1.0, 2.2, 0.05],
  ["hipMargin", "Hip room", 0, 0.8, 0.05],
  ["topOffset", "Top above shoulders", 0, 0.4, 0.01],
  ["hemBelowHip", "Length below hips", 0, 1.2, 0.05],
  ["sleeve", "Sleeve length", 0, 0.9, 0.05],
  ["smoothing", "Smoothing (1 = none)", 0.1, 1, 0.05],
];

export default function TryOnView({ product }) {
  const navigate = useNavigate();
  const { addItem } = useCart();

  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const landmarkerRef = useRef(null);
  const streamRef = useRef(null);
  const rafRef = useRef(0);
  const runningRef = useRef(false);
  const lastVideoTime = useRef(-1);
  const targetRef = useRef(null);     // newest detected points
  const currentRef = useRef(null);    // smoothed points that are actually drawn
  const lastSeenRef = useRef(0);
  const hintRef = useRef("");
  const counters = useRef({ detect: 0, render: 0, windowStart: 0 });
  const fitRef = useRef(DEFAULT_FIT);
  const colorRef = useRef("#1d4ed8");

  const [modelReady, setModelReady] = useState(false);
  const [delegate, setDelegate] = useState("");
  const [running, setRunning] = useState(false);
  const [error, setError] = useState("");
  const [hint, setHint] = useState("");
  const [fit, setFit] = useState(DEFAULT_FIT);
  const [color, setColor] = useState("#1d4ed8");
  const [showFit, setShowFit] = useState(false);
  const [rates, setRates] = useState({ detect: 0, render: 0 });
  const [videoSize, setVideoSize] = useState({ w: 4, h: 3 });
  const [size, setSize] = useState("");
  const [message, setMessage] = useState("");

  // The animation loop reads these through refs, so sliders update it instantly
  useEffect(() => { fitRef.current = fit; }, [fit]);
  useEffect(() => { colorRef.current = color; }, [color]);

  const stopCamera = () => {
    runningRef.current = false;
    cancelAnimationFrame(rafRef.current);
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    if (videoRef.current) videoRef.current.srcObject = null;
    const canvas = canvasRef.current;
    if (canvas) canvas.getContext("2d").clearRect(0, 0, canvas.width, canvas.height);
    setRunning(false);
  };

  // Load the pose model once when the page opens
  useEffect(() => {
    let cancelled = false;
    loadLandmarker()
      .then(({ landmarker, delegate: used }) => {
        if (cancelled) { landmarker.close(); return; }
        landmarkerRef.current = landmarker;
        setDelegate(used);
        setModelReady(true);
      })
      .catch((e) => { if (!cancelled) setError(`Could not load the try-on engine: ${e.message}`); });

    return () => {
      cancelled = true;
      stopCamera();
      landmarkerRef.current?.close();
      landmarkerRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const loop = () => {
    if (!runningRef.current) return;
    const video = videoRef.current;
    const canvas = canvasRef.current;
    const landmarker = landmarkerRef.current;
    if (!video || !canvas || !landmarker) return;

    const now = performance.now();
    const counter = counters.current;

    // 1. Detect, but only when the camera has delivered a NEW frame
    if (video.readyState >= 2 && video.currentTime !== lastVideoTime.current) {
      lastVideoTime.current = video.currentTime;
      if (canvas.width !== video.videoWidth) {
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
      }

      const pose = landmarker.detectForVideo(video, now).landmarks?.[0];
      counter.detect += 1;

      const found =
        pose &&
        visible(pose, [LM.L_SHOULDER, LM.R_SHOULDER]) &&
        (!REQUIRE_FACE || pose[LM.NOSE].visibility > MIN_VISIBILITY);

      if (found) {
        const px = (i) => ({ x: pose[i].x * canvas.width, y: pose[i].y * canvas.height });
        const hipsSeen = visible(pose, [LM.L_HIP, LM.R_HIP]);
        targetRef.current = {
          ls: px(LM.L_SHOULDER),
          rs: px(LM.R_SHOULDER),
          lh: hipsSeen ? px(LM.L_HIP) : null,
          rh: hipsSeen ? px(LM.R_HIP) : null,
        };
        lastSeenRef.current = now;
      }
    }

    // 2. Draw on EVERY screen refresh, easing toward the newest detection
    const ctx = canvas.getContext("2d");
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    const tracking = targetRef.current && now - lastSeenRef.current < LOST_AFTER_MS;
    if (tracking) {
      const t = fitRef.current.smoothing;
      const cur = currentRef.current;
      const tgt = targetRef.current;
      currentRef.current = {
        ls: easePoint(cur?.ls, tgt.ls, t),
        rs: easePoint(cur?.rs, tgt.rs, t),
        lh: easePoint(cur?.lh, tgt.lh, t),
        rh: easePoint(cur?.rh, tgt.rh, t),
      };
      drawJersey(ctx, currentRef.current, fitRef.current, colorRef.current);
    } else {
      currentRef.current = null;
    }

    // Show the hint only when it changes (not every frame)
    const nextHint = tracking ? "" : "Stand back so your face and shoulders are in view";
    if (nextHint !== hintRef.current) {
      hintRef.current = nextHint;
      setHint(nextHint);
    }

    // Measure both speeds once per second (useful numbers for your report)
    counter.render += 1;
    const elapsed = now - counter.windowStart;
    if (elapsed >= 1000) {
      setRates({
        detect: Math.round((counter.detect * 1000) / elapsed),
        render: Math.round((counter.render * 1000) / elapsed),
      });
      counter.detect = 0;
      counter.render = 0;
      counter.windowStart = now;
    }

    rafRef.current = requestAnimationFrame(loop);
  };

  const startCamera = async () => {
    setError("");
    setMessage("");
    try {
      stopCamera();
      const stream = await startStream("user");
      streamRef.current = stream;
      const video = videoRef.current;
      video.srcObject = stream;
      await video.play();
      setVideoSize({ w: video.videoWidth || 4, h: video.videoHeight || 3 });

      lastVideoTime.current = -1;
      targetRef.current = null;
      currentRef.current = null;
      hintRef.current = "__reset__"; // forces the hint to show on the first frame
      counters.current = { detect: 0, render: 0, windowStart: performance.now() };
      runningRef.current = true;
      setRunning(true);
      loop();
    } catch (e) {
      stopCamera();
      setError(cameraErrorMessage(e));
    }
  };

  const handleAddToCart = () => {
    if (!size) {
      setMessage("Please choose a size first");
      return;
    }
    addItem(product._id, size, 1);
    recordEvent(product._id, "cart");
    setMessage("Added to cart");
  };

  return (
    <div>
      <p><Link to={`/products/${product._id}`}>← Back to product</Link></p>
      <h1>Try on: {product.name}</h1>
      <p><PriceTag product={product} /></p>

      {!modelReady && !error && <p className="muted">Loading the try-on engine...</p>}

      {error && (
        <div>
          <p className="error">{error}</p>
          <img src={product.images?.[0]} alt={product.name} style={{ maxWidth: 320, borderRadius: 8 }} />
          <p className="muted">
            Live try-on is not available, but you can still choose a size and buy from the{" "}
            <Link to={`/products/${product._id}`}>product page</Link>.
          </p>
        </div>
      )}

      {!running && !error && (
        <p className="muted">
          Your camera is used only on this device. Nothing is recorded or uploaded.
        </p>
      )}

      <div className="actions" style={{ flexDirection: "row", maxWidth: "none", margin: "0 0 0.75rem" }}>
        {!running ? (
          <button onClick={startCamera} disabled={!modelReady}>Start camera</button>
        ) : (
          <button onClick={stopCamera}>Stop camera</button>
        )}
        <label style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
          Jersey colour
          <input type="color" value={color} onChange={(e) => setColor(e.target.value)} style={{ margin: 0, padding: 0, height: 32 }} />
        </label>
      </div>

      <div className="tryon-stage" style={{ aspectRatio: `${videoSize.w} / ${videoSize.h}` }}>
        <video ref={videoRef} playsInline muted />
        <canvas ref={canvasRef} />
        {running && hint && <div className="tryon-hint">{hint}</div>}
      </div>

      <h3>Choose your size</h3>
      <div className="sizes">
        {product.sizes.map((s) => (
          <button
            key={s.label}
            disabled={s.stock === 0}
            className={s.label === size ? "size selected" : "size"}
            onClick={() => { setSize(s.label); setMessage(""); }}
          >
            {s.label}
          </button>
        ))}
      </div>
      <div style={{ marginTop: "0.75rem" }}>
        <button onClick={handleAddToCart} disabled={product.totalStock === 0}>Add to cart</button>
        {message && (
          <span className={message === "Added to cart" ? "success" : "error"} style={{ marginLeft: "0.75rem" }}>
            {message}
            {message === "Added to cart" && (
              <> · <a href="/cart" onClick={(e) => { e.preventDefault(); navigate("/cart"); }}>View cart</a></>
            )}
          </span>
        )}
      </div>

      <p className="muted" style={{ marginTop: "1rem" }}>
        This is a visual preview. Use the size advisor on the product page for the right fit.
      </p>

      <p>
        <button className="link" onClick={() => setShowFit((v) => !v)}>
          {showFit ? "Hide fit controls" : "Show fit controls (developer)"}
        </button>
      </p>

      {showFit && (
        <div style={{ maxWidth: 520 }}>
          {FIT_SLIDERS.map(([key, label, min, max, step]) => (
            <div key={key} className="fit-row">
              <span>{label}</span>
              <input type="range" min={min} max={max} step={step} value={fit[key]}
                onChange={(e) => setFit({ ...fit, [key]: Number(e.target.value) })} />
              <span>{fit[key]}</span>
            </div>
          ))}
          <p className="muted">
            Running on {delegate || "-"} · detection {rates.detect}/s · drawing {rates.render}/s
          </p>
          <p className="muted">When it looks right, copy these into <code>DEFAULT_FIT</code> in <code>ar/poseConfig.js</code>:</p>
          <pre>{JSON.stringify(fit, null, 2)}</pre>
        </div>
      )}
    </div>
  );
}