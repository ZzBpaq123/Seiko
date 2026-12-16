"use client";

import { useEffect, useRef, useState } from "react";
import { FileText, Maximize2, Minimize2, RefreshCw } from "lucide-react";
import { getRuntimeLog } from "@/api/log";
import PageHeader from "@/components/PageHeader";
import PageLoading from "@/components/PageLoading";
import type { LogServiceId, RuntimeLogVO } from "@/types";
import { notifyError } from "@/utils/toast";

const services: { id: LogServiceId; label: string }[] = [
  { id: "manage", label: "管理服务" },
  { id: "blog", label: "博客服务" },
  { id: "work", label: "工作台服务" },
];
const refreshIntervalMs = 5000;

interface LogResult {
  revision: number;
  log?: RuntimeLogVO;
  updatedAt?: string;
  error?: string;
}

function ServiceLogPanel({ service, autoRefresh }: { service: LogServiceId; autoRefresh: boolean }) {
  const [revision, setRevision] = useState(0);
  const [result, setResult] = useState<LogResult>({ revision: -1 });
  const [isFullscreen, setIsFullscreen] = useState(false);
  const loading = result.revision !== revision;
  const logViewport = useRef<HTMLDivElement>(null);
  const logView = useRef<HTMLPreElement>(null);
  const followTail = useRef(true);

  useEffect(() => {
    const viewport = logViewport.current;
    const syncFullscreen = () => setIsFullscreen(document.fullscreenElement === viewport);
    document.addEventListener("fullscreenchange", syncFullscreen);
    return () => document.removeEventListener("fullscreenchange", syncFullscreen);
  }, []);

  async function toggleFullscreen() {
    const viewport = logViewport.current;
    if (!viewport) return;
    try {
      if (document.fullscreenElement === viewport) {
        await document.exitFullscreen();
      } else {
        await viewport.requestFullscreen();
      }
    } catch {
      notifyError("浏览器未能切换日志全屏模式");
    }
  }

  useEffect(() => {
    const controller = new AbortController();
    async function read() {
      try {
        const log = await getRuntimeLog(service, controller.signal);
        if (!controller.signal.aborted) {
          setResult({ revision, log, updatedAt: new Date().toLocaleTimeString("zh-CN") });
        }
      } catch (error) {
        if (!controller.signal.aborted) {
          setResult({ revision, error: error instanceof Error ? error.message : "读取日志失败" });
        }
      }
    }
    void read();
    return () => controller.abort();
  }, [service, revision]);

  useEffect(() => {
    if (!autoRefresh || loading) return;
    const timer = window.setTimeout(() => setRevision((value) => value + 1), refreshIntervalMs);
    return () => window.clearTimeout(timer);
  }, [autoRefresh, loading]);

  useEffect(() => {
    const view = logView.current;
    if (view && followTail.current) view.scrollTop = view.scrollHeight;
  }, [result.log, isFullscreen]);

  const { log } = result;
  const fullscreenLabel = isFullscreen ? "退出全屏" : "全屏查看日志";
  return (
    <section aria-label="服务运行日志" className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1">
          <span className="flex min-w-0 items-center gap-2 text-sm font-medium">
            <FileText size={16} className="shrink-0 text-(--muted)" aria-hidden />
            <span className="break-all">{log?.fileName ?? "运行日志"}</span>
          </span>
          {result.updatedAt && (
            <span className="text-xs text-(--muted)">最近刷新 {result.updatedAt}</span>
          )}
          {log?.available && (
            <span className="text-xs text-(--muted)">
              {log.truncated ? "文件末尾 · " : ""}{log.lines.length} 行
            </span>
          )}
        </div>
        <button type="button" className="btn btn-secondary btn-sm" disabled={loading}
          onClick={() => setRevision((value) => value + 1)}>
          <RefreshCw size={15} className={loading ? "animate-spin" : ""} aria-hidden /> 刷新
        </button>
      </div>

      <div
        ref={logViewport}
        role="region"
        aria-label="日志浏览区"
        onKeyDown={(event) => {
          if (event.key === "Escape" && document.fullscreenElement === event.currentTarget) {
            event.preventDefault();
            void toggleFullscreen();
          }
        }}
        className={`group relative flex flex-col justify-center overflow-hidden bg-(--code-bg) ${
          isFullscreen ? "size-full" : "rounded-lg border border-border"
        }`}
      >
        <button
          type="button"
          title={fullscreenLabel}
          aria-label={fullscreenLabel}
          onClick={toggleFullscreen}
          className="pointer-events-none absolute top-2 right-2 z-10 inline-flex size-8 cursor-pointer items-center justify-center rounded-md border border-border bg-card-bg text-(--muted) opacity-0 shadow-sm transition-opacity group-hover:pointer-events-auto group-hover:opacity-100 hover:text-foreground focus-visible:opacity-100"
        >
          {isFullscreen ? <Minimize2 size={16} aria-hidden /> : <Maximize2 size={16} aria-hidden />}
        </button>
        {result.error ? (
          <p role="alert" className="py-12 text-center text-sm text-red-600 dark:text-red-400">{result.error}</p>
        ) : !log ? (
          <PageLoading />
        ) : !log.available || log.lines.length === 0 ? (
          <p className="py-12 text-center text-sm text-(--muted)">
            {log.available ? "日志文件暂无内容" : "尚未找到日志文件，请确认服务已启动并检查日志目录配置。"}
          </p>
        ) : (
          <pre
            ref={logView}
            tabIndex={0}
            aria-label="日志内容"
            className={`overflow-auto p-4 pr-12 font-mono text-xs leading-6 text-foreground ${
              isFullscreen ? "min-h-0 flex-1" : "max-h-[65vh] min-h-64"
            }`}
            onScroll={(event) => {
              const view = event.currentTarget;
              followTail.current = view.scrollHeight - view.scrollTop - view.clientHeight < 24;
            }}
          >
            {log.lines.join("\n")}
          </pre>
        )}
      </div>
    </section>
  );
}

export default function LogMonitorPage() {
  const [service, setService] = useState<LogServiceId>("manage");
  const [autoRefresh, setAutoRefresh] = useState(true);

  return (
    <div className="space-y-6">
      <PageHeader title="日志监控" />
      <div className="card space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div role="group" aria-label="选择服务" className="flex flex-wrap gap-1 rounded-lg bg-(--hover-bg) p-1">
            {services.map(({ id, label }) => (
              <button key={id} type="button" aria-pressed={id === service} onClick={() => setService(id)}
                className={`cursor-pointer rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${
                  id === service ? "bg-card-bg text-primary shadow-sm" : "text-(--muted) hover:text-foreground"
                }`}>
                {label}
              </button>
            ))}
          </div>
          <label className="flex cursor-pointer items-center gap-2 text-sm text-(--muted)">
            <input type="checkbox" checked={autoRefresh} onChange={(event) => setAutoRefresh(event.target.checked)}
              className="size-4 accent-primary" />
            每 5 秒自动刷新
          </label>
        </div>
        <ServiceLogPanel key={service} service={service} autoRefresh={autoRefresh} />
      </div>
    </div>
  );
}
