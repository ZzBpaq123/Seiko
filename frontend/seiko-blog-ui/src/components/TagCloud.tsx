import Link from "next/link";
import { getTagColor } from "@/styles/colors";

interface TagCount {
  tag: string;
  count: number;
  total?: number;
}

export default function TagCloud({ tagCounts: items, activeTag }: { tagCounts: TagCount[]; activeTag?: string }) {
  if (items.length === 0) return null;

  const maxCount = Math.max(...items.map(({ count }) => count), 1);

  return (
    <div className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
      <h2 className="mb-5 text-center text-xl font-semibold text-zinc-700 dark:text-zinc-300">
        标签云
      </h2>
      <div className="space-y-4">
        {items.map(({ tag, count, total }, index) => {
          const percentage = Math.min(100, (count / (total || maxCount)) * 100);
          const color = getTagColor(index);
          return (
            <Link
              key={tag}
              href={`/tag/${encodeURIComponent(tag)}`}
              aria-current={tag === activeTag ? "page" : undefined}
              className="group block"
              style={
                {
                  "--tag-color-main": color.main,
                  "--tag-color-hover": color.hover,
                } as React.CSSProperties
              }
            >
              <div className="mb-1 flex items-center justify-between text-sm">
                <span className="truncate font-medium text-zinc-700 transition-colors group-aria-[current=page]:font-bold group-aria-[current=page]:text-[var(--tag-color-hover)] group-hover:text-[var(--tag-color-hover)] dark:text-zinc-300">
                  {tag}
                </span>
                <span className="ml-2 shrink-0 text-zinc-500 dark:text-zinc-400">{count} 篇</span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-zinc-100 dark:bg-zinc-800">
                <div
                  className="tag-progress h-full rounded-full bg-[var(--tag-color-main)] transition-colors group-hover:bg-[var(--tag-color-hover)]"
                  style={{
                    width: `${percentage}%`,
                    animationDelay: `${index * 60}ms`,
                  }}
                />
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
