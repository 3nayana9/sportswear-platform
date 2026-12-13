import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { fetchProducts, deleteProduct } from "../../api/productApi";
import { formatPrice } from "../../utils/formatPrice";
import Pagination from "../../components/common/Pagination";
import AdminNav from "../../components/admin/AdminNav";

export default function AdminProducts() {
  const [data, setData] = useState({ products: [], page: 1, pages: 1, total: 0 });
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const load = useCallback(async (p) => {
    setLoading(true);
    try {
      setData(await fetchProducts({ page: p, limit: 10 }));
      setError("");
    } catch {
      setError("Could not load products");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(page); }, [page, load]);

  const handleDelete = async (product) => {
    if (!window.confirm(`Delete "${product.name}"? This cannot be undone.`)) return;
    setError("");
    setMessage("");
    try {
      await deleteProduct(product._id);
      setMessage(`Deleted ${product.name}`);
      // If that was the last item on the page, go back one page
      if (data.products.length === 1 && page > 1) setPage(page - 1);
      else load(page);
    } catch (err) {
      setError(err.response?.data?.message || "Could not delete the product");
    }
  };

  return (
    <div>
      <AdminNav />
      <h1>Products</h1>
      {message && <p className="success">{message}</p>}
      {error && <p className="error">{error}</p>}

      <Link to="/admin/products/new"><button>Add product</button></Link>
      <span className="muted"> {data.total} products</span>

      {loading ? (
        <p>Loading...</p>
      ) : (
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr><th>Name</th><th>Category</th><th>Brand</th><th>Price</th><th>Stock</th><th></th></tr>
            </thead>
            <tbody>
              {data.products.map((p) => (
                <tr key={p._id}>
                  <td>{p.name}{p.isSpecial && <span className="badge" style={{ marginLeft: "0.5rem" }}>special</span>}</td>
                  <td>{p.category}</td>
                  <td>{p.brand}</td>
                  <td>{formatPrice(p.currentPrice)}</td>
                  <td className={p.totalStock === 0 ? "error" : ""}>{p.totalStock}</td>
                  <td>
                    <Link to={`/admin/products/${p._id}/edit`}><button>Edit</button></Link>{" "}
                    <button onClick={() => handleDelete(p)}>Delete</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Pagination page={data.page} pages={data.pages} onChange={setPage} />
    </div>
  );
}