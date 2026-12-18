import PostCard from "@/components/PostCard";
import PostPagination from "@/components/PostPagination";
import RetryPosts from "@/components/RetryPosts";
import type { loadPostPage } from "@/utils/postPagination";

export type PostPage = Promise<Awaited<ReturnType<typeof loadPostPage>> | null>;

export function PostsLoading() {
  return (
    <div role="status" className="grid gap-6">
      <span className="sr-only">正在加载文章</span>
      {[0, 1].map((id) => (
        <div key={id} className="h-60 rounded-2xl bg-zinc-100 motion-safe:animate-pulse dark:bg-zinc-900" />
      ))}
    </div>
  );
}

export default async function PostList({ articles, path }: { articles: PostPage; path: string }) {
  const data = await articles;
  if (!data) return <RetryPosts />;
  const { page, result } = data;
  if (!result.records.length) {
    return <p className="py-16 text-center text-zinc-500 dark:text-zinc-400">暂无文章</p>;
  }

  return (
    <div>
      <div className="grid gap-6">
        {result.records.map((post, index) => (
          <PostCard key={post.slug} post={post} index={index} />
        ))}
      </div>
      <PostPagination
        page={page}
        pages={result.pages}
        hrefForPage={(next) => `${path}?page=${next}#posts`}
      />
    </div>
  );
}
