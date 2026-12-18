import { Suspense } from "react";
import BannerWaves from "@/components/BannerWaves";
import PostList, { PostsLoading, type PostPage } from "@/components/PostList";
import { loadPostPage, parsePostPage } from "@/utils/postPagination";
import TagCloud from "@/components/TagCloud";
import { getPostList, getPostsByTag, getTagCounts } from "@/api/post";

const PAGE_SIZE = 8;

export default function BlogListing({ page, tag }: { page?: string | string[]; tag?: string }) {
  const articles = loadPostPage(
    parsePostPage(page),
    PAGE_SIZE,
    tag ? (params) => getPostsByTag(tag, params) : getPostList,
  ).catch(() => null);
  const listingPath = tag ? "/tag/" + encodeURIComponent(tag) : "/blog";

  return (
    <div className="-mt-14 min-h-screen">
      {/* Hero Section */}
      <section
        className="relative flex h-[80vh] flex-col bg-cover bg-center bg-no-repeat"
        style={{ backgroundImage: 'url("/article_bg.jpg")' }}
      >
        {/* Overlay */}
        <div className="absolute inset-0 bg-black/30" />
        {/* Content */}
        <div className="relative z-10 flex flex-1 items-center justify-center px-4">
          <div className="min-w-0 text-center [overflow-wrap:anywhere]">
            <h1 className="text-4xl font-bold text-white drop-shadow-lg sm:text-5xl">
              {tag ? "标签 · " + tag : "文章列表"}
            </h1>
            <p className="mt-3 text-lg text-white/80 drop-shadow">
              <Suspense fallback="正在加载…">
                <PostCount articles={articles} />
              </Suspense>
            </p>
          </div>
        </div>
        <BannerWaves className="h-15" />
      </section>

      <section id="posts" className="mx-auto grid max-w-[74rem] gap-8 px-4 py-10 lg:grid-cols-[minmax(0,1fr)_280px]">
        <div className="min-w-0">
          <Suspense fallback={<PostsLoading />}>
            <PostList articles={articles} path={listingPath} />
          </Suspense>
        </div>
        <aside>
          <Suspense fallback={null}>
            <Tags activeTag={tag} />
          </Suspense>
        </aside>
      </section>
    </div>
  );
}

async function PostCount({ articles }: { articles: PostPage }) {
  const data = await articles;
  return data ? `共 ${data.result.total} 篇文章` : "暂时无法获取文章数量";
}

async function Tags({ activeTag }: { activeTag?: string }) {
  const tagCounts = await getTagCounts().catch(() => []);
  return <TagCloud tagCounts={tagCounts} activeTag={activeTag} />;
}
