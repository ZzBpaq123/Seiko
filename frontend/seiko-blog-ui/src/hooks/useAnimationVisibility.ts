"use client";

import { useEffect, useRef, useState } from "react";

/** 只在组件可见、标签页处于前台时运行动画，并响应系统动态效果偏好。 */
export function useAnimationVisibility<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [visible, setVisible] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    const element = ref.current;
    if (!element) return;

    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let inView = false;
    function update() {
      setVisible(inView && !document.hidden);
      setReducedMotion(motion.matches);
    }

    const observer = new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
      update();
    });
    observer.observe(element);
    motion.addEventListener("change", update);
    document.addEventListener("visibilitychange", update);
    return () => {
      observer.disconnect();
      motion.removeEventListener("change", update);
      document.removeEventListener("visibilitychange", update);
    };
  }, []);

  return { ref, visible, reducedMotion, playing: visible && !reducedMotion };
}
