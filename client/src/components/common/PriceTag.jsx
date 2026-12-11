import { formatPrice } from "../../utils/formatPrice";

// Shows the current price. If it is below the base price, shows the base price crossed out.
export default function PriceTag({ product }) {
  const { currentPrice, basePrice } = product;
  return (
    <span className="price">
      <strong>{formatPrice(currentPrice)}</strong>
      {currentPrice < basePrice && <s className="muted">{formatPrice(basePrice)}</s>}
    </span>
  );
}