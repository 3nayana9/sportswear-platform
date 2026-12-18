import { useEffect, useRef, useState } from "react";
import { FilesetResolver, PoseLandmarker } from "@mediapipe/tasks-vision";

// Landmark numbers from MediaPipe's 33-point pose model
const NOSE = 0;
const SHOULDERS = [11, 12];
const HIPS = [23, 24];
const FEET = [27, 28, 29, 30, 31, 32]; // ankles, heels, toes

const seen = (pose, ids) => ids.every((i) => pose[i].visibility > 0.5);

async function createLandmarker(delegate) {
  const vision = await FilesetResolver.forVisionTasks("/mediapipe/wasm");
  return PoseLandmarker.createFromOptions(vision, {
    baseOptions: { modelAssetPath: "/mediapipe/pose_landmarker_lite.task", delegate },
    runningMode: "VIDEO",
    numPoses: 1,
  });
}

export default function ArSpike() {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const landmarkerRef = useRef(null);
  const streamRef = useRef(null);
  const rafRef = useRef(0);
  const runningRef = useRef(false);
  const lastVideoTime = useRef(-1);
  const stats = useRef({ frames: 0, windowStart: 0, inferTotal: 0, face: false, shoulders: false, hips: false, feet: false });

  const [modelReady, setModelReady] = useState(false);
  const [delegateUsed, setDelegateUsed] = useState("");
  const [running, setRunning] = useState(false);
  const [error, setError] = useState("");
  const [facing, setFacing] = useState("user");
  const [cameraFps, setCameraFps] = useState("-");
  const [info, setInfo] = useState({ fps: 0, ms: 0, resolution: "", face: false, shoulders: false, hips: false, feet: false });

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

  // Load the pose model once. Try the GPU first, fall back to the CPU.
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        let landmarker;
        let used = "GPU";
        try {
          landmarker = await createLandmarker("GPU");
        } catch {
          used = "CPU";
          landmarker = await createLandmarker("CPU");
        }
        if (cancelled) { landmarker.close(); return; }
        landmarkerRef.current = landmarker;
        setDelegateUsed(used);
        setModelReady(true);
      } catch (e) {
        if (!cancelled) setError(`Could not load the pose model: ${e.message}`);
      }
    })();

    return () => {
      cancelled = true;
      stopCamera();
      landmarkerRef.current?.close();
      landmarkerRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const draw = (pose, video, canvas) => {
    if (canvas.width !== video.videoWidth) {
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
    }
    const ctx = canvas.getContext("2d");
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    if (!pose) return;

    pose.forEach((p, i) => {
      if (p.visibility < 0.5) return; // skip points the model is unsure about
      const isTorso = SHOULDERS.includes(i) || HIPS.includes(i);
      const isFoot = FEET.includes(i);
      const isFace = i === NOSE;
      ctx.beginPath();
      ctx.arc(p.x * canvas.width, p.y * canvas.height, isTorso || isFoot || isFace ? 7 : 3, 0, Math.PI * 2);
      ctx.fillStyle = isTorso ? "#2563eb" : isFoot ? "#f97316" : isFace ? "#16a34a" : "#bbb";
      ctx.fill();
    });
  };

  const loop = () => {
    if (!runningRef.current) return;
    const video = videoRef.current;
    const canvas = canvasRef.current;
    const landmarker = landmarkerRef.current;

    if (video && canvas && landmarker && video.readyState >= 2 && video.currentTime !== lastVideoTime.current) {
      lastVideoTime.current = video.currentTime;

      const t0 = performance.now();
      const result = landmarker.detectForVideo(video, t0); // needs an ever-increasing timestamp
      const t1 = performance.now();

      const pose = result.landmarks?.[0];
      draw(pose, video, canvas);

      const s = stats.current;
      s.frames += 1;
      s.inferTotal += t1 - t0;
      s.face = Boolean(pose) && pose[NOSE].visibility > 0.5;
      s.shoulders = Boolean(pose) && seen(pose, SHOULDERS);
      s.hips = Boolean(pose) && seen(pose, HIPS);
      s.feet = Boolean(pose) && seen(pose, FEET);

      // Update the numbers on screen once per second (not every frame)
      if (t1 - s.windowStart >= 1000) {
        setInfo({
          fps: Math.round((s.frames * 1000) / (t1 - s.windowStart)),
          ms: Math.round(s.inferTotal / s.frames),
          resolution: `${video.videoWidth}x${video.videoHeight}`,
          face: s.face,
          shoulders: s.shoulders,
          hips: s.hips,
          feet: s.feet,
        });
        s.frames = 0;
        s.inferTotal = 0;
        s.windowStart = t1;
      }
    }
    rafRef.current = requestAnimationFrame(loop);
  };

  const startCamera = async () => {
    setError("");
    if (!navigator.mediaDevices?.getUserMedia) {
      setError("Camera is not available here. Use localhost or an https address.");
      return;
    }
    try {
      stopCamera();
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: facing,
          width: { ideal: 640 },
          height: { ideal: 480 },
          frameRate: { ideal: 30 },
        },
        audio: false,
      });
      streamRef.current = stream;

      const reported = stream.getVideoTracks()[0]?.getSettings().frameRate;
      setCameraFps(reported ? Math.round(reported) : "unknown");

      videoRef.current.srcObject = stream;
      await videoRef.current.play();

      lastVideoTime.current = -1;
      stats.current = { frames: 0, windowStart: performance.now(), inferTotal: 0, face: false, shoulders: false, hips: false, feet: false };
      runningRef.current = true;
      setRunning(true);
      loop();
    } catch (e) {
      stopCamera();
      if (e.name === "NotAllowedError") setError("Camera permission was denied. Allow the camera and try again.");
      else if (e.name === "NotFoundError") setError("No camera was found on this device.");
      else setError(`Could not start the camera: ${e.message}`);
    }
  };

  const mirror = facing === "user" ? "scaleX(-1)" : "none"; // selfie view looks like a mirror
  const yesNo = (value) => (running ? (value ? "Yes" : "No") : "-");

  return (
    <div style={{ maxWidth: 680 }}>
      <h1>AR spike</h1>
      <p className="muted">A temporary test page. Video is processed on your device and never uploaded.</p>

      {!modelReady && !error && <p>Loading the pose model...</p>}
      {error && <p className="error">{error}</p>}

      <div className="filters">
        <select value={facing} onChange={(e) => setFacing(e.target.value)} disabled={running}>
          <option value="user">Front camera</option>
          <option value="environment">Back camera</option>
        </select>
        {!running ? (
          <button onClick={startCamera} disabled={!modelReady}>Start camera</button>
        ) : (
          <button onClick={stopCamera}>Stop</button>
        )}
      </div>

      <div style={{ position: "relative", width: "100%", background: "#000" }}>
        <video ref={videoRef} playsInline muted style={{ width: "100%", display: "block", transform: mirror }} />
        <canvas
          ref={canvasRef}
          style={{ position: "absolute", top: 0, left: 0, width: "100%", height: "100%", transform: mirror }}
        />
      </div>

      <table className="table" style={{ marginTop: "1rem" }}>
        <tbody>
          <tr><td>Running on</td><td>{delegateUsed || "-"}</td></tr>
          <tr><td>Video size</td><td>{info.resolution || "-"}</td></tr>
          <tr><td>Camera frame rate (reported)</td><td>{running ? cameraFps : "-"}</td></tr>
          <tr><td>Frames per second (processed)</td><td><strong>{running ? info.fps : "-"}</strong></td></tr>
          <tr><td>Detection time per frame</td><td>{running ? `${info.ms} ms` : "-"}</td></tr>
          <tr><td>Face seen (a real body has one)</td><td>{yesNo(info.face)}</td></tr>
          <tr><td>Shoulders seen (jersey)</td><td>{yesNo(info.shoulders)}</td></tr>
          <tr><td>Hips seen (jersey)</td><td>{yesNo(info.hips)}</td></tr>
          <tr><td>Heels and toes seen (shoes)</td><td>{yesNo(info.feet)}</td></tr>
        </tbody>
      </table>
      <p className="muted">
        Blue: shoulders and hips. Orange: ankles, heels and toes. Green: nose. Grey: other points.
      </p>
    </div>
  );
}