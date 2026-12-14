package com.seiko.manage;

import cn.dev33.satoken.exception.NotRoleException;
import cn.dev33.satoken.stp.StpUtil;
import com.seiko.manage.controller.PostManageController;
import com.seiko.manage.mapper.*;
import io.lettuce.core.output.KeyScanOutput;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.mockito.MockedStatic;
import org.springframework.aop.aspectj.AbstractAspectJAdvice;
import org.springframework.aop.framework.Advised;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.context.ApplicationContext;
import org.springframework.dao.DataAccessResourceFailureException;
import org.springframework.data.redis.connection.RedisConnection;
import org.springframework.data.redis.connection.RedisConnectionFactory;
import org.springframework.data.redis.connection.RedisKeyCommands;
import org.springframework.data.redis.connection.RedisServerCommands;
import org.springframework.data.redis.connection.lettuce.LettuceConnection;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.http.MediaType;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.web.servlet.mvc.method.annotation.RequestMappingHandlerMapping;

import javax.sql.DataSource;
import java.nio.ByteBuffer;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.Properties;
import java.util.Set;
import java.util.stream.Collectors;

import static java.nio.charset.StandardCharsets.UTF_8;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.mockStatic;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest(properties = {"spring.datasource.password=test-password", "spring.data.redis.database=6",
        "spring.autoconfigure.exclude="
        + "org.springframework.boot.autoconfigure.jdbc.DataSourceAutoConfiguration,"
        + "com.baomidou.mybatisplus.autoconfigure.MybatisPlusAutoConfiguration,"
        + "org.springframework.boot.autoconfigure.data.redis.RedisAutoConfiguration,"
        + "org.springframework.boot.autoconfigure.data.redis.RedisRepositoriesAutoConfiguration"})
@AutoConfigureMockMvc
@MockBean({AlbumMapper.class, BookMapper.class, CommentMapper.class, DictItemMapper.class,
        DictTypeMapper.class, FootprintMapper.class, LogMapper.class, MovieMapper.class,
        NoticeMapper.class, PhotoMapper.class, PostMapper.class, PostTagMapper.class,
        ResourceMapper.class, TagMapper.class, UserMapper.class, DataSource.class,
        RedisConnectionFactory.class, StringRedisTemplate.class})
class ManageServiceBoundaryTest {

    @TempDir
    static Path logDirectory;

    @DynamicPropertySource
    static void useTestLogFiles(DynamicPropertyRegistry properties) {
        properties.add("MANAGE_LOG_FILE", () -> logDirectory.resolve("manage.log").toString());
        properties.add("BLOG_LOG_FILE", () -> logDirectory.resolve("blog.log").toString());
        properties.add("WORK_LOG_FILE", () -> logDirectory.resolve("work.log").toString());
    }

    @Autowired
    private ApplicationContext context;

    @Autowired
    private RequestMappingHandlerMapping mappings;

    @Autowired
    private MockMvc mvc;

    @Autowired
    private RedisConnectionFactory redisConnectionFactory;

    @Test
    void validationErrorKeepsHttp200AndBusinessCode() throws Exception {
        mvc.perform(post("/api/manage/user/login")
                        .contentType("application/json").content("{\"username\":\"test\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.code").value(400))
                .andExpect(jsonPath("$.message").value("password: 密码不能为空"));
    }

    @Test
    void startsWithOnlyManagementApisAndKeepsOperationLogging() {
        Set<String> paths = mappings.getHandlerMethods().entrySet().stream()
                .filter(entry -> entry.getValue().getBeanType().getPackageName()
                        .startsWith("com.seiko.manage.controller"))
                .flatMap(entry -> entry.getKey().getPatternValues().stream())
                .collect(Collectors.toSet());

        assertThat(paths).isNotEmpty().allMatch(path -> path.startsWith("/api/manage/"));
        assertThat(paths).contains("/api/manage/post/list", "/api/manage/user/login",
                "/api/manage/user/register", "/api/manage/user/info",
                "/api/manage/user/forgot-password/reset", "/api/manage/upload/image");
        assertThat(context.containsBean("postReadCountFlushTask")).isFalse();
        assertThat(context.getBean(PostManageController.class)).isInstanceOfSatisfying(Advised.class, controller ->
                assertThat(controller.getAdvisors()).anyMatch(advisor ->
                        advisor.getAdvice() instanceof AbstractAspectJAdvice advice
                                && advice.getAspectName().equals("operationLogAspect")));
        assertThat(context.containsBean("saServletFilter")).isTrue();
    }

    @Test
    void anonymousUsersCanCheckLoginButCannotReadManagementData() throws Exception {
        mvc.perform(get("/api/manage/user/check"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.code").value(200))
                .andExpect(jsonPath("$.data").value(false));

        for (String path : new String[]{"/api/manage/post/list", "/api/manage/user/info",
                "/api/manage/log/runtime?service=manage", "/api/manage/cache/monitor", "/api/manage/cache/keys"}) {
            mvc.perform(get(path))
                    .andExpect(status().isOk())
                    .andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_JSON))
                    .andExpect(jsonPath("$.code").value(401));
        }
    }

    @ParameterizedTest
    @ValueSource(strings = {"/api/manage/post/list", "/api/manage/log/runtime?service=work",
            "/api/manage/cache/monitor", "/api/manage/cache/keys"})
    void managementQueriesRequireAdminRoleEvenAfterLogin(String path) throws Exception {
        try (MockedStatic<StpUtil> stp = mockStatic(StpUtil.class)) {
            stp.when(() -> StpUtil.checkRole("admin")).thenThrow(new NotRoleException("admin"));

            mvc.perform(get(path))
                    .andExpect(status().isOk())
                    .andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_JSON))
                    .andExpect(jsonPath("$.code").value(403));

            stp.verify(StpUtil::checkLogin);
            stp.verify(() -> StpUtil.checkRole("admin"));
        }
    }

    @ParameterizedTest
    @ValueSource(strings = {"manage", "blog", "work"})
    void adminsCanReadEachRuntimeLog(String service) throws Exception {
        Files.writeString(logDirectory.resolve(service + ".log"), service + " 运行日志\n");
        try (MockedStatic<StpUtil> stp = mockStatic(StpUtil.class)) {
            mvc.perform(get("/api/manage/log/runtime").param("service", service))
                    .andExpect(status().isOk())
                    .andExpect(header().string("Cache-Control", "no-store"))
                    .andExpect(jsonPath("$.code").value(200))
                    .andExpect(jsonPath("$.data.fileName").value(service + ".log"))
                    .andExpect(jsonPath("$.data.available").value(true))
                    .andExpect(jsonPath("$.data.lines[0]").value(service + " 运行日志"));
            stp.verify(() -> StpUtil.checkRole("admin"));
        }
    }

    @Test
    void cacheMonitorReportsSelectedDatabaseSizeAndInstanceMetrics() throws Exception {
        RedisConnection connection = mock(RedisConnection.class);
        RedisServerCommands server = mock(RedisServerCommands.class);
        when(redisConnectionFactory.getConnection()).thenReturn(connection);
        when(connection.serverCommands()).thenReturn(server);
        Properties info = new Properties();
        info.setProperty("db0", "keys=37,expires=2,avg_ttl=5000");
        info.setProperty("redis_version", "7.2.0");
        info.setProperty("used_memory", "1048576");
        info.setProperty("maxmemory", "0");
        info.setProperty("keyspace_hits", "25");
        info.setProperty("keyspace_misses", "3");
        info.setProperty("instantaneous_ops_per_sec", "12");
        info.setProperty("evicted_keys", "unknown");
        when(server.info()).thenReturn(info);
        when(server.dbSize()).thenReturn(0L);

        try (MockedStatic<StpUtil> stp = mockStatic(StpUtil.class)) {
            mvc.perform(get("/api/manage/cache/monitor"))
                    .andExpect(status().isOk())
                    .andExpect(header().string("Cache-Control", "no-store"))
                    .andExpect(jsonPath("$.code").value(200))
                    .andExpect(jsonPath("$.data.database").value(6))
                    .andExpect(jsonPath("$.data.keyCount").value(0))
                    .andExpect(jsonPath("$.data.redisVersion").value("7.2.0"))
                    .andExpect(jsonPath("$.data.usedMemoryBytes").value(1048576))
                    .andExpect(jsonPath("$.data.maxMemoryBytes").value(0))
                    .andExpect(jsonPath("$.data.keyspaceHits").value(25))
                    .andExpect(jsonPath("$.data.keyspaceMisses").value(3))
                    .andExpect(jsonPath("$.data.operationsPerSecond").value(12))
                    .andExpect(jsonPath("$.data.connectedClients").doesNotExist())
                    .andExpect(jsonPath("$.data.evictedKeys").doesNotExist())
                    .andExpect(jsonPath("$.data.db0").doesNotExist());
            stp.verify(() -> StpUtil.checkRole("admin"));
        }
        verify(connection).close();
    }

    @Test
    void cacheMonitorReportsRedisFailureAndReleasesConnection() throws Exception {
        RedisConnection connection = mock(RedisConnection.class);
        RedisServerCommands server = mock(RedisServerCommands.class);
        when(redisConnectionFactory.getConnection()).thenReturn(connection);
        when(connection.serverCommands()).thenReturn(server);
        when(server.info()).thenThrow(new DataAccessResourceFailureException("Redis unavailable"));

        try (MockedStatic<StpUtil> stp = mockStatic(StpUtil.class)) {
            mvc.perform(get("/api/manage/cache/monitor"))
                    .andExpect(status().isOk())
                    .andExpect(header().string("Cache-Control", "no-store"))
                    .andExpect(jsonPath("$.code").value(500))
                    .andExpect(jsonPath("$.message").value("无法读取 Redis 监控数据，请检查连接和监控命令权限"))
                    .andExpect(jsonPath("$.data").doesNotExist());
            stp.verify(() -> StpUtil.checkRole("admin"));
        }
        verify(connection).close();
    }

    @Test
    void scansOneBatchAndPreservesUnsignedCursorsAndBinaryNames() throws Exception {
        LettuceConnection connection = mock(LettuceConnection.class);
        when(redisConnectionFactory.getConnection()).thenReturn(connection);
        String next = "18446744073709551615";
        when(connection.execute(eq("SCAN"), any(KeyScanOutput.class), any(byte[][].class))).thenAnswer(invocation -> {
            KeyScanOutput<?, ?> output = invocation.getArgument(1);
            byte[][] args = (byte[][]) invocation.getRawArguments()[2];
            String start = new String(args[0], UTF_8);
            assertThat(args.length).isEqualTo(5);
            assertThat(new String(args[2], UTF_8)).isEqualTo("*文\\*\\?\\[x\\]\\\\*");
            if (start.equals("0")) {
                output.set(ByteBuffer.wrap(next.getBytes(UTF_8)));
            } else {
                assertThat(start).isEqualTo(next);
                output.set(ByteBuffer.wrap("0".getBytes(UTF_8)));
                output.set(ByteBuffer.wrap("中文".getBytes(UTF_8)));
                output.set(ByteBuffer.wrap("中文".getBytes(UTF_8)));
                output.set(ByteBuffer.wrap(new byte[]{(byte) 0xff}));
            }
            return output.get();
        });
        try (MockedStatic<StpUtil> ignored = mockStatic(StpUtil.class)) {
            mvc.perform(get("/api/manage/cache/keys").param("keyword", "文*?[x]\\"))
                    .andExpect(header().string("Cache-Control", "no-store"))
                    .andExpect(jsonPath("$.data.database").value(6))
                    .andExpect(jsonPath("$.data.nextCursor").value(next))
                    .andExpect(jsonPath("$.data.keys").isEmpty());
            mvc.perform(get("/api/manage/cache/keys").param("cursor", next).param("keyword", "文*?[x]\\"))
                    .andExpect(jsonPath("$.data.nextCursor").value("0"))
                    .andExpect(jsonPath("$.data.keys.length()").value(2))
                    .andExpect(jsonPath("$.data.keys[0].name").value("中文"))
                    .andExpect(jsonPath("$.data.keys[1].name").value("/w=="))
                    .andExpect(jsonPath("$.data.keys[1].base64").value(true));
        }
    }

    @Test
    void cacheKeyDeletionRequiresAdminAndTargetsOnlyTheExactName() throws Exception {
        var request = delete("/api/manage/cache/key").contentType(MediaType.APPLICATION_JSON)
                .content("{\"name\":\" 空格:*?/# \"}");
        mvc.perform(request).andExpect(jsonPath("$.code").value(401));
        try (MockedStatic<StpUtil> stp = mockStatic(StpUtil.class)) {
            stp.when(() -> StpUtil.checkRole("admin")).thenThrow(new NotRoleException("admin"));
            mvc.perform(request).andExpect(jsonPath("$.code").value(403));
        }
        RedisConnection connection = mock(RedisConnection.class);
        RedisKeyCommands keys = mock(RedisKeyCommands.class);
        when(redisConnectionFactory.getConnection()).thenReturn(connection);
        when(connection.keyCommands()).thenReturn(keys);
        when(keys.unlink(" 空格:*?/# ".getBytes(UTF_8))).thenReturn(1L, 0L);
        when(keys.unlink(new byte[]{(byte) 0xff})).thenReturn(1L);
        try (MockedStatic<StpUtil> ignored = mockStatic(StpUtil.class)) {
            mvc.perform(request).andExpect(jsonPath("$.data").value(true));
            mvc.perform(request).andExpect(jsonPath("$.data").value(false));
            mvc.perform(delete("/api/manage/cache/key").contentType(MediaType.APPLICATION_JSON)
                            .content("{\"name\":\"/w==\",\"base64\":true}"))
                    .andExpect(jsonPath("$.data").value(true));
        }
    }

    @Test
    void rejectsInvalidCursorAndKeyBeforeContactingRedis() throws Exception {
        try (MockedStatic<StpUtil> ignored = mockStatic(StpUtil.class)) {
            mvc.perform(get("/api/manage/cache/keys").param("cursor", "18446744073709551616"))
                    .andExpect(jsonPath("$.code").value(400));
            for (String body : new String[]{"{}", "{\"name\":\"!\",\"base64\":true}", "{\"name\":\"\\ud800\"}"}) {
                mvc.perform(delete("/api/manage/cache/key").contentType(MediaType.APPLICATION_JSON).content(body))
                        .andExpect(jsonPath("$.code").value(400));
            }
        }
        verify(redisConnectionFactory, org.mockito.Mockito.never()).getConnection();
    }
}
