import { FilesetResolver, PoseLandmarker } from "@mediapipe/tasks-vision";

async function create(delegate) {
  const vision = await FilesetResolver.forVisionTasks("/mediapipe/wasm");
  return PoseLandmarker.createFromOptions(vision, {
    baseOptions: { modelAssetPath: "/mediapipe/pose_landmarker_lite.task", delegate },
    runningMode: "VIDEO",
    numPoses: 1,
  });
}

// Loads the pose model, trying the graphics chip first and the CPU if that fails
export async function loadLandmarker() {
  try {
    return { landmarker: await create("GPU"), delegate: "GPU" };
  } catch {
    return { landmarker: await create("CPU"), delegate: "CPU" };
  }
}