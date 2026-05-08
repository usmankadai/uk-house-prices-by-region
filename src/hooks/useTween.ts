import { useEffect, useRef, useState } from "react";

// Cubic ease-in-out
function ease(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

// Animates from the currently-displayed value to a new target whenever it
// changes. If the target changes mid-animation, the new tween starts from
// whatever was last on screen — no jumps.
export function useTween<T>(
  target: T,
  interpolate: (from: T, to: T, t: number) => T,
  duration = 500
): T {
  const [value, setValue] = useState<T>(target);
  const liveRef = useRef<T>(target);
  const rafRef = useRef<number | null>(null);

  useEffect(() => {
    const from = liveRef.current;
    const to = target;
    const start = performance.now();

    function tick(now: number) {
      const t = Math.min(1, (now - start) / duration);
      const next = interpolate(from, to, ease(t));
      liveRef.current = next;
      setValue(next);
      if (t < 1) rafRef.current = requestAnimationFrame(tick);
    }

    rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [target]);

  return value;
}

export const lerpNumber = (from: number, to: number, t: number): number =>
  from + (to - from) * t;
