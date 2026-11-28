import {useEffect, useRef, useState} from 'react';

/**
 * Counts down `seconds` while `running`, restarting whenever `restartKey` changes, and calls
 * `onExpire` once when it reaches zero. Returns the whole seconds left (frozen when stopped),
 * or null when `seconds` is null (no timer).
 */
export function useCountdown(seconds: number | null, running: boolean, restartKey: unknown, onExpire: () => void) {
  const [left, setLeft] = useState(seconds);
  const expire = useRef(onExpire);
  useEffect(() => {
    expire.current = onExpire;
  });

  useEffect(() => {
    if (seconds === null || !running) return undefined;
    const deadline = Date.now() + seconds * 1000;
    setLeft(seconds);
    const tick = setInterval(() => {
      const remaining = Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
      setLeft(remaining);
      if (remaining === 0) {
        clearInterval(tick);
        expire.current();
      }
    }, 200);
    return () => clearInterval(tick);
  }, [seconds, running, restartKey]);

  return seconds === null ? null : left;
}
