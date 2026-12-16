package com.seiko.manage.controller;

import com.seiko.common.annotation.OperationLog;
import com.seiko.common.result.Result;
import com.seiko.manage.dto.CacheKeyName;
import com.seiko.manage.service.CacheMonitorService;
import com.seiko.manage.vo.CacheKeyPageVO;
import com.seiko.manage.vo.CacheMonitorVO;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpHeaders;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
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

    @Operation(summary = "按游标浏览当前逻辑库的键，可按键名片段筛选")
    @GetMapping("/keys")
    public Result<CacheKeyPageVO> getKeys(@RequestParam(defaultValue = "0") String cursor,
                                          @RequestParam(defaultValue = "") String keyword,
                                          HttpServletResponse response) {
        response.setHeader(HttpHeaders.CACHE_CONTROL, "no-store");
        return Result.success(cacheMonitorService.scanKeys(cursor, keyword));
    }

    @OperationLog(action = "删除缓存键", isSaveRequestData = false)
    @Operation(summary = "按完整键名删除当前逻辑库中的单个键")
    @DeleteMapping("/key")
    public Result<Boolean> deleteKey(@Valid @RequestBody CacheKeyName key) {
        return Result.success(cacheMonitorService.deleteKey(key));
    }
}
