import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { fetchSizeProfile, requestSizeAdvice } from "../../api/sizeApi";
import { useAuth } from "../../hooks/useAuth";

const toNumber = (v) => (v === "" ? undefined : Number(v));

export default function SizeAdvisor({ product, onApply }) {
  const { user } = useAuth();
  const isJersey = product.category === "jersey";

  const [open, setOpen] = useState(false);
  const [profileLoaded, setProfileLoaded] = useState(false);
  const [form, setForm] = useState({
    heightCm: "",
    weightKg: "",
    chestCm: "",
    footLengthCm: "",
    fitPreference: "regular",
  });
  const [save, setSave] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState(null);
  const [applied, setApplied] = useState(false);

  // The first time the panel opens, fill the form from the user's saved measurements
  useEffect(() => {
    if (!open || !user || profileLoaded) return;
    let ignore = false;
    fetchSizeProfile()
      .then((m) => {
        if (ignore) return;
        setForm({
          heightCm: m.heightCm ?? "",
          weightKg: m.weightKg ?? "",
          chestCm: m.chestCm ?? "",
          footLengthCm: m.footLengthCm ?? "",
          fitPreference: m.fitPreference || "regular",
        });
      })
      .catch(() => {})
      .finally(() => { if (!ignore) setProfileLoaded(true); });
    return () => { ignore = true; };
  }, [open, user, profileLoaded]);

  const update = (key) => (e) => {
    setForm((f) => ({ ...f, [key]: e.target.value }));
    setResult(null);
    setError("");
    setApplied(false);
  };

  const submit = async (e) => {
    e.preventDefault();
    if (loading) return;
    setLoading(true);
    setError("");
    setResult(null);
    setApplied(false);
    try {
      const measurements = {
        heightCm: toNumber(form.heightCm),
        weightKg: toNumber(form.weightKg),
        chestCm: isJersey ? toNumber(form.chestCm) : undefined,
        footLengthCm: isJersey ? undefined : toNumber(form.footLengthCm),
        fitPreference: form.fitPreference,
      };
      setResult(await requestSizeAdvice(product._id, measurements, save));
    } catch (err) {
      setError(err.response?.data?.message || "Could not get a recommendation. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const inStock = result?.size
    ? (product.sizes.find((s) => s.label === result.size)?.stock ?? 0) > 0
    : false;

  return (
    <div style={{ margin: "1rem 0" }}>
      <button type="button" onClick={() => setOpen((o) => !o)}>
        {open ? "Hide size advisor" : "Find my size"}
      </button>

      {open && (
        <div className="size-advisor">
          {!user ? (
            <p>
              <Link to="/login" state={{ from: { pathname: `/products/${product._id}` } }}>Log in</Link>{" "}
              to get a size recommendation.
            </p>
          ) : (
            <form className="size-form" onSubmit={submit}>
              <label>
                Height (cm)
                <input type="number" step="any" min="120" max="230" value={form.heightCm} onChange={update("heightCm")} />
              </label>
              {isJersey ? (
                <>
                  <label>
                    Weight (kg)
                    <input type="number" step="any" min="30" max="200" value={form.weightKg} onChange={update("weightKg")} />
                  </label>
                  <label className="full">
                    Chest around the fullest part (cm), optional but more accurate
                    <input type="number" step="any" min="60" max="160" value={form.chestCm} onChange={update("chestCm")} />
                  </label>
                </>
              ) : (
                <label>
                  Foot length, heel to longest toe (cm)
                  <input type="number" step="any" min="18" max="36" value={form.footLengthCm} onChange={update("footLengthCm")} />
                </label>
              )}
              <label className="full">
                Preferred fit
                <select value={form.fitPreference} onChange={update("fitPreference")}>
                  <option value="snug">Snug</option>
                  <option value="regular">Regular</option>
                  <option value="loose">Loose</option>
                </select>
              </label>
              <label className="full" style={{ flexDirection: "row", gap: "0.5rem" }}>
                <input type="checkbox" checked={save} onChange={(e) => setSave(e.target.checked)} />
                Save these measurements to my profile
              </label>
              <div className="full">
                <button type="submit" disabled={loading}>{loading ? "Working..." : "Recommend my size"}</button>
              </div>
            </form>
          )}

          {error && <p className="error">{error}</p>}

          {result && result.applicable === false && <p className="muted">{result.message}</p>}
          {result && result.needsInput && <p className="error">{result.message}</p>}

          {result && result.size && (
            <div style={{ marginTop: "1rem" }}>
              <p style={{ fontSize: "1.1rem" }}>
                Recommended size: <strong>{result.size}</strong>
                <span className={`badge badge-${result.confidence}`}>{result.confidence} confidence</span>
              </p>
              {result.alternative && (
                <p>You are between sizes. Size <strong>{result.alternative}</strong> may also suit you.</p>
              )}
              <ul>
                {result.reasons.map((r, i) => <li key={i}>{r}</li>)}
              </ul>
              {result.warnings.map((w, i) => <p key={i} className="error">{w}</p>)}
              {inStock && (
                <button
                  type="button"
                  onClick={() => { onApply(result.size); setApplied(true); }}
                >
                  Use size {result.size}
                </button>
              )}
              {applied && <span className="success" style={{ marginLeft: "0.5rem" }}>Size selected</span>}
              <p className="muted">This is a guide based on the brand's size chart, not a guarantee of fit.</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}