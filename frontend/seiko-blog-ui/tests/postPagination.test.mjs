import assert from "node:assert/strict";
import test from "node:test";
import { loadHomePosts, loadPostPage } from "../src/utils/postPagination.ts";

const records = [7, 6, 5, 4, 3, 2].map((id) => ({ id }));

test("首页和非法页码只请求一次，推荐取最新三篇", async () => {
  for (const input of [undefined, "1", "0", "2.5", "-1", ["2"], "9007199254740992"]) {
    const calls = [];
    const { articles, recommendations } = loadHomePosts(input, async (params) => {
      calls.push(params);
      return { records, pages: 2 };
    });
    assert.deepEqual(await recommendations, records.slice(0, 3));
    assert.deepEqual((await articles).result.records, records);
    assert.deepEqual(calls, [{ page: 1, size: 6 }]);
  }
});

test("翻页时推荐保持不变，文章可以先返回", async () => {
  let resolve;
  const latest = new Promise((done) => { resolve = done; });
  const { articles, recommendations } = loadHomePosts("2", async ({ page, size }) => {
    if (page === 1 && size === 3) return latest;
    return { records: [{ id: 1 }], pages: 2 };
  });
  assert.deepEqual((await articles).result.records, [{ id: 1 }]);
  resolve({ records: records.slice(0, 3) });
  assert.deepEqual(await recommendations, records.slice(0, 3));
});

test("页码越界时保留分页大小并回到最后一页", async () => {
  const calls = [];
  const data = await loadPostPage(999, 8, async (params) => {
    calls.push(params);
    return { records: params.page === 2 ? records : [], pages: 2 };
  });
  assert.equal(data.page, 2);
  assert.deepEqual(data.result.records, records);
  assert.deepEqual(calls, [{ page: 999, size: 8 }, { page: 2, size: 8 }]);
});

test("区分请求失败和空列表，独立请求的推荐失败不影响文章", async () => {
  const offline = async () => { throw new Error("offline"); };
  const failed = loadHomePosts("1", offline);
  assert.equal(await failed.articles, null);
  assert.deepEqual(await failed.recommendations, []);
  const empty = loadHomePosts("1", async () => ({ records: [], pages: 0 }));
  assert.deepEqual((await empty.articles).result.records, []);
  const later = loadHomePosts("2", async ({ page }) => page === 1 ? offline() : { records, pages: 2 });
  assert.deepEqual(await later.recommendations, []);
  assert.deepEqual((await later.articles).result.records, records);
});
