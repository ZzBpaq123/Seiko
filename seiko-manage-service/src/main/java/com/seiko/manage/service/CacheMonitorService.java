package com.seiko.manage.service;

import com.seiko.common.exception.BusinessException;
import com.seiko.common.result.ResultCode;
import com.seiko.manage.dto.CacheKeyName;
import com.seiko.manage.vo.CacheKeyPageVO;
import com.seiko.manage.vo.CacheMonitorVO;
import io.lettuce.core.KeyScanCursor;
import io.lettuce.core.codec.ByteArrayCodec;
import io.lettuce.core.output.KeyScanOutput;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.dao.DataAccessException;
import org.springframework.data.redis.connection.RedisConnection;
import org.springframework.data.redis.connection.RedisConnectionFactory;
import org.springframework.data.redis.connection.RedisServerCommands;
import org.springframework.data.redis.connection.lettuce.LettuceConnection;
import org.springframework.stereotype.Service;

import java.util.Properties;

import static java.nio.charset.StandardCharsets.US_ASCII;
import static java.nio.charset.StandardCharsets.UTF_8;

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

    public CacheKeyPageVO scanKeys(String cursor, String keyword) {
        String start;
        try {
            start = Long.toUnsignedString(Long.parseUnsignedLong(cursor));
        } catch (NumberFormatException e) {
            throw new BusinessException(ResultCode.PARAM_ERROR.getCode(), "无效的 Redis 扫描游标");
        }
        String pattern = keyword.isEmpty() ? "*" : "*" + keyword.replace("\\", "\\\\")
                .replace("*", "\\*").replace("?", "\\?").replace("[", "\\[").replace("]", "\\]") + "*";
        try (RedisConnection connection = connectionFactory.getConnection()) {
            // 读取一批原始 SCAN 响应，将无符号游标原样交给下一次请求。
            if (!(connection instanceof LettuceConnection lettuce)) {
                throw new BusinessException("缓存键分页需要 Lettuce 连接");
            }
            KeyScanOutput<byte[], byte[]> output = new KeyScanOutput<>(ByteArrayCodec.INSTANCE);
            lettuce.execute("SCAN", output, start.getBytes(US_ASCII), "MATCH".getBytes(US_ASCII),
                    pattern.getBytes(UTF_8), "COUNT".getBytes(US_ASCII), "100".getBytes(US_ASCII));
            KeyScanCursor<byte[]> page = output.get();
            if (page.getCursor() == null) {
                throw new BusinessException("Redis 未返回扫描游标");
            }
            return new CacheKeyPageVO(database, page.getCursor(),
                    page.getKeys().stream().map(CacheKeyName::fromBytes).distinct().toList());
        } catch (DataAccessException e) {
            throw new BusinessException("无法扫描缓存键，请检查 Redis 连接和 SCAN 权限");
        }
    }

    public boolean deleteKey(CacheKeyName key) {
        byte[] name = key.toBytes();
        try (RedisConnection connection = connectionFactory.getConnection()) {
            Long removed = connection.keyCommands().unlink(name);
            if (removed == null) {
                throw new BusinessException("Redis 未返回删除结果");
            }
            return removed > 0;
        } catch (DataAccessException e) {
            throw new BusinessException("无法删除缓存键，请检查 Redis 连接和 UNLINK 权限");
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
