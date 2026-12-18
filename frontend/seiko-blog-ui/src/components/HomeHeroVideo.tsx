"use client";

import { useEffect, useState } from "react";
import { useAnimationVisibility } from "@/hooks/useAnimationVisibility";

export default function HomeHeroVideo() {
  const { ref, playing } = useAnimationVisibility<HTMLVideoElement>();
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const video = ref.current;
    if (!video || !playing || failed) return;
    // 自动播放被拦截时保留封面。
    void video.play().catch(() => {});
    return () => video.pause();
  }, [ref, playing, failed]);

  if (failed) return null;

  return (
    <video
      ref={ref}
      className="pointer-events-none absolute inset-0 h-full w-full object-cover motion-reduce:hidden"
      src="/home_bg_hd.mp4"
      poster="/home_bg_hd.webp"
      preload="none"
      muted
      loop
      playsInline
      aria-hidden="true"
      onError={() => setFailed(true)}
    />
  );
}
