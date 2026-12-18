"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import type { NoticeVO } from "@/api/types";
import { useAnimationVisibility } from "@/hooks/useAnimationVisibility";

interface NoticeCarouselProps {
  notices: NoticeVO[];
  interval?: number;
}

export default function NoticeCarousel({ notices, interval = 5000 }: NoticeCarouselProps) {
  const { ref, playing } = useAnimationVisibility<HTMLDivElement>();
  const [index, setIndex] = useState(0);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const current = index % notices.length;

  useEffect(() => {
    if (!playing || hovered || focused || notices.length <= 1) return;
    const timer = setInterval(() => setIndex((prev) => (prev + 1) % notices.length), interval);
    return () => clearInterval(timer);
  }, [playing, hovered, focused, interval, notices.length]);

  return (
    <div
      ref={ref}
      role="region"
      aria-label="公告"
      className="relative overflow-hidden rounded-2xl border border-zinc-200/50 bg-white/80 shadow-lg dark:border-zinc-800/50 dark:bg-zinc-900/80"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onFocus={() => setFocused(true)}
      onBlur={() => setFocused(false)}
    >
      <div
        className="flex motion-safe:transition-transform motion-safe:duration-500"
        style={{ transform: `translateX(-${current * 100}%)` }}
      >
        {notices.map(({ id, noticeTitle, noticeContent, noticeImage, noticeLink }, i) => (
          <div
            key={id}
            inert={i !== current}
            className={`relative w-full shrink-0 bg-linear-to-r from-blue-500/10 to-purple-500/10 ${noticeImage ? "aspect-3/1 min-h-32" : ""}`}
          >
            {noticeImage && (
              <>
                <Image src={noticeImage} alt="" fill className="object-cover" />
                <div className="absolute inset-0 bg-linear-to-r from-black/75 to-black/30" />
              </>
            )}
            <div className="relative flex h-full flex-col justify-center px-5 pt-5 pb-9 wrap-anywhere sm:px-8">
              <h2 className={`text-lg font-bold ${noticeImage ? "text-white drop-shadow" : "text-zinc-900 dark:text-zinc-100"}`}>
                {noticeLink ? (
                  <a href={noticeLink} className="after:absolute after:inset-0 hover:underline">{noticeTitle}</a>
                ) : noticeTitle}
              </h2>
              {noticeContent && (
                <p className={`mt-1 text-sm ${noticeImage ? "text-white/90 drop-shadow" : "text-zinc-600 dark:text-zinc-400"}`}>
                  {noticeContent}
                </p>
              )}
            </div>
          </div>
        ))}
      </div>

      {notices.length > 1 && (
        <div className="absolute bottom-0 left-1/2 flex -translate-x-1/2">
          {notices.map(({ id }, i) => (
            <button
              key={id}
              type="button"
              onClick={() => setIndex(i)}
              aria-label={`切换到第 ${i + 1} 条公告`}
              aria-pressed={i === current}
              className="flex h-8 min-w-6 cursor-pointer items-center justify-center"
            >
              <span className={`h-2 rounded-full motion-safe:transition-all ${i === current ? "w-6 bg-blue-500" : "w-2 bg-zinc-400"}`} />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
