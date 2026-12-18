import type { PageParams, PageResult, PostVO } from "@/api/types";

type FetchPage = (params: PageParams) => Promise<PageResult<PostVO>>;

export function parsePostPage(value: string | string[] | undefined) {
  const page = typeof value === "string" && /^[1-9]\d*$/.test(value) ? Number(value) : 1;
  return Number.isSafeInteger(page) ? page : 1;
}

export async function loadPostPage(page: number, size: number, fetchPage: FetchPage) {
  const result = await fetchPage({ page, size });
  const lastPage = Math.max(result.pages, 1);
  if (page <= lastPage) return { page, result };
  return { page: lastPage, result: await fetchPage({ page: lastPage, size }) };
}

export function loadHomePosts(value: string | string[] | undefined, fetchPage: FetchPage) {
  const page = parsePostPage(value);
  const articles = loadPostPage(page, 6, fetchPage).catch(() => null);
  // 推荐始终展示最新三篇。第一页复用列表，之后的分页独立加载，互不阻塞。
  const recommendations = page === 1
    ? articles.then((data) => data?.result.records.slice(0, 3) ?? [])
    : fetchPage({ page: 1, size: 3 }).then((data) => data.records).catch(() => []);
  return { articles, recommendations };
}

export function getPostPageItems(page: number, pages: number) {
  if (pages <= 7) return Array.from({ length: pages }, (_, index) => index + 1);
  if (page <= 4) return [1, 2, 3, 4, 5, "end-gap", pages];
  if (page >= pages - 3) return [1, "start-gap", pages - 4, pages - 3, pages - 2, pages - 1, pages];
  return [1, "start-gap", page - 1, page, page + 1, "end-gap", pages];
}
