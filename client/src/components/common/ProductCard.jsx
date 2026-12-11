import { Link } from "react-router-dom";
import PriceTag from "./PriceTag";

export default function ProductCard({ product }) {
  const outOfStock = product.totalStock === 0;

  return (
    <Link to={`/products/${product._id}`} className="card">
      <img src={product.images?.[0]} alt={product.name} loading="lazy" />
      <div className="card-body">
        <small className="muted">{product.brand}</small>
        <h3>{product.name}</h3>
        <PriceTag product={product} />
        {outOfStock && <span className="badge">Out of stock</span>}
      </div>
    </Link>
  );
}