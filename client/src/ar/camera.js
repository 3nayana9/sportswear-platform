export async function startStream(facingMode = "user") {
  if (!navigator.mediaDevices?.getUserMedia) {
    const error = new Error("Camera is not available");
    error.name = "NoCameraApi";
    throw error;
  }
  return navigator.mediaDevices.getUserMedia({
    video: { facingMode, width: { ideal: 640 }, height: { ideal: 480 }, frameRate: { ideal: 30 } },
    audio: false,
  });
}

// Turns a browser camera error into a message a shopper can understand
export function cameraErrorMessage(error) {
  switch (error.name) {
    case "NotAllowedError":
      return "Camera permission was denied. Allow the camera in your browser and try again.";
    case "NotFoundError":
      return "No camera was found on this device.";
    case "NotReadableError":
      return "Your camera is being used by another app. Close it and try again.";
    case "NoCameraApi":
      return "The camera is not available here. Open the secure (https) version of this page.";
    default:
      return `Could not start the camera: ${error.message}`;
  }
}