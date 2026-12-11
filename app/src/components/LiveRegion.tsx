import { useEffect, useRef, useState } from "react";

/**
 * One polite live region (ux-flows 3.3). Announces at most one message per `intervalMs` (3 s): a message that
 * arrives early is held and only the latest one is spoken when the interval is over. Never moves focus.
 */
export function LiveRegion({ message, intervalMs = 3000 }: { message: string; intervalMs?: number }) {
  const [spoken, setSpoken] = useState(message);
  const last = useRef(Date.now());
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => {
    clearTimeout(timer.current);
    const wait = last.current + intervalMs - Date.now();
    if (wait <= 0) {
      last.current = Date.now();
      setSpoken(message);
    } else {
      timer.current = setTimeout(() => {
        last.current = Date.now();
        setSpoken(message);
      }, wait);
    }
    return () => clearTimeout(timer.current);
  }, [message, intervalMs]);
  return <div role="status" aria-live="polite" className="sr-only" data-testid="live-region">{spoken}</div>;
}
