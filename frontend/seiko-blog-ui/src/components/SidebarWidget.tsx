"use client";

import { lazy, Suspense, useEffect, useRef, useState } from "react";

const widgets = {
  comments: lazy(() => import("./LatestComments")),
  techs: lazy(() => import("./TechSphere")),
};

export default function SidebarWidget({ name }: { name: keyof typeof widgets }) {
  const ref = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);
  const Widget = widgets[name];

  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    // 接近侧栏时再下载图标和评论模块，离开后保留已加载的内容。
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        setReady(true);
        observer.disconnect();
      }
    }, { rootMargin: "250px 0px" });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={ref} className="h-[220px]">
      {ready && <Suspense fallback={null}><Widget /></Suspense>}
    </div>
  );
}
