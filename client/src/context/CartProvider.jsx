import { useEffect, useState } from "react";
import { CartContext } from "./cartContext";

const STORAGE_KEY = "cart";
const MAX_QTY = 10;

// Read the saved cart safely (bad data in storage must never crash the app)
function loadCart() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    return Array.isArray(saved) ? saved : [];
  } catch {
    return [];
  }
}

export function CartProvider({ children }) {
  const [items, setItems] = useState(loadCart); // [{ productId, size, quantity }]

  // Save to the browser every time the cart changes
  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  }, [items]);

  const addItem = (productId, size, quantity = 1) => {
    setItems((prev) => {
      const existing = prev.find((i) => i.productId === productId && i.size === size);
      if (existing) {
        return prev.map((i) =>
          i === existing ? { ...i, quantity: Math.min(i.quantity + quantity, MAX_QTY) } : i
        );
      }
      return [...prev, { productId, size, quantity: Math.min(quantity, MAX_QTY) }];
    });
  };

  const updateQuantity = (productId, size, quantity) => {
    const q = Math.min(Math.max(Number(quantity) || 1, 1), MAX_QTY);
    setItems((prev) =>
      prev.map((i) => (i.productId === productId && i.size === size ? { ...i, quantity: q } : i))
    );
  };

  const removeItem = (productId, size) =>
    setItems((prev) => prev.filter((i) => !(i.productId === productId && i.size === size)));

  const clearCart = () => setItems([]);

  const count = items.reduce((sum, i) => sum + i.quantity, 0);

  return (
    <CartContext.Provider value={{ items, count, addItem, updateQuantity, removeItem, clearCart }}>
      {children}
    </CartContext.Provider>
  );
}