import { useEffect, useRef, useState } from "react";

/**
 * Calm reveal-on-scroll hook. Adds an `is-in` class once the element first
 * intersects the viewport. Honors `prefers-reduced-motion` via CSS.
 */
export function useReveal<T extends HTMLElement = HTMLDivElement>(
  options: IntersectionObserverInit = { threshold: 0.15 },
) {
  const ref = useRef<T | null>(null);
  const [seen, setSeen] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el || seen) return;
    if (typeof IntersectionObserver === "undefined") {
      setSeen(true);
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setSeen(true);
            io.disconnect();
            break;
          }
        }
      },
      options,
    );
    io.observe(el);
    return () => io.disconnect();
  }, [seen, options]);

  return { ref, seen };
}