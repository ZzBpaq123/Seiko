import Link from "next/link";
import Image from "next/image";
import { Calendar, Flame, Bookmark } from "lucide-react";
import type { PostVO } from "@/api/types";

interface PostCardProps {
  post: PostVO;
  index?: number;
}

export default function PostCard({ post, index = 0 }: PostCardProps) {
  const isImageLeft = index % 2 === 0;
  const tags = post.tags.join(" · ");

  return (
    <article className="group relative min-w-0 overflow-hidden rounded-2xl bg-linear-to-br from-slate-700 to-zinc-950 shadow-lg transition-shadow hover:shadow-2xl motion-safe:duration-300 motion-safe:hover:-translate-y-1">
      {post.cover && (
        <>
          <Image
            src={post.cover}
            alt=""
            fill
            className="object-cover sm:scale-125 sm:blur-2xl sm:brightness-[0.28] sm:saturate-150"
          />
          <div className="absolute inset-0 bg-linear-to-t from-black/90 via-black/65 to-black/45 sm:hidden" />
          <div
            className={`absolute inset-y-0 hidden w-1/2 sm:block ${isImageLeft ? "left-0" : "right-0"}`}
            style={{
              clipPath: isImageLeft
                ? "polygon(0 0, 100% 0, 88% 100%, 0 100%)"
                : "polygon(12% 0, 100% 0, 100% 100%, 0 100%)",
            }}
          >
            <Image src={post.cover} alt="" fill className="object-cover" />
          </div>
        </>
      )}

      <div
        className={`relative flex min-h-60 flex-col gap-3 p-5 sm:p-6 ${post.cover
          ? isImageLeft ? "sm:ml-[50%] sm:pr-8" : "sm:mr-[50%] sm:pl-8"
          : "sm:px-8"
        }`}
      >
        <h2 className="text-xl leading-snug font-bold text-white transition-colors group-hover:text-blue-200">
          <Link
            href={`/blog/${post.slug}`}
            className="after:absolute after:inset-0 focus-visible:outline-none focus-visible:after:-outline-offset-4 focus-visible:after:outline-2 focus-visible:after:outline-white"
          >
            <span className="line-clamp-2 wrap-anywhere">{post.title}</span>
          </Link>
        </h2>
        <div className="flex flex-1 items-center">
          <p className="line-clamp-3 text-sm leading-relaxed wrap-anywhere text-zinc-100/90">
            {post.excerpt}
          </p>
        </div>
        <div className="flex items-center gap-3 text-[13px] tabular-nums xl:gap-5">
          <span className="flex shrink-0 items-center gap-1 text-sky-300">
            <Calendar aria-hidden="true" className="size-4" />
            <time dateTime={post.date}>{post.date}</time>
          </span>
          <span className="flex shrink-0 items-center gap-1 text-rose-300">
            <Flame aria-hidden="true" className="size-4 fill-current" />
            <span className="sr-only">阅读量</span>
            {post.readNum}
          </span>
          {tags && (
            <span className="flex min-w-0 items-center gap-1 text-amber-300" title={tags}>
              <Bookmark aria-hidden="true" className="size-4 shrink-0" />
              <span className="truncate">{tags}</span>
            </span>
          )}
        </div>
      </div>
    </article>
  );
}
