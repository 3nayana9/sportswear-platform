import { useEffect, useState } from "react";
import { fetchProduct } from "../api/productApi";

// Turns the saved cart ([{productId, size, quantity}]) into full lines with
// the CURRENT name, price and stock fetched from the server.
export function useCartLines(items) {
  const [products, setProducts] = useState({}); // productId -> product, or null if gone
  const [loading, setLoading] = useState(true);

  const idsKey = [...new Set(items.map((i) => i.productId))].sort().join(",");

  useEffect(() => {
    let ignore = false;
    const ids = idsKey ? idsKey.split(",") : [];
    if (ids.length === 0) {
      setProducts({});
      setLoading(false);
      return;
    }
    setLoading(true);
    Promise.all(ids.map((id) => fetchProduct(id).catch(() => null))).then((results) => {
      if (ignore) return;
      const map = {};
      ids.forEach((id, index) => { map[id] = results[index]; });
      setProducts(map);
      setLoading(false);
    });
    return () => { ignore = true; };
  }, [idsKey]);

  const lines = items.map((item) => {
    const product = products[item.productId];
    const sizeInfo = product?.sizes.find((s) => s.label === item.size);
    const stock = sizeInfo ? sizeInfo.stock : 0;
    return {
      ...item,
      product,
      stock,
      available: Boolean(product && sizeInfo && stock >= item.quantity),
      lineTotal: product ? product.currentPrice * item.quantity : 0,
    };
  });

  const total = lines.reduce((sum, l) => sum + (l.available ? l.lineTotal : 0), 0);
  const hasProblem = lines.some((l) => !l.available);

  return { lines, total, hasProblem, loading };
}