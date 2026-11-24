package com.seiko.manage.controller;

import com.seiko.common.result.Result;
import com.seiko.manage.service.CacheMonitorService;
import com.seiko.manage.vo.CacheMonitorVO;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpHeaders;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@Tag(name = "缓存监控")
@RestController
@RequestMapping("/api/manage/cache")
@RequiredArgsConstructor
public class CacheMonitorController {

    private final CacheMonitorService cacheMonitorService;

    @Operation(summary = "获取当前逻辑库键数及 Redis 实例指标")
    @GetMapping("/monitor")
    public Result<CacheMonitorVO> getSnapshot(HttpServletResponse response) {
        response.setHeader(HttpHeaders.CACHE_CONTROL, "no-store");
        return Result.success(cacheMonitorService.getSnapshot());
    }
}
