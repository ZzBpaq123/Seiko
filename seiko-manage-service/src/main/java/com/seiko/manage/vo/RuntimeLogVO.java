package com.seiko.manage.vo;

import java.util.List;

public record RuntimeLogVO(String fileName, boolean available, boolean truncated, List<String> lines) {
}
