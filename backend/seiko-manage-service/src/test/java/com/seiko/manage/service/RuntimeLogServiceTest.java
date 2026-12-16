package com.seiko.manage.service;

import com.seiko.common.exception.BusinessException;
import com.seiko.manage.vo.RuntimeLogVO;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.List;
import java.util.stream.IntStream;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class RuntimeLogServiceTest {

    @TempDir
    Path directory;

    private RuntimeLogService service;

    @BeforeEach
    void setUp() {
        service = new RuntimeLogService(directory.resolve("manage.log"), directory.resolve("blog.log"),
                directory.resolve("work.log"));
    }

    @Test
    void readsEachServicesOwnFileAndPicksUpRotation() throws IOException {
        List<String> sources = List.of("manage", "blog", "work");
        for (String source : sources) {
            Files.writeString(directory.resolve(source + ".log"), source + "\r\n\t异常详情\n\n最后一行");
        }
        for (String source : sources) {
            RuntimeLogVO log = service.readLatest(source);
            assertThat(log.fileName()).isEqualTo(source + ".log");
            assertThat(log.available()).isTrue();
            assertThat(log.truncated()).isFalse();
            assertThat(log.lines()).containsExactly(source, "\t异常详情", "", "最后一行");
        }

        Files.move(directory.resolve("blog.log"), directory.resolve("blog.log.1"));
        Files.writeString(directory.resolve("blog.log"), "轮转后的新日志\n");
        assertThat(service.readLatest("blog").lines()).containsExactly("轮转后的新日志");
    }

    @Test
    void limitsTheSnapshotToTheLastTwoHundredLinesInOrder() throws IOException {
        List<String> lines = IntStream.rangeClosed(1, 205).mapToObj(i -> "记录 " + i).toList();
        Files.write(directory.resolve("work.log"), lines);
        RuntimeLogVO log = service.readLatest("work");
        assertThat(log.truncated()).isTrue();
        assertThat(log.lines()).isEqualTo(lines.subList(5, 205));
    }

    @Test
    void capsEvenOneLongLineWithoutSplittingAChineseCharacter() throws IOException {
        Files.writeString(directory.resolve("manage.log"), "界".repeat(30000));
        RuntimeLogVO log = service.readLatest("manage");
        assertThat(log.truncated()).isTrue();
        assertThat(log.lines()).containsExactly("界".repeat(64 * 1024 / 3));
    }

    @Test
    void distinguishesMissingEmptyAndInvalidSources() throws IOException {
        assertThat(service.readLatest("work")).isEqualTo(new RuntimeLogVO("work.log", false, false, List.of()));
        Files.createFile(directory.resolve("work.log"));
        assertThat(service.readLatest("work")).isEqualTo(new RuntimeLogVO("work.log", true, false, List.of()));

        Files.createDirectory(directory.resolve("blog.log"));
        assertThatThrownBy(() -> service.readLatest("blog")).isInstanceOf(BusinessException.class);
        assertThatThrownBy(() -> service.readLatest("other"))
                .isInstanceOfSatisfying(BusinessException.class, e -> assertThat(e.getCode()).isEqualTo(400));
    }
}
