import { useEffect, useRef, useState } from 'react';

/** Ikuti baris di tengah layar hanya selama rangkaian terlihat. */
export function useReadingPosition<T extends HTMLElement>() {
  const [active, setActive] = useState(0);
  const items = useRef<(T | null)[]>([]);

  useEffect(() => {
    const update = () => {
      const index = items.current.findIndex(item => item && item.getBoundingClientRect().bottom > innerHeight / 2);
      setActive(index < 0 ? items.current.length - 1 : index);
    };
    const observer = new IntersectionObserver(([entry]) => {
      if (entry?.isIntersecting) {
        update();
        window.addEventListener('scroll', update, { passive: true });
      } else window.removeEventListener('scroll', update);
    });
    observer.observe(items.current[0]!.parentElement!);
    return () => {
      observer.disconnect();
      window.removeEventListener('scroll', update);
    };
  }, []);

  return { active, setActive, items };
}
