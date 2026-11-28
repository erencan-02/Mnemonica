import {useEffect, useState} from 'react';
import {canListen} from '@site/src/lib/voice';

/**
 * Whether voice answers are possible in this browser. False during server rendering and the first
 * render, so the page hydrates identically, then the real answer.
 */
export function useCanListen() {
  const [supported, setSupported] = useState(false);
  useEffect(() => setSupported(canListen()), []);
  return supported;
}
