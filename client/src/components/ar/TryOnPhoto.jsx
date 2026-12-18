import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { requestTryOn } from "../../api/tryOnApi";
import { recordEvent } from "../../api/eventApi";
import { prepareImage } from "../../utils/imageUtils";
import { startStream, cameraErrorMessage } from "../../ar/camera";
import { useAuth } from "../../hooks/useAuth";
import { useCart } from "../../hooks/useCart";
import PriceTag from "../common/PriceTag";

export default function TryOnPhoto({ product }) {
  const { user } = useAuth();
  const { addItem } = useCart();
  const navigate = useNavigate();

  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const abortRef = useRef(null);
  const photoUrlRef = useRef("");

  const [consent, setConsent] = useState(false);
  const [photoBlob, setPhotoBlob] = useState(null);
  const [photoUrl, setPhotoUrl] = useState("");
  const [resultUrl, setResultUrl] = useState("");
  const [isMock, setIsMock] = useState(false);
  const [working, setWorking] = useState(false);
  const [cameraOn, setCameraOn] = useState(false);
  const [error, setError] = useState("");
  const [size, setSize] = useState("");
  const [message, setMessage] = useState("");

  const closeCamera = () => {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    setCameraOn(false);
  };

  // Show the live camera inside the video element once it exists
  useEffect(() => {
    if (cameraOn && videoRef.current && streamRef.current) {
      videoRef.current.srcObject = streamRef.current;
      videoRef.current.play().catch(() => {});
    }
  }, [cameraOn]);

  // Clean up when leaving the page: stop the camera, cancel the request, free memory
  useEffect(() => {
    return () => {
      streamRef.current?.getTracks().forEach((t) => t.stop());
      abortRef.current?.abort();
      if (photoUrlRef.current) URL.revokeObjectURL(photoUrlRef.current);
    };
  }, []);

  const choosePhoto = async (fileOrBlob) => {
    setError("");
    setResultUrl("");
    try {
      const blob = await prepareImage(fileOrBlob);
      if (photoUrlRef.current) URL.revokeObjectURL(photoUrlRef.current);
      const url = URL.createObjectURL(blob);
      photoUrlRef.current = url;
      setPhotoBlob(blob);
      setPhotoUrl(url);
    } catch (e) {
      setError(e.message);
    }
  };

  const handleFile = (e) => {
    const file = e.target.files?.[0];
    e.target.value = ""; // lets the same file be chosen again
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setError("Please choose an image file");
      return;
    }
    choosePhoto(file);
  };

  const openCamera = async () => {
    setError("");
    try {
      streamRef.current = await startStream("user");
      setCameraOn(true);
    } catch (e) {
      setError(cameraErrorMessage(e));
    }
  };

  const takePhoto = () => {
    const video = videoRef.current;
    if (!video || !video.videoWidth) return;
    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    canvas.getContext("2d").drawImage(video, 0, 0); // the saved photo is not mirrored
    canvas.toBlob((blob) => {
      closeCamera();
      if (blob) choosePhoto(blob);
    }, "image/jpeg", 0.92);
  };

  const reset = () => {
    abortRef.current?.abort();
    if (photoUrlRef.current) URL.revokeObjectURL(photoUrlRef.current);
    photoUrlRef.current = "";
    setPhotoBlob(null);
    setPhotoUrl("");
    setResultUrl("");
    setError("");
    setWorking(false);
  };

  const generate = async () => {
    if (!consent || !photoBlob || working) return;
    setError("");
    setResultUrl("");
    setWorking(true);

    const controller = new AbortController();
    abortRef.current = controller;
    try {
      const data = await requestTryOn(product._id, photoBlob, controller.signal);
      setResultUrl(data.image);
      setIsMock(data.mock);
    } catch (err) {
      if (err.code === "ERR_CANCELED") return;
      setError(err.response?.data?.message || "Could not create your try-on. Please try again.");
    } finally {
      setWorking(false);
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

  if (!user) {
    return (
      <div>
        <p><Link to={`/products/${product._id}`}>← Back to product</Link></p>
        <h1>Try on: {product.name}</h1>
        <p>Please log in to use the try-on.</p>
        <Link to="/login" state={{ from: { pathname: `/try-on/${product._id}` } }}>
          <button>Log in</button>
        </Link>
      </div>
    );
  }

  return (
    <div>
      <p><Link to={`/products/${product._id}`}>← Back to product</Link></p>
      <h1>Try on: {product.name}</h1>
      <p><PriceTag product={product} /></p>

      <div className="muted" style={{ marginBottom: "1rem" }}>
        For the best result: face the camera, stand straight with arms relaxed, plain background, good light.
        A portrait photo (taller than wide) works best.
      </div>

      <label style={{ display: "block", marginBottom: "0.75rem" }}>
        <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} />{" "}
        I agree to my photo being sent to an AI service to create the try-on image. It is not saved.
      </label>

      {error && <p className="error">{error}</p>}

      {cameraOn ? (
        <div>
          <div className="tryon-cam">
            <video ref={videoRef} playsInline muted />
          </div>
          <div className="actions" style={{ flexDirection: "row", maxWidth: "none", marginTop: "0.5rem" }}>
            <button onClick={takePhoto}>Take photo</button>
            <button onClick={closeCamera}>Cancel</button>
          </div>
        </div>
      ) : (
        <div className="actions" style={{ flexDirection: "row", flexWrap: "wrap", maxWidth: "none" }}>
          <label className="btn-like">
            Upload a photo
            <input type="file" accept="image/*" onChange={handleFile} hidden />
          </label>
          <label className="btn-like">
            Take a photo (phone)
            <input type="file" accept="image/*" capture="user" onChange={handleFile} hidden />
          </label>
          <button onClick={openCamera}>Use my webcam</button>
        </div>
      )}

      {photoUrl && (
        <div style={{ marginTop: "1rem" }}>
          <div className="compare">
            <figure>
              <figcaption>Your photo</figcaption>
              <img src={photoUrl} alt="Your photo" />
            </figure>
            <figure>
              <figcaption>With {product.name}</figcaption>
              {resultUrl ? (
                <img src={resultUrl} alt="Try-on result" />
              ) : (
                <div className="compare-empty">
                  {working
                    ? "Creating your try-on. This can take up to a minute..."
                    : "Your try-on will appear here"}
                </div>
              )}
            </figure>
          </div>

          {resultUrl && isMock && (
            <p className="muted">Demo mode: this is not a real try-on yet, just your photo.</p>
          )}
          {resultUrl && !isMock && (
            <p className="muted">AI-generated preview. Colours and details may differ from the real jersey.</p>
          )}

          <div className="actions" style={{ flexDirection: "row", flexWrap: "wrap", maxWidth: "none" }}>
            <button onClick={generate} disabled={!consent || working}>
              {working ? "Working..." : resultUrl ? "Try again" : "Try it on"}
            </button>
            <button onClick={reset} disabled={working}>Use a different photo</button>
          </div>
          {!consent && <p className="muted">Tick the box above to continue.</p>}
        </div>
      )}

      {resultUrl && (
        <div style={{ marginTop: "1.5rem" }}>
          <h3>Like it? Choose your size</h3>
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
          <p className="muted">This is a visual preview. Use the size advisor on the product page for the right fit.</p>
        </div>
      )}
    </div>
  );
}