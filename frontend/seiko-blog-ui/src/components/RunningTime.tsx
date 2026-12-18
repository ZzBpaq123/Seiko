"use client";

import { useEffect, useRef, useState } from "react";
import { useAnimationVisibility } from "@/hooks/useAnimationVisibility";

interface RunningTimeProps {
  startDate: string;
}

interface TimeData {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
}

function secondsToTime(totalSeconds: number): TimeData {
  const days = Math.floor(totalSeconds / (60 * 60 * 24));
  const hours = Math.floor((totalSeconds % (60 * 60 * 24)) / (60 * 60));
  const minutes = Math.floor((totalSeconds % (60 * 60)) / 60);
  const seconds = Math.floor(totalSeconds % 60);
  return { days, hours, minutes, seconds };
}

function easeOutExpo(t: number): number {
  return t === 1 ? 1 : 1 - Math.pow(2, -10 * t);
}

const ANIM_DURATION = 5000;

export default function RunningTime({ startDate }: RunningTimeProps) {
  const [time, setTime] = useState<TimeData>({
    days: 0,
    hours: 0,
    minutes: 0,
    seconds: 0,
  });
  const { ref, visible, reducedMotion } = useAnimationVisibility<HTMLDivElement>();
  const animationStart = useRef<number | null>(null);

  useEffect(() => {
    if (!visible) return;
    const start = new Date(startDate).getTime();
    const elapsed = () => Math.max(0, Math.floor((Date.now() - start) / 1000));
    animationStart.current ??= performance.now();
    const origin = animationStart.current;
    let timer: ReturnType<typeof setTimeout>;

    function tick() {
      const progress = reducedMotion ? 1 : Math.min((performance.now() - origin) / ANIM_DURATION, 1);
      setTime(secondsToTime(Math.floor(elapsed() * easeOutExpo(progress))));
      timer = setTimeout(tick, progress < 1 ? 50 : 1000);
    }

    timer = setTimeout(tick, 0);
    return () => clearTimeout(timer);
  }, [visible, reducedMotion, startDate]);

  return (
    <div ref={ref} className="text-center tabular-nums">
      <div className="flex items-center justify-center gap-1 text-2xl font-bold text-zinc-900 dark:text-zinc-100">
        <span>{time.days}</span>
        <span className="text-sm font-normal text-zinc-500 dark:text-zinc-400">
          天
        </span>
        <span>{String(time.hours).padStart(2, "0")}</span>
        <span className="text-sm font-normal text-zinc-500 dark:text-zinc-400">
          时
        </span>
        <span>{String(time.minutes).padStart(2, "0")}</span>
        <span className="text-sm font-normal text-zinc-500 dark:text-zinc-400">
          分
        </span>
        <span>{String(time.seconds).padStart(2, "0")}</span>
        <span className="text-sm font-normal text-zinc-500 dark:text-zinc-400">
          秒
        </span>
      </div>
    </div>
  );
}
