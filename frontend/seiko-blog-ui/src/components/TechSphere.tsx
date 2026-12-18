"use client";

import { TECHS } from "@/data/techs";
import { useAnimationVisibility } from "@/hooks/useAnimationVisibility";

// 黄金角均匀布点，位置只计算一次。球体与图标按相反方向旋转，保持图标朝向读者。
const positions = TECHS.map((_, index) => {
  const y = 1 - (index / (TECHS.length - 1)) * 2;
  const radius = 96 * Math.sqrt(1 - y * y);
  const angle = Math.PI * (3 - Math.sqrt(5)) * index;
  return `${Math.cos(angle) * radius}px ${y * 96}px ${Math.sin(angle) * radius}px`;
});

export default function TechSphere() {
  const { ref, playing } = useAnimationVisibility<HTMLDivElement>();

  return (
    <div ref={ref} className="mx-auto size-[220px] [perspective:300px]">
      <div className="tech-sphere" data-playing={playing}>
        {TECHS.map((tech, index) => (
          <a
            key={tech.name}
            href={tech.url}
            target="_blank"
            rel="noopener noreferrer"
            title={tech.name}
            aria-label={tech.name}
            style={{ background: tech.bg, translate: positions[index] }}
            className="absolute top-[calc(50%-14px)] left-[calc(50%-14px)] flex size-7 items-center justify-center rounded-md shadow-md"
          >
            <svg aria-hidden="true" viewBox="0 0 24 24" width="16" height="16" fill="#fff">
              <path d={tech.icon.path} />
            </svg>
          </a>
        ))}
      </div>
    </div>
  );
}
