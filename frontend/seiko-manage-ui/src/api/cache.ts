import type { CacheKeyName, CacheKeyPage, CacheMonitorVO } from "@/types";
import { del, get } from "@/utils/request";

export function getCacheMonitor(signal: AbortSignal): Promise<CacheMonitorVO> {
  return get<CacheMonitorVO>("/manage/cache/monitor", { signal });
}

export function getCacheKeys(cursor: string, keyword: string, signal: AbortSignal): Promise<CacheKeyPage> {
  return get<CacheKeyPage>("/manage/cache/keys", { params: { cursor, keyword }, signal });
}

export function deleteCacheKey(key: CacheKeyName): Promise<boolean> {
  return del<boolean>("/manage/cache/key", { data: key });
}
