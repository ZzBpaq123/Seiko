"use client";

import { useEffect, useState } from "react";
import { Activity, Database, Gauge, MemoryStick, RefreshCw } from "lucide-react";
import { getCacheMonitor } from "@/api/cache";
import PageHeader from "@/components/PageHeader";
import PageLoading from "@/components/PageLoading";
import type { CacheMonitorVO } from "@/types";
import CacheKeyPanel from "./CacheKeyPanel";

const number = new Intl.NumberFormat("zh-CN", { maximumFractionDigits: 1 });
const percent = new Intl.NumberFormat("zh-CN", { style: "percent", maximumFractionDigits: 1 });

function count(value: number | null) {
  return value == null ? "—" : number.format(value);
}

function memory(bytes: number | null) {
  if (bytes == null) return "—";
  const units = ["B", "KiB", "MiB", "GiB", "TiB"];
  let value = bytes;
  let unit = 0;
  while (value >= 1024 && unit < units.length - 1) {
    value /= 1024;
    unit++;
  }
  return `${number.format(value)} ${units[unit]}`;
}

function uptime(seconds: number | null) {
  if (seconds == null) return "—";
  if (seconds < 60) return `${seconds} 秒`;
  const minutes = Math.floor(seconds / 60);
  const hours = Math.floor(minutes / 60);
  if (hours === 0) return `${minutes} 分钟`;
  if (hours < 24) return `${hours} 小时 ${minutes % 60} 分钟`;
  return `${Math.floor(hours / 24)} 天 ${hours % 24} 小时`;
}

function hitRate(hits: number | null, misses: number | null) {
  if (hits == null || misses == null) return "—";
  if (hits + misses === 0) return "暂无查询";
  return percent.format(hits / (hits + misses));
}

function CacheMetrics({ data }: { data: CacheMonitorVO }) {
  const metrics = [
    { label: "当前库键数", value: count(data.keyCount), detail: `逻辑库 DB ${data.database}`, icon: Database },
    { label: "实例已用内存", value: memory(data.usedMemoryBytes), icon: MemoryStick,
      detail: data.maxMemoryBytes === 0 ? "未设内存上限" : `内存上限 ${memory(data.maxMemoryBytes)}` },
    { label: "实例命中率", value: hitRate(data.keyspaceHits, data.keyspaceMisses), icon: Gauge,
      detail: `命中 ${count(data.keyspaceHits)} 次 · 未命中 ${count(data.keyspaceMisses)} 次` },
    { label: "实例每秒操作数", value: count(data.operationsPerSecond), icon: Activity,
      detail: `客户端连接数 ${count(data.connectedClients)}` },
  ];
  const details = [
    ["Redis 版本", data.redisVersion ?? "—"],
    ["运行时长", uptime(data.uptimeSeconds)],
    ["累计过期键", count(data.expiredKeys)],
    ["累计淘汰键", count(data.evictedKeys)],
  ];

  return (
    <>
      <dl className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {metrics.map(({ label, value, detail, icon: Icon }) => (
          <div key={label} className="card min-w-0">
            <dt className="flex items-center gap-2 text-sm text-(--muted)">
              <Icon size={17} className="shrink-0 text-primary" aria-hidden /> {label}
            </dt>
            <dd className="mt-3 break-words text-2xl font-semibold tabular-nums">{value}</dd>
            <dd className="mt-2 text-xs text-(--muted)">{detail}</dd>
          </div>
        ))}
      </dl>
      <section className="card">
        <h2 className="mb-2 font-semibold">Redis 实例信息</h2>
        <dl className="grid gap-x-8 sm:grid-cols-2">
          {details.map(([label, value]) => (
            <div key={label} className="flex flex-wrap justify-between gap-2 border-b border-border py-3 text-sm">
              <dt className="text-(--muted)">{label}</dt>
              <dd className="font-medium tabular-nums">{value}</dd>
            </div>
          ))}
        </dl>
      </section>
    </>
  );
}

interface MonitorResult {
  revision: number;
  data?: CacheMonitorVO;
  updatedAt?: string;
  error?: string;
}

export default function CacheMonitorPage() {
  const [autoRefresh, setAutoRefresh] = useState(true);
  const [revision, setRevision] = useState(0);
  const [result, setResult] = useState<MonitorResult>({ revision: -1 });
  const loading = result.revision !== revision;

  useEffect(() => {
    const controller = new AbortController();
    async function refresh() {
      try {
        const data = await getCacheMonitor(controller.signal);
        if (!controller.signal.aborted) {
          setResult({ revision, data, updatedAt: new Date().toLocaleTimeString("zh-CN") });
        }
      } catch (error) {
        if (!controller.signal.aborted) {
          const message = error instanceof Error ? error.message : "读取缓存监控数据失败";
          setResult((previous) => ({ ...previous, revision, error: message }));
        }
      }
    }
    void refresh();
    return () => controller.abort();
  }, [revision]);

  useEffect(() => {
    if (!autoRefresh || loading) return;
    const timer = window.setTimeout(() => setRevision((value) => value + 1), 5000);
    return () => window.clearTimeout(timer);
  }, [autoRefresh, loading]);

  return (
    <div className="space-y-6">
      <PageHeader title="缓存监控" action={
        <button type="button" className="btn btn-secondary btn-sm" disabled={loading}
          onClick={() => setRevision((value) => value + 1)}>
          <RefreshCw size={15} className={loading ? "animate-spin" : ""} aria-hidden /> 刷新
        </button>
      } />
      <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-(--muted)">
        <label className="flex cursor-pointer items-center gap-2">
          <input type="checkbox" className="size-4 accent-primary" checked={autoRefresh}
            onChange={(event) => setAutoRefresh(event.target.checked)} />
          每 5 秒自动刷新
        </label>
        {result.updatedAt && <span>最近成功刷新 {result.updatedAt}</span>}
      </div>
      {result.error && (
        <p role="alert" className="rounded-lg border border-red-500/30 bg-red-500/5 p-3 text-sm text-red-700 dark:text-red-300">
          {result.error}{result.data && "。下方显示上次成功刷新的数据。"}
        </p>
      )}
      {result.data ? <CacheMetrics data={result.data} /> : loading && <PageLoading />}
      <CacheKeyPanel onDelete={() => setRevision((value) => value + 1)} />
    </div>
  );
}
