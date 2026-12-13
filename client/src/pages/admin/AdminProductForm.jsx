import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { fetchProduct, createProduct, updateProduct } from "../../api/productApi";
import AdminNav from "../../components/admin/AdminNav";

const CATEGORIES = ["jersey", "footwear", "equipment", "accessories"];

const DEFAULT_SIZES = {
  jersey: ["S", "M", "L", "XL"],
  footwear: ["6", "7", "8", "9", "10", "11"],
  equipment: ["One Size"],
  accessories: ["One Size"],
};
const sizesFor = (category) => DEFAULT_SIZES[category].map((label) => ({ label, stock: 10 }));

// Standard size charts, attached to new jerseys and footwear
const JERSEY_CHART = [
  { label: "S", chestMinCm: 86, chestMaxCm: 94 },
  { label: "M", chestMinCm: 94, chestMaxCm: 102 },
  { label: "L", chestMinCm: 102, chestMaxCm: 110 },
  { label: "XL", chestMinCm: 110, chestMaxCm: 118 },
];
const SHOE_CHART = [
  { label: "6", footMinCm: 24.0, footMaxCm: 24.6 },
  { label: "7", footMinCm: 24.7, footMaxCm: 25.4 },
  { label: "8", footMinCm: 25.5, footMaxCm: 26.2 },
  { label: "9", footMinCm: 26.3, footMaxCm: 27.0 },
  { label: "10", footMinCm: 27.1, footMaxCm: 27.8 },
  { label: "11", footMinCm: 27.9, footMaxCm: 28.6 },
];

const EMPTY = {
  name: "", description: "", category: "jersey", sport: "general", brand: "",
  fitTendency: 0, basePrice: "", image: "", isSpecial: false, sizes: sizesFor("jersey"),
};

export default function AdminProductForm() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();

  const [form, setForm] = useState(EMPTY);
  const [loading, setLoading] = useState(isEdit);
  const [loadError, setLoadError] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!isEdit) return;
    let ignore = false;
    fetchProduct(id)
      .then((p) => {
        if (ignore) return;
        setForm({
          name: p.name,
          description: p.description || "",
          category: p.category,
          sport: p.sport,
          brand: p.brand,
          fitTendency: p.fitTendency,
          basePrice: p.basePrice,
          image: p.images?.[0] || "",
          isSpecial: p.isSpecial,
          sizes: p.sizes.map((s) => ({ label: s.label, stock: s.stock })),
        });
      })
      .catch(() => { if (!ignore) setLoadError("Product not found"); })
      .finally(() => { if (!ignore) setLoading(false); });
    return () => { ignore = true; };
  }, [id, isEdit]);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setForm((prev) => ({ ...prev, [name]: type === "checkbox" ? checked : value }));
  };

  // New products only: picking a category loads its usual sizes
  const handleCategory = (e) => {
    const category = e.target.value;
    setForm((prev) => ({ ...prev, category, sizes: sizesFor(category) }));
  };

  const updateSize = (index, field, value) =>
    setForm((prev) => ({
      ...prev,
      sizes: prev.sizes.map((s, i) => (i === index ? { ...s, [field]: value } : s)),
    }));
  const addSize = () => setForm((prev) => ({ ...prev, sizes: [...prev.sizes, { label: "", stock: 0 }] }));
  const removeSize = (index) =>
    setForm((prev) => ({ ...prev, sizes: prev.sizes.filter((_, i) => i !== index) }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    // Checks the server would also make, but friendlier to show first
    const labels = form.sizes.map((s) => s.label.trim());
    if (form.sizes.length === 0) return setError("Add at least one size");
    if (labels.some((l) => !l)) return setError("Every size needs a label");
    if (new Set(labels).size !== labels.length) return setError("Size labels must be different from each other");
    if (form.sizes.some((s) => !Number.isInteger(Number(s.stock)) || Number(s.stock) < 0)) {
      return setError("Stock must be a whole number, 0 or more");
    }
    if (!(Number(form.basePrice) > 0)) return setError("Base price must be more than 0");

    const body = {
      name: form.name.trim(),
      description: form.description.trim(),
      category: form.category,
      sport: form.sport.trim() || "general",
      brand: form.brand.trim(),
      fitTendency: Number(form.fitTendency),
      basePrice: Number(form.basePrice),
      isSpecial: form.isSpecial,
      images: form.image.trim() ? [form.image.trim()] : [],
      sizes: form.sizes.map((s) => ({ label: s.label.trim(), stock: Number(s.stock) })),
    };
    if (!isEdit) {
      if (form.category === "jersey") body.sizeChart = JERSEY_CHART;
      if (form.category === "footwear") body.sizeChart = SHOE_CHART;
    }

    setSaving(true);
    try {
      if (isEdit) await updateProduct(id, body);
      else await createProduct(body);
      navigate("/admin/products");
    } catch (err) {
      setError(err.response?.data?.message || "Could not save the product");
      setSaving(false);
    }
  };

  if (loading) return <p>Loading...</p>;
  if (loadError) return <div><AdminNav /><p className="error">{loadError}</p><Link to="/admin/products">Back</Link></div>;

  return (
    <div>
      <AdminNav />
      <h1>{isEdit ? "Edit product" : "Add product"}</h1>
      <form onSubmit={handleSubmit} style={{ maxWidth: 520 }}>
        {error && <p className="error">{error}</p>}

        <label>Name</label>
        <input name="name" value={form.name} onChange={handleChange} required />

        <label>Description</label>
        <textarea name="description" rows={3} value={form.description} onChange={handleChange} style={{ width: "100%" }} />

        <label>Category {isEdit && <small className="muted">(cannot be changed)</small>}</label>
        <select name="category" value={form.category} onChange={handleCategory} disabled={isEdit}>
          {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>

        <label>Sport</label>
        <input name="sport" value={form.sport} onChange={handleChange} placeholder="cricket, football, running..." />

        <label>Brand</label>
        <input name="brand" value={form.brand} onChange={handleChange} required />

        <label>How does it fit?</label>
        <select name="fitTendency" value={form.fitTendency} onChange={handleChange}>
          <option value={-1}>Runs small</option>
          <option value={0}>True to size</option>
          <option value={1}>Runs large</option>
        </select>

        <label>Base price (₹)</label>
        <input name="basePrice" type="number" min="1" value={form.basePrice} onChange={handleChange} required />
        {isEdit && (
          <p className="muted">Changing the base price resets the current, minimum and maximum price.</p>
        )}

        <label>Image link (optional)</label>
        <input name="image" value={form.image} onChange={handleChange} placeholder="https://..." />

        <label>
          <input type="checkbox" name="isSpecial" checked={form.isSpecial} onChange={handleChange} />{" "}
          Show in the Special Collection
        </label>

        <h3>Sizes and stock</h3>
        {form.sizes.map((s, index) => (
          <div key={index} style={{ display: "flex", gap: "0.5rem", alignItems: "center" }}>
            <input placeholder="Size" value={s.label} onChange={(e) => updateSize(index, "label", e.target.value)} style={{ width: 110 }} />
            <input type="number" min="0" value={s.stock} onChange={(e) => updateSize(index, "stock", e.target.value)} style={{ width: 90 }} />
            <button type="button" onClick={() => removeSize(index)}>Remove</button>
          </div>
        ))}
        <button type="button" onClick={addSize}>Add size</button>

        <div style={{ marginTop: "1rem" }}>
          <button type="submit" disabled={saving}>{saving ? "Saving..." : "Save product"}</button>{" "}
          <Link to="/admin/products">Cancel</Link>
        </div>
      </form>
    </div>
  );
}