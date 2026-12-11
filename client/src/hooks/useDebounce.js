import { useEffect, useState } from "react";

// Waits until the user stops typing for a moment before using the value,
// so we don't call the server on every single keystroke.
export function useDebounce(value, delay = 400) {
  const [debounced, setDebounced] = useState(value);

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(timer); // cancel if the value changes again
  }, [value, delay]);

  return debounced;
}