package com.seiko.manage.service;

import com.seiko.common.exception.BusinessException;
import com.seiko.common.result.ResultCode;
import com.seiko.manage.vo.RuntimeLogVO;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.io.IOException;
import java.nio.channels.Channels;
import java.nio.channels.SeekableByteChannel;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.NoSuchFileException;
import java.nio.file.Path;
import java.nio.file.attribute.BasicFileAttributes;
import java.util.List;
import java.util.Map;

@Service
public class RuntimeLogService {

    private static final int MAX_BYTES = 64 * 1024;
    private static final int MAX_LINES = 200;

    private final Map<String, Path> files;

    public RuntimeLogService(@Value("${logging.file.name}") Path manageFile,
                             @Value("${manage.log-monitor.blog-file}") Path blogFile,
                             @Value("${manage.log-monitor.work-file}") Path workFile) {
        files = Map.of("manage", manageFile, "blog", blogFile, "work", workFile);
    }

    public RuntimeLogVO readLatest(String service) {
        Path file = files.get(service);
        if (file == null) {
            throw new BusinessException(ResultCode.PARAM_ERROR.getCode(), "未知的日志服务");
        }

        String fileName = file.toFile().getName();
        try {
            if (!Files.readAttributes(file, BasicFileAttributes.class).isRegularFile()) {
                throw new BusinessException("日志来源不是普通文件，请检查日志文件配置");
            }
            try (SeekableByteChannel channel = Files.newByteChannel(file)) {
                return readTail(fileName, channel);
            }
        } catch (NoSuchFileException e) {
            return new RuntimeLogVO(fileName, false, false, List.of());
        } catch (IOException e) {
            throw new BusinessException("无法读取日志文件，请检查日志目录和读取权限");
        }
    }

    private RuntimeLogVO readTail(String fileName, SeekableByteChannel channel) throws IOException {
        long size = channel.size();
        int length = (int) Math.min(size, MAX_BYTES);
        channel.position(size - length);
        byte[] bytes = Channels.newInputStream(channel).readNBytes(length);

        // 文件末尾的读取窗口可能从一个 UTF-8 字符中间开始。
        int start = 0;
        while (size > length && start < bytes.length && (bytes[start] & 0xC0) == 0x80) {
            start++;
        }
        List<String> lines = new String(bytes, start, bytes.length - start, StandardCharsets.UTF_8)
                .lines().toList();
        int firstLine = Math.max(0, lines.size() - MAX_LINES);
        return new RuntimeLogVO(fileName, true, size > length || firstLine > 0,
                lines.subList(firstLine, lines.size()));
    }
}
