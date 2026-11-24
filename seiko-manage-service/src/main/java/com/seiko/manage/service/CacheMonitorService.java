package com.seiko.manage.service;

import com.seiko.common.exception.BusinessException;
import com.seiko.manage.vo.CacheMonitorVO;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.dao.DataAccessException;
import org.springframework.data.redis.connection.RedisConnection;
import org.springframework.data.redis.connection.RedisConnectionFactory;
import org.springframework.data.redis.connection.RedisServerCommands;
import org.springframework.stereotype.Service;

import java.util.Properties;

@Service
public class CacheMonitorService {

    private final RedisConnectionFactory connectionFactory;
    private final int database;

    public CacheMonitorService(RedisConnectionFactory connectionFactory,
                               @Value("${spring.data.redis.database:0}") int database) {
        this.connectionFactory = connectionFactory;
        this.database = database;
    }

    public CacheMonitorVO getSnapshot() {
        try (RedisConnection connection = connectionFactory.getConnection()) {
            RedisServerCommands server = connection.serverCommands();
            Properties info = server.info();
            Long keyCount = server.dbSize();
            if (info == null || info.isEmpty() || keyCount == null) {
                throw new BusinessException("Redis 未返回监控数据");
            }
            return new CacheMonitorVO(database, keyCount, info.getProperty("redis_version"),
                    metric(info, "uptime_in_seconds"), metric(info, "connected_clients"),
                    metric(info, "used_memory"), metric(info, "maxmemory"),
                    metric(info, "instantaneous_ops_per_sec"), metric(info, "keyspace_hits"),
                    metric(info, "keyspace_misses"), metric(info, "expired_keys"), metric(info, "evicted_keys"));
        } catch (DataAccessException e) {
            throw new BusinessException("无法读取 Redis 监控数据，请检查连接和监控命令权限");
        }
    }

    private static Long metric(Properties info, String name) {
        String value = info.getProperty(name);
        if (value == null) {
            return null;
        }
        try {
            return Long.valueOf(value);
        } catch (NumberFormatException e) {
            return null;
        }
    }
}
