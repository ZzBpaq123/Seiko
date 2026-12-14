"use client";

import { useEffect, useState } from "react";
import { RefreshCw, Search, Trash2 } from "lucide-react";
import { deleteCacheKey, getCacheKeys } from "@/api/cache";
import { useConfirm } from "@/components/ConfirmDialog";
import type { CacheKeyName, CacheKeyPage } from "@/types";
import { notifyError, notifySuccess } from "@/utils/toast";

interface ScanRequest {
  cursor: string;
  keyword: string;
}

interface ScanResult {
  request?: ScanRequest;
  database?: number;
  keys: CacheKeyName[];
  nextCursor: string;
  error?: string;
}

function keyId(key: CacheKeyName) {
  return (key.base64 ? "b:" : "t:") + key.name;
}

export default function CacheKeyPanel({ onDelete }: { onDelete: () => void }) {
  const confirm = useConfirm();
  const [input, setInput] = useState("");
  const [request, setRequest] = useState<ScanRequest>({ cursor: "0", keyword: "" });
  const [result, setResult] = useState<ScanResult>({ keys: [], nextCursor: "0" });
  const [deleting, setDeleting] = useState(false);
  const loading = result.request !== request;
  const keys = loading && request.cursor === "0" ? [] : result.keys;

  useEffect(() => {
    const controller = new AbortController();
    async function scan() {
      try {
        let cursor = request.cursor;
        let page: CacheKeyPage;
        do {
          page = await getCacheKeys(cursor, request.keyword, controller.signal);
          if (controller.signal.aborted) return;
          cursor = page.nextCursor;
        } while (page.keys.length === 0 && cursor !== "0");

        setResult((previous) => {
          const accumulated = new Map<string, CacheKeyName>();
          if (request.cursor !== "0") {
            for (const key of previous.keys) accumulated.set(keyId(key), key);
          }
          for (const key of page.keys) accumulated.set(keyId(key), key);
          return { request, database: page.database, keys: [...accumulated.values()], nextCursor: cursor };
        });
      } catch (error) {
        if (!controller.signal.aborted) {
          const message = error instanceof Error ? error.message : "读取缓存键失败";
          setResult((previous) => ({
            ...previous, request, keys: request.cursor === "0" ? [] : previous.keys, error: message,
          }));
        }
      }
    }
    void scan();
    return () => controller.abort();
  }, [request]);

  async function remove(key: CacheKeyName) {
    const label = key.base64 ? `Base64 ${key.name}` : JSON.stringify(key.name);
    if (!(await confirm({ title: "删除缓存键", message: `确定删除键 ${label} 吗？` }))) return;
    setDeleting(true);
    try {
      const removed = await deleteCacheKey(key);
      notifySuccess(removed ? "缓存键已删除" : "该键已不存在");
      setRequest((current) => ({ ...current, cursor: "0" }));
      onDelete();
    } catch (error) {
      notifyError(error instanceof Error ? error.message : "删除缓存键失败");
    } finally {
      setDeleting(false);
    }
  }

  return (
    <section className="card space-y-4" aria-labelledby="cache-keys-heading">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-baseline gap-3">
          <h2 id="cache-keys-heading" className="font-semibold">缓存键</h2>
          {result.database != null && <span className="text-sm text-(--muted)">DB {result.database}</span>}
        </div>
        <button type="button" className="btn btn-secondary btn-sm"
          onClick={() => setRequest({ ...request, cursor: "0" })}>
          <RefreshCw size={15} aria-hidden /> 刷新列表
        </button>
      </div>
      <form className="flex flex-wrap items-center gap-2" onSubmit={(event) => {
        event.preventDefault();
        setRequest({ keyword: input, cursor: "0" });
      }}>
        <div className="relative min-w-40 flex-1">
          <Search size={16} className="absolute top-1/2 left-3 -translate-y-1/2 text-(--muted)" aria-hidden />
          <input aria-label="缓存键名" placeholder="输入完整或部分键名" autoComplete="off" className="input input-icon"
            value={input} onChange={(event) => setInput(event.target.value)} />
        </div>
        <button type="submit" className="btn btn-secondary">搜索</button>
        <button type="button" className="btn btn-danger disabled:opacity-50" disabled={input.length === 0 || deleting}
          onClick={() => void remove({ name: input, base64: false })}>按完整键名删除</button>
      </form>
      {keys.length > 0 && (
        <ul aria-label="缓存键列表" className="divide-y divide-border border-y border-border">
          {keys.map((key) => (
            <li key={keyId(key)} className="flex items-center justify-between gap-4 py-2">
              <code className="min-w-0 text-sm break-all whitespace-pre-wrap">
                {key.base64 ? `Base64 · ${key.name}` : key.name || '""'}
              </code>
              <button type="button" className="btn btn-sm shrink-0 text-red-600 hover:bg-red-500/10 disabled:opacity-50 dark:text-red-400"
                disabled={deleting} onClick={() => void remove(key)}>
                <Trash2 size={14} aria-hidden /> 删除
              </button>
            </li>
          ))}
        </ul>
      )}
      {!loading && result.error ? (
        <div className="flex items-center gap-3">
          <p role="alert" className="text-sm text-red-600 dark:text-red-400">{result.error}</p>
          <button type="button" className="btn btn-secondary btn-sm" onClick={() => setRequest({ ...request })}>重试</button>
        </div>
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span role="status" className="text-sm text-(--muted)">
            {loading ? "正在扫描缓存键…" : keys.length > 0 ? `已列出 ${keys.length} 个键`
              : request.keyword ? "没有匹配的缓存键" : "当前逻辑库没有缓存键"}
          </span>
          {!loading && result.nextCursor !== "0" && (
            <button type="button" className="btn btn-secondary btn-sm"
              onClick={() => setRequest({ ...request, cursor: result.nextCursor })}>加载更多</button>
          )}
        </div>
      )}
    </section>
  );
}
