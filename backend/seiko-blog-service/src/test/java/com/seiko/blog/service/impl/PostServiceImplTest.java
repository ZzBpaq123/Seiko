package com.seiko.blog.service.impl;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.web.servlet.MockMvc;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest(properties = {
        "spring.datasource.url=jdbc:h2:mem:blog_tags;MODE=MySQL;DATABASE_TO_LOWER=TRUE",
        "spring.datasource.driver-class-name=org.h2.Driver",
        "spring.datasource.username=sa",
        "spring.datasource.password=",
        "spring.sql.init.schema-locations=classpath:post-tags.sql"
})
@AutoConfigureMockMvc
class PostServiceImplTest {
    @Autowired
    private MockMvc mvc;

    @Test
    void queryParameterFiltersPublishedPostsAndOrdersByPublishTime() throws Exception {
        mvc.perform(get("/api/blog/posts").param("tag", " Java ").param("size", "1"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.code").value(200))
                .andExpect(jsonPath("$.data.total").value(2))
                .andExpect(jsonPath("$.data.pages").value(2))
                .andExpect(jsonPath("$.data.records.length()").value(1))
                .andExpect(jsonPath("$.data.records[0].id").value(1))
                .andExpect(jsonPath("$.data.records[0].tags.length()").value(1))
                .andExpect(jsonPath("$.data.records[0].tags[0]").value("Java"));
    }

    @Test
    void pathVariableReturnsSecondPageWithTheSameFilter() throws Exception {
        mvc.perform(get("/api/blog/posts/tag/Java").param("page", "2").param("size", "1"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.total").value(2))
                .andExpect(jsonPath("$.data.current").value(2))
                .andExpect(jsonPath("$.data.records.length()").value(1))
                .andExpect(jsonPath("$.data.records[0].id").value(5));
    }

    @Test
    void supportsChineseTagNames() throws Exception {
        mvc.perform(get("/api/blog/posts/tag/{tag}", "算法"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.total").value(1))
                .andExpect(jsonPath("$.data.records[0].id").value(7));
    }

    @ParameterizedTest
    @ValueSource(strings = {"", "  ", "不存在", "React", "旧标签"})
    void missingOrEmptyTagNeverFallsBackToAllPosts(String tag) throws Exception {
        mvc.perform(get("/api/blog/posts").param("tag", tag).param("page", "3").param("size", "6"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.current").value(3))
                .andExpect(jsonPath("$.data.size").value(6))
                .andExpect(jsonPath("$.data.total").value(0))
                .andExpect(jsonPath("$.data.records").isEmpty());
    }
}
