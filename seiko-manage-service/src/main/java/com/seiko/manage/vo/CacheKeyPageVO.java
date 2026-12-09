package com.seiko.manage.vo;

import com.seiko.manage.dto.CacheKeyName;

import java.util.List;

public record CacheKeyPageVO(int database, String nextCursor, List<CacheKeyName> keys) {
}
