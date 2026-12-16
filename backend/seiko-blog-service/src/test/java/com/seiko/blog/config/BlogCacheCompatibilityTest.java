package com.seiko.blog.config;

import com.seiko.blog.vo.TagCountVO;
import com.seiko.common.config.RedisCacheConfig;
import com.seiko.common.constant.RedisConstant;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.data.redis.cache.RedisCache;
import org.springframework.data.redis.connection.RedisConnectionFactory;
import org.springframework.data.redis.serializer.RedisSerializationContext.SerializationPair;

import java.nio.ByteBuffer;
import java.util.List;

import static java.nio.charset.StandardCharsets.UTF_8;
import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.mock;

class BlogCacheCompatibilityTest {

    private final SerializationPair<Object> serializer = cacheSerializer();

    private static SerializationPair<Object> cacheSerializer() {
        var manager = new RedisCacheConfig().cacheManager(mock(RedisConnectionFactory.class));
        var cache = (RedisCache) manager.getCache(RedisConstant.CACHE_POST);
        return cache.getCacheConfiguration().getValueSerializationPair();
    }

    @ParameterizedTest
    @ValueSource(strings = {"AlbumVO", "BookVO", "CommentVO", "FootprintVO", "MovieVO", "NoticeVO",
            "PhotoVO", "PostVO", "ResourceGroupVO", "ResourceVO", "TagCountVO"})
    void sharedModelsKeepTheirCachedClassNames(String name) {
        String type = "com.seiko.blog.vo." + name;
        String json = "{\"@class\":\"" + type + "\"}";
        Object value = serializer.read(ByteBuffer.wrap(json.getBytes(UTF_8)));

        assertThat(value.getClass().getName()).isEqualTo(type);
        assertThat(serializer.read(serializer.write(value))).isEqualTo(value);
    }

    @Test
    void readsExistingTagCountsWithTheirValues() {
        String json = """
                ["java.util.ArrayList", [
                    {"@class":"com.seiko.blog.vo.TagCountVO","tag":"Java","count":3,"total":8}
                ]]
                """;
        assertThat(serializer.read(ByteBuffer.wrap(json.getBytes(UTF_8))))
                .isEqualTo(List.of(new TagCountVO("Java", 3, 8)));
    }
}
