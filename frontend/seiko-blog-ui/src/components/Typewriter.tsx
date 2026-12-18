"use client";

import { useEffect, useState } from "react";
import { useAnimationVisibility } from "@/hooks/useAnimationVisibility";

interface TypewriterProps {
  text: string;
  typingSpeed?: number;
  deletingSpeed?: number;
  pauseDuration?: number;
}

export default function Typewriter({
  text,
  typingSpeed = 150,
  deletingSpeed = 80,
  pauseDuration = 1500,
}: TypewriterProps) {
  const { ref, playing } = useAnimationVisibility<HTMLSpanElement>();
  const [step, setStep] = useState(0);
  const length = text.length;
  const count = step <= length ? step : length * 2 - step;

  useEffect(() => {
    if (!playing || !length) return;
    const delay = step === length ? pauseDuration : step < length ? typingSpeed : deletingSpeed;
    const timer = setTimeout(() => setStep((step + 1) % (length * 2)), delay);
    return () => clearTimeout(timer);
  }, [playing, length, step, typingSpeed, deletingSpeed, pauseDuration]);

  return (
    <span ref={ref} className="inline-flex min-h-[1.2em] items-center">
      <span className="motion-safe:sr-only">{text}</span>
      <span aria-hidden="true" className="whitespace-nowrap motion-reduce:hidden">
        {text.slice(0, count)}
        <span className="animate-cursor-blink ml-1 inline-block h-[1em] w-[3px] bg-current align-middle" />
      </span>
    </span>
  );
}
