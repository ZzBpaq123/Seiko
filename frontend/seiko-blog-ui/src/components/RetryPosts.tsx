"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";

export default function RetryPosts() {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  return (
    <div className="py-10 text-center text-zinc-600 dark:text-zinc-300">
      <p role="alert">文章暂时无法加载</p>
      <button
        type="button"
        disabled={pending}
        onClick={() => startTransition(() => router.refresh())}
        className="mt-3 cursor-pointer rounded-full border border-zinc-300 px-5 py-2 text-sm hover:bg-zinc-100 disabled:cursor-wait dark:border-zinc-600 dark:hover:bg-zinc-800"
      >
        {pending ? "正在重试…" : "重新加载"}
      </button>
    </div>
  );
}
