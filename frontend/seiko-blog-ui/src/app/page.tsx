import { Suspense } from "react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import {
  ChevronDown,
  User,
  Clock,
  Sparkles,
  MessageSquare,
} from "lucide-react";
import BannerWaves from "@/components/BannerWaves";
import PostList, { PostsLoading } from "@/components/PostList";
import { loadHomePosts } from "@/utils/postPagination";
import { getEnabledNoticeList } from "@/api/notice";
import { getPostList } from "@/api/post";
import type { PostVO } from "@/api/types";
import Typewriter from "@/components/Typewriter";
import HomeHeroVideo from "@/components/HomeHeroVideo";
import NoticeCarousel from "@/components/NoticeCarousel";
import RunningTime from "@/components/RunningTime";
import SidebarWidget from "@/components/SidebarWidget";

export const metadata: Metadata = {
  title: "首页 - Seiko Blog",
  description: "Seiko 的个人博客首页，分享技术、生活与思考",
};

const SITE_START_DATE = "2026-01-01";

export default async function Home({
  searchParams,
}: {
  searchParams: Promise<{ page?: string | string[] }>;
}) {
  const { page } = await searchParams;
  const { articles, recommendations } = loadHomePosts(page, getPostList);

  return (
    <div className="-mt-14 min-h-screen">
      {/* Hero Section - Full Screen Background */}
      <section
        className="relative flex h-[70vh] flex-col bg-cover bg-center bg-no-repeat"
        style={{
          backgroundImage: 'url("/home_bg_hd.webp")',
        }}
      >
        <HomeHeroVideo />
        {/* Content */}
        <div className="relative z-10 flex flex-1 items-center justify-center px-4">
          <div className="mx-auto max-w-4xl text-center">
            <h1
              className="inline-block min-h-[1.2em] text-[clamp(0.8125rem,4.2vw,2.25rem)] font-medium tracking-wide text-white drop-shadow-[0_2px_5px_rgba(27,20,67,0.65)]"
              style={{ fontFamily: "var(--font-zcool-kuaile)" }}
            >
              <Typewriter
                text="以代码为笔，以逻辑为墨，用技术丈量世界。"
                typingSpeed={120}
                deletingSpeed={100}
                pauseDuration={2500}
              />
            </h1>
          </div>
        </div>

        <BannerWaves className="h-20" />

        {/* Scroll Down Indicator */}
        <a
          href="#posts"
          className="absolute bottom-24 left-1/2 z-30 -translate-x-1/2 motion-safe:animate-bounce"
          aria-label="向下滚动"
        >
          <ChevronDown className="h-8 w-8 text-white drop-shadow-lg" />
        </a>
      </section>

      {/* Main Content - Two Column Layout */}
      <section
        id="posts"
        className="relative overflow-hidden px-4 py-10"
      >
        {/* 宽屏时挂件沿卡片两侧排列，给摆动留出空间。窄屏时使用卡片上方已有的留白。 */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 hidden h-10 grid-cols-2 lg:grid xl:h-full xl:grid-cols-[1fr_var(--container-6xl)_1fr]"
        >
          <div className="relative xl:mx-6">
            <div className="absolute left-[70%] w-px max-xl:bottom-2.5 xl:top-4 animate-swing-slow">
              <div className="h-20 w-px bg-linear-to-t from-zinc-300 to-transparent dark:from-zinc-700" />
              <div className="-ml-2 mt-0 h-4 w-4 rounded-full bg-macaron-pink shadow-lg" />
            </div>
            <div className="absolute left-[30%] w-px max-xl:bottom-1.5 xl:top-30 animate-swing-medium">
              <div className="h-28 w-px bg-linear-to-t from-zinc-300 to-transparent dark:from-zinc-700" />
              <svg
                className="-ml-3 mt-0 h-6 w-6 text-macaron-peach drop-shadow-lg"
                fill="currentColor"
                viewBox="0 0 24 24"
              >
                <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
              </svg>
            </div>
            <div className="absolute left-[10%] w-px max-xl:bottom-3 xl:top-68 animate-swing-slow">
              <div className="h-24 w-px bg-linear-to-t from-zinc-300 to-transparent dark:from-zinc-700" />
              <div className="-ml-2.5 mt-0 h-5 w-5 rounded-full bg-macaron-mint shadow-lg" />
            </div>
            <div className="absolute left-[50%] w-px max-xl:bottom-1.5 xl:top-100 animate-swing-fast">
              <div className="h-16 w-px bg-linear-to-t from-zinc-200 to-transparent dark:from-zinc-800" />
              <div className="-ml-1.5 mt-0 h-3 w-3 rounded-full bg-macaron-coral shadow-md" />
            </div>
          </div>
          <div className="relative xl:col-start-3 xl:mx-6">
            <div className="absolute right-[10%] w-px max-xl:bottom-2 xl:top-8 animate-swing-medium">
              <div className="h-24 w-px bg-gradient-to-t from-zinc-300 to-transparent dark:from-zinc-700" />
              <svg
                className="-ml-3 mt-0 h-6 w-6 text-macaron-sage drop-shadow-lg"
                fill="currentColor"
                viewBox="0 0 24 24"
              >
                <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
              </svg>
            </div>
            <div className="absolute right-[50%] w-px max-xl:bottom-3 xl:top-42 animate-swing-slow">
              <div className="h-20 w-px bg-linear-to-t from-zinc-300 to-transparent dark:from-zinc-700" />
              <div className="-ml-2 mt-0 h-4 w-4 rounded-full bg-macaron-lime shadow-lg" />
            </div>
            <div className="absolute right-[30%] w-px max-xl:bottom-1.5 xl:top-70 animate-swing-medium">
              <div className="h-28 w-px bg-linear-to-t from-zinc-300 to-transparent dark:from-zinc-700" />
              <svg
                className="-ml-2.5 mt-0 h-5 w-5 text-macaron-lavender drop-shadow-lg"
                fill="currentColor"
                viewBox="0 0 24 24"
              >
                <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
              </svg>
            </div>
            <div className="absolute right-[70%] w-px max-xl:bottom-2 xl:top-108 animate-swing-fast">
              <div className="h-18 w-px bg-linear-to-t from-zinc-200 to-transparent dark:from-zinc-800" />
              <svg
                className="-ml-2 mt-0 h-4 w-4 text-macaron-rose drop-shadow-md"
                fill="currentColor"
                viewBox="0 0 24 24"
              >
                <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
              </svg>
            </div>
          </div>
        </div>

        <div className="relative mx-auto max-w-6xl">
          <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_280px]">
            <div className="min-w-0 space-y-8">
              <Suspense fallback={<div className="h-28 rounded-2xl bg-zinc-100 dark:bg-zinc-900" />}>
                <HomeNotices />
              </Suspense>
              <Suspense fallback={<PostsLoading />}>
                <PostList articles={articles} path="/" />
              </Suspense>
            </div>

            {/* Right Column - Profile Card & Running Days */}
            <aside className="space-y-6">
              {/* Profile Card */}
              <div className="relative overflow-hidden rounded-2xl border border-zinc-200 bg-white p-8 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
                {/* Background Image - Full card with gradient fade */}
                <div
                  className="absolute inset-0 bg-cover bg-top bg-no-repeat"
                  style={{
                    backgroundImage: 'url("/info_bg.jpg")',
                  }}
                />
                {/* Gradient Overlay - Smooth fade from image to card background */}
                <div className="absolute inset-0 bg-linear-to-b from-white/10 via-white/70 to-white dark:from-zinc-900/10 dark:via-zinc-900/70 dark:to-zinc-900" />

                {/* Content */}
                <div className="relative z-10">
                  {/* Avatar & Name */}
                  <div className="flex flex-col items-center text-center">
                    <div className="mb-4 h-24 w-24 overflow-hidden rounded-full bg-zinc-100 dark:bg-zinc-800">
                      <User className="h-full w-full text-zinc-300 dark:text-zinc-600" />
                    </div>
                    <h3 className="text-xl font-bold text-zinc-900 dark:text-zinc-100">
                      Seiko
                    </h3>
                    <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
                      再渺小的星光，也有属于他的光芒!
                    </p>
                  </div>

                  {/* Social Links Divider */}
                  <div className="mt-8 flex items-center gap-3">
                    <div className="flex-1 h-px bg-zinc-200 dark:bg-zinc-800" />
                    <span className="text-xs text-zinc-400 dark:text-zinc-500">
                      社交账号
                    </span>
                    <div className="flex-1 h-px bg-zinc-200 dark:bg-zinc-800" />
                  </div>

                  {/* Social Links */}
                  <div className="mt-4 flex justify-center gap-4">
                    <a
                      href="https://github.com"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="rounded-full bg-zinc-100 p-2.5 text-zinc-600 transition-colors hover:bg-zinc-200 hover:text-zinc-900 dark:bg-zinc-800 dark:text-zinc-400 dark:hover:bg-zinc-700 dark:hover:text-zinc-100"
                      aria-label="GitHub"
                    >
                      <svg
                        className="h-5 w-5"
                        fill="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path
                          fillRule="evenodd"
                          d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.531 1.032 1.531 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0022 12.017C22 6.484 17.522 2 12 2z"
                          clipRule="evenodd"
                        />
                      </svg>
                    </a>
                    <a
                      href="https://gitee.com"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="rounded-full bg-zinc-100 p-2.5 text-zinc-600 transition-colors hover:bg-zinc-200 hover:text-zinc-900 dark:bg-zinc-800 dark:text-zinc-400 dark:hover:bg-zinc-700 dark:hover:text-zinc-100"
                      aria-label="Gitee"
                    >
                      <svg
                        className="h-5 w-5"
                        fill="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path d="M11.984 0A12.002 12.002 0 0 0 0 12a12.002 12.002 0 0 0 12 12 12.002 12.002 0 0 0 12-12A12.002 12.002 0 0 0 12 0a12.002 12.002 0 0 0-.016 0zm6.513 5.4a3.6 3.6 0 0 1 3.6 3.6 3.6 3.6 0 0 1-3.6 3.6 3.6 3.6 0 0 1-3.6-3.6 3.6 3.6 0 0 1 3.6-3.6zm-6.6 1.2a3.6 3.6 0 0 1 3.6 3.6 3.6 3.6 0 0 1-3.6 3.6 3.6 3.6 0 0 1-3.6-3.6 3.6 3.6 0 0 1 3.6-3.6z" />
                      </svg>
                    </a>
                    <a
                      href="https://wpa.qq.com/msgrd?v=3&uin=123456789&site=qq&menu=yes"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="rounded-full bg-zinc-100 p-2.5 text-zinc-600 transition-colors hover:bg-zinc-200 hover:text-zinc-900 dark:bg-zinc-800 dark:text-zinc-400 dark:hover:bg-zinc-700 dark:hover:text-zinc-100"
                      aria-label="QQ"
                    >
                      <svg
                        className="h-5 w-5"
                        fill="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path d="M12.003 2c-2.265 0-6.29 1.364-6.29 7.325v1.195S3.55 14.96 3.55 17.474c0 .665.17 1.025.281 1.025.114 0 .902-.484 1.748-2.072 0 0-.18 2.197 1.904 3.967 0 0-1.77.495-1.77 1.182 0 .686 4.078.43 6.29.43 2.21 0 6.287.257 6.287-.43 0-.687-1.768-1.182-1.768-1.182 2.085-1.77 1.905-3.967 1.905-3.967.845 1.588 1.634 2.072 1.746 2.072.111 0 .283-.36.283-1.025 0-2.514-2.166-6.954-2.166-6.954V9.325C18.29 3.364 14.268 2 12.003 2z" />
                      </svg>
                    </a>
                  </div>
                </div>
              </div>

              {/* Running Days Card */}
              <div className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
                <div className="flex items-center gap-2 mb-4">
                  <Clock className="h-4 w-4 text-rose-400" />
                  <span className="text-base text-rose-400">网站运营</span>
                </div>
                <RunningTime startDate={SITE_START_DATE} />
              </div>

              {/* Recommended Posts Card */}
              <div className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
                <div className="flex items-center gap-2 mb-4">
                  <Sparkles className="h-4 w-4 text-emerald-400" />
                  <span className="text-base text-emerald-400">推荐文章</span>
                </div>
                <Suspense fallback={null}>
                  <RecommendedPosts posts={recommendations} />
                </Suspense>
              </div>

              {/* Latest Comments Card */}
              <div className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
                <div className="flex items-center gap-2 mb-4">
                  <MessageSquare className="h-4 w-4 text-indigo-300" />
                  <span className="text-base text-indigo-300">最新评论</span>
                </div>
                <SidebarWidget name="comments" />
              </div>

              {/* Tech Sphere Card */}
              <div className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
                <SidebarWidget name="techs" />
              </div>
            </aside>
          </div>
        </div>
      </section>
    </div>
  );
}

async function HomeNotices() {
  const notices = await getEnabledNoticeList().catch(() => []);
  return notices.length > 0 ? <NoticeCarousel notices={notices} /> : null;
}

async function RecommendedPosts({ posts }: { posts: Promise<PostVO[]> }) {
  const list = await posts;
  if (!list.length) return <p className="text-sm text-zinc-500 dark:text-zinc-400">暂无推荐</p>;

  return (
    <div className="space-y-3">
      {list.map((post) => (
        <Link
          key={post.slug}
          href={`/blog/${post.slug}`}
          className="group relative block h-24 overflow-hidden rounded-xl bg-zinc-700"
        >
          {post.cover && (
            <Image
              src={post.cover}
              alt=""
              fill
              className="object-cover transition-transform duration-300 motion-safe:group-hover:scale-105"
            />
          )}
          <div className="absolute inset-0 bg-linear-to-t from-black/80 via-black/30 to-transparent" />
          <span className="absolute inset-x-3 bottom-2 line-clamp-2 text-xs font-medium leading-snug text-white">
            {post.title}
          </span>
        </Link>
      ))}
    </div>
  );
}
