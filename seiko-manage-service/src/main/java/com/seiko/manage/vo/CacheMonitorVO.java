package com.seiko.manage.vo;

public record CacheMonitorVO(
        int database,
        long keyCount,
        String redisVersion,
        Long uptimeSeconds,
        Long connectedClients,
        Long usedMemoryBytes,
        Long maxMemoryBytes,
        Long operationsPerSecond,
        Long keyspaceHits,
        Long keyspaceMisses,
        Long expiredKeys,
        Long evictedKeys
) {
}
