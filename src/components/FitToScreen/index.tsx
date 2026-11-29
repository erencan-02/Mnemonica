import {useLayoutEffect, useRef, useState, type ReactNode} from 'react';
import styles from './styles.module.css';

/** Space kept free below the content, in CSS pixels. */
const BOTTOM_GAP = 12;
/** Never shrink below this: past it, scrolling beats unreadable text. */
const MIN_SCALE = 0.55;
/** Where it applies: phones and tablets (touch screens, or the width where the navbar becomes a menu). */
const SMALL_SCREEN = '(pointer: coarse), (max-width: 996px)';

/**
 * On phones and tablets, fills the rest of the screen below the content above it and scales its children
 * down to fit, so the page never scrolls (like a native app screen). Content that fits keeps its size.
 */
export default function FitToScreen({children}: {children: ReactNode}) {
  const box = useRef<HTMLDivElement>(null);
  const content = useRef<HTMLDivElement>(null);
  const [fit, setFit] = useState<{height: number; scale: number} | null>(null);

  useLayoutEffect(() => {
    const measure = () => {
      if (!box.current || !content.current) return;
      if (!window.matchMedia(SMALL_SCREEN).matches) {
        setFit(null);
        return;
      }
      const top = box.current.getBoundingClientRect().top + window.scrollY;
      const height = Math.max(0, window.innerHeight - top - BOTTOM_GAP);
      // offsetHeight is the unscaled height: transforms do not change layout.
      const scale = Math.min(1, height / content.current.offsetHeight);
      setFit(scale < MIN_SCALE ? null : {height, scale});
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(content.current!);
    window.addEventListener('resize', measure);
    return () => {
      observer.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, []);

  return (
    <div ref={box} className={fit ? styles.box : undefined} style={fit ? {height: fit.height} : undefined}>
      <div ref={content} className={styles.content} style={fit && fit.scale < 1 ? {transform: `scale(${fit.scale})`} : undefined}>
        {children}
      </div>
    </div>
  );
}
