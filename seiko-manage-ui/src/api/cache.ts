import type { CacheMonitorVO } from "@/types";
import { get } from "@/utils/request";

export function getCacheMonitor(signal: AbortSignal): Promise<CacheMonitorVO> {
  return get<CacheMonitorVO>("/manage/cache/monitor", { signal });
}
