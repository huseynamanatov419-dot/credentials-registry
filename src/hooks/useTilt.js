import { useCallback, useRef } from "react";

/* A sheet that turns toward the pointer: up to `max` degrees, with a light glare that follows it.
   Off for touch screens and under reduced motion. Returns props to spread on the element. */
export function useTilt(max = 8) {
  const ref = useRef(null);
  const frame = useRef(0);
  const ok = () => typeof matchMedia !== "undefined" && matchMedia("(hover: hover) and (pointer: fine)").matches && !matchMedia("(prefers-reduced-motion: reduce)").matches;
  const onPointerMove = useCallback((e) => {
    const el = ref.current; if (!el || !ok()) return;
    const r = el.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
    cancelAnimationFrame(frame.current);
    frame.current = requestAnimationFrame(() => {
      el.style.setProperty("--rx", `${(0.5 - y) * max}deg`);
      el.style.setProperty("--ry", `${(x - 0.5) * max}deg`);
      el.style.setProperty("--gx", `${x * 100}%`);
      el.style.setProperty("--gy", `${y * 100}%`);
      el.dataset.tilt = "on";
    });
  }, [max]);
  const onPointerLeave = useCallback(() => {
    const el = ref.current; if (!el) return;
    cancelAnimationFrame(frame.current);
    el.style.setProperty("--rx", "0deg"); el.style.setProperty("--ry", "0deg");
    el.dataset.tilt = "off";
  }, []);
  return { ref, onPointerMove, onPointerLeave };
}
