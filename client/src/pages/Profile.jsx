import { useEffect, useState } from "react";
import api from "../api/axiosInstance";
import { useAuth } from "../hooks/useAuth";

const MEASURE_FIELDS = ["heightCm", "weightKg", "footLengthCm", "chestCm"];

export default function Profile() {
  const { setUser } = useAuth();
  const [form, setForm] = useState({
    name: "", heightCm: "", weightKg: "", footLengthCm: "", chestCm: "", fitPreference: "regular",
  });
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  // Load the saved profile when the page opens
  useEffect(() => {
    api
      .get("/users/me")
      .then((res) => {
        const u = res.data.user;
        const m = u.measurements || {};
        setForm({
          name: u.name,
          heightCm: m.heightCm ?? "",
          weightKg: m.weightKg ?? "",
          footLengthCm: m.footLengthCm ?? "",
          chestCm: m.chestCm ?? "",
          fitPreference: m.fitPreference || "regular",
        });
      })
      .catch(() => setError("Could not load your profile"))
      .finally(() => setLoading(false));
  }, []);

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setMessage("");
    setError("");

    // Only send measurements that were filled in, as numbers
    const measurements = { fitPreference: form.fitPreference };
    for (const key of MEASURE_FIELDS) {
      if (form[key] !== "") measurements[key] = Number(form[key]);
    }

    try {
      const res = await api.put("/users/me", { name: form.name, measurements });
      // Update the name shown in the navbar
      setUser((prev) => ({ ...prev, name: res.data.user.name }));
      setMessage("Profile saved");
    } catch (err) {
      setError(err.response?.data?.message || "Could not save your profile");
    }
  };

  if (loading) return <p>Loading...</p>;

  return (
    <form onSubmit={handleSubmit} style={{ maxWidth: 360 }}>
      <h1>My profile</h1>
      {message && <p className="success">{message}</p>}
      {error && <p className="error">{error}</p>}

      <label>Name</label>
      <input name="name" value={form.name} onChange={handleChange} required />

      <h3>Measurements (used for size advice)</h3>
      <label>Height (cm)</label>
      <input name="heightCm" type="number" value={form.heightCm} onChange={handleChange} />
      <label>Weight (kg)</label>
      <input name="weightKg" type="number" value={form.weightKg} onChange={handleChange} />
      <label>Foot length (cm)</label>
      <input name="footLengthCm" type="number" step="0.1" value={form.footLengthCm} onChange={handleChange} />
      <label>Chest (cm)</label>
      <input name="chestCm" type="number" value={form.chestCm} onChange={handleChange} />
      <label>Fit preference</label>
      <select name="fitPreference" value={form.fitPreference} onChange={handleChange}>
        <option value="snug">Snug</option>
        <option value="regular">Regular</option>
        <option value="loose">Loose</option>
      </select>

      <button type="submit">Save</button>
    </form>
  );
}