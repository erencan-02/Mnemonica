import {useEffect, useState} from 'react';

/** The current time (ms), refreshed every `interval` ms while `running`. */
export function useNow(running: boolean, interval = 100) {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    if (!running) return undefined;
    setNow(Date.now());
    const tick = setInterval(() => setNow(Date.now()), interval);
    return () => clearInterval(tick);
  }, [running, interval]);
  return now;
}
