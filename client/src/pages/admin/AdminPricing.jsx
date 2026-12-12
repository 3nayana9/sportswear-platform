import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  fetchPricedProducts, fetchPricingLogs, runPricingNow, updateProductPricing,
  fetchSeasonRules, createSeasonRule, updateSeasonRule, deleteSeasonRule,
} from "../../api/pricingApi";
import { formatPrice } from "../../utils/formatPrice";

const EMPTY_RULE = { name: "", category: "", sport: "", boostPercent: "", startDate: "", endDate: "" };

export default function AdminPricing() {
  const [products, setProducts] = useState([]);
  const [logs, setLogs] = useState([]);
  const [rules, setRules] = useState([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [running, setRunning] = useState(false);

  const [editingId, setEditingId] = useState(null);
  const [draft, setDraft] = useState({});
  const [ruleForm, setRuleForm] = useState(EMPTY_RULE);

  const loadAll = useCallback(async () => {
    try {
      const [p, l, r] = await Promise.all([
        fetchPricedProducts(), fetchPricingLogs({ limit: 20 }), fetchSeasonRules(),
      ]);
      setProducts(p);
      setLogs(l);
      setRules(r);
    } catch {
      setError("Could not load pricing data");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadAll(); }, [loadAll]);

  // Runs an action, shows a message, reloads the data. Returns true if it worked.
  const act = async (action, okMessage) => {
    setError("");
    setMessage("");
    try {
      await action();
      setMessage(okMessage);
      await loadAll();
      return true;
    } catch (err) {
      setError(err.response?.data?.message || "Something went wrong");
      return false;
    }
  };

  const handleRun = async () => {
    setError("");
    setMessage("");
    setRunning(true);
    try {
      const result = await runPricingNow();
      setMessage(`Checked ${result.count} products, ${result.changed} prices changed`);
      await loadAll();
    } catch (err) {
      setError(err.response?.data?.message || "Could not run pricing");
    } finally {
      setRunning(false);
    }
  };

  const startEdit = (p) => {
    setEditingId(p._id);
    setDraft({ minPrice: p.minPrice, maxPrice: p.maxPrice, currentPrice: p.currentPrice });
  };

  const saveEdit = async (id) => {
    const ok = await act(
      () => updateProductPricing(id, {
        minPrice: Number(draft.minPrice),
        maxPrice: Number(draft.maxPrice),
        currentPrice: Number(draft.currentPrice),
      }),
      "Product pricing saved"
    );
    if (ok) setEditingId(null);
  };

  const handleRuleChange = (e) => setRuleForm({ ...ruleForm, [e.target.name]: e.target.value });

  const addRule = async (e) => {
    e.preventDefault();
    const ok = await act(
      () => createSeasonRule({ ...ruleForm, boostPercent: Number(ruleForm.boostPercent) }),
      "Season rule added"
    );
    if (ok) setRuleForm(EMPTY_RULE);
  };

  const removeRule = (id) => {
    if (window.confirm("Delete this season rule?")) act(() => deleteSeasonRule(id), "Season rule deleted");
  };

  if (loading) return <p>Loading...</p>;

  return (
    <div>
      <p><Link to="/admin">← Admin</Link></p>
      <h1>Dynamic pricing</h1>
      {message && <p className="success">{message}</p>}
      {error && <p className="error">{error}</p>}

      <button onClick={handleRun} disabled={running}>
        {running ? "Running..." : "Run pricing now"}
      </button>
      <span className="muted"> The engine also runs automatically on a schedule.</span>

      <h2>Products</h2>
      <div className="table-wrap">
        <table className="table">
          <thead>
            <tr>
              <th>Product</th><th>Base</th><th>Min</th><th>Max</th><th>Current</th>
              <th>Auto pricing</th><th></th>
            </tr>
          </thead>
          <tbody>
            {products.map((p) => (
              <tr key={p._id}>
                <td>{p.name}</td>
                <td>{formatPrice(p.basePrice)}</td>
                {editingId === p._id ? (
                  <>
                    <td><input type="number" value={draft.minPrice} onChange={(e) => setDraft({ ...draft, minPrice: e.target.value })} /></td>
                    <td><input type="number" value={draft.maxPrice} onChange={(e) => setDraft({ ...draft, maxPrice: e.target.value })} /></td>
                    <td><input type="number" value={draft.currentPrice} onChange={(e) => setDraft({ ...draft, currentPrice: e.target.value })} /></td>
                  </>
                ) : (
                  <>
                    <td>{formatPrice(p.minPrice)}</td>
                    <td>{formatPrice(p.maxPrice)}</td>
                    <td><strong>{formatPrice(p.currentPrice)}</strong></td>
                  </>
                )}
                <td>
                  <input
                    type="checkbox"
                    checked={p.pricingEnabled}
                    onChange={() => act(
                      () => updateProductPricing(p._id, { pricingEnabled: !p.pricingEnabled }),
                      p.pricingEnabled ? "Auto pricing paused" : "Auto pricing on"
                    )}
                  />
                </td>
                <td>
                  {editingId === p._id ? (
                    <>
                      <button onClick={() => saveEdit(p._id)}>Save</button>{" "}
                      <button onClick={() => setEditingId(null)}>Cancel</button>
                    </>
                  ) : (
                    <button onClick={() => startEdit(p)}>Edit</button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <h2>Season rules</h2>
      <div className="table-wrap">
        <table className="table">
          <thead>
            <tr><th>Name</th><th>Applies to</th><th>Boost</th><th>From</th><th>To</th><th>Active</th><th></th></tr>
          </thead>
          <tbody>
            {rules.length === 0 && <tr><td colSpan={7}>No season rules yet.</td></tr>}
            {rules.map((r) => (
              <tr key={r._id}>
                <td>{r.name}</td>
                <td>{[r.category, r.sport].filter(Boolean).join(" / ") || "everything"}</td>
                <td>{r.boostPercent > 0 ? "+" : ""}{r.boostPercent}%</td>
                <td>{new Date(r.startDate).toLocaleDateString()}</td>
                <td>{new Date(r.endDate).toLocaleDateString()}</td>
                <td>
                  <input
                    type="checkbox"
                    checked={r.active}
                    onChange={() => act(() => updateSeasonRule(r._id, { active: !r.active }), "Season rule updated")}
                  />
                </td>
                <td><button onClick={() => removeRule(r._id)}>Delete</button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <form onSubmit={addRule} className="filters" style={{ marginTop: "1rem" }}>
        <input name="name" placeholder="Rule name" value={ruleForm.name} onChange={handleRuleChange} required />
        <select name="category" value={ruleForm.category} onChange={handleRuleChange}>
          <option value="">Any category</option>
          <option value="jersey">jersey</option>
          <option value="footwear">footwear</option>
          <option value="equipment">equipment</option>
          <option value="accessories">accessories</option>
        </select>
        <input name="sport" placeholder="Sport (optional)" value={ruleForm.sport} onChange={handleRuleChange} />
        <input name="boostPercent" type="number" step="0.5" min="-30" max="30" placeholder="Boost %" value={ruleForm.boostPercent} onChange={handleRuleChange} required />
        <input name="startDate" type="date" value={ruleForm.startDate} onChange={handleRuleChange} required />
        <input name="endDate" type="date" value={ruleForm.endDate} onChange={handleRuleChange} required />
        <button type="submit">Add rule</button>
      </form>

      <h2>Recent price changes</h2>
      <div className="table-wrap">
        <table className="table">
          <thead>
            <tr><th>When</th><th>Product</th><th>Change</th><th>By</th><th>Reason</th></tr>
          </thead>
          <tbody>
            {logs.length === 0 && <tr><td colSpan={5}>No price changes yet.</td></tr>}
            {logs.map((l) => (
              <tr key={l._id}>
                <td>{new Date(l.createdAt).toLocaleString()}</td>
                <td>{l.productName}</td>
                <td>{formatPrice(l.oldPrice)} → <strong>{formatPrice(l.newPrice)}</strong></td>
                <td>{l.source}</td>
                <td className="muted">{l.reason}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}