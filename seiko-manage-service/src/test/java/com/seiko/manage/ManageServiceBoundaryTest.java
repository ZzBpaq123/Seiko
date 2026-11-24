package com.seiko.manage;

import cn.dev33.satoken.exception.NotRoleException;
import cn.dev33.satoken.stp.StpUtil;
import com.seiko.manage.controller.PostManageController;
import com.seiko.manage.mapper.*;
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
import org.springframework.data.redis.connection.RedisConnectionFactory;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.http.MediaType;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.web.servlet.mvc.method.annotation.RequestMappingHandlerMapping;

import javax.sql.DataSource;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.Set;
import java.util.stream.Collectors;

import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.mockStatic;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest(properties = {"spring.datasource.password=test-password", "spring.autoconfigure.exclude="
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
                "/api/manage/log/runtime?service=manage"}) {
            mvc.perform(get(path))
                    .andExpect(status().isOk())
                    .andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_JSON))
                    .andExpect(jsonPath("$.code").value(401));
        }
    }

    @ParameterizedTest
    @ValueSource(strings = {"/api/manage/post/list", "/api/manage/log/runtime?service=work"})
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
}
