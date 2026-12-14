package com.seiko.manage.dto;

import com.seiko.common.exception.BusinessException;
import com.seiko.common.result.ResultCode;
import jakarta.validation.constraints.NotNull;

import java.nio.charset.StandardCharsets;
import java.util.Arrays;
import java.util.Base64;

/** UTF-8 键直接显示，其他字节序列使用 Base64 无损往返。 */
public record CacheKeyName(@NotNull(message = "键名不能为空") String name, boolean base64) {

    public static CacheKeyName fromBytes(byte[] bytes) {
        String text = new String(bytes, StandardCharsets.UTF_8);
        if (Arrays.equals(bytes, text.getBytes(StandardCharsets.UTF_8))) {
            return new CacheKeyName(text, false);
        }
        return new CacheKeyName(Base64.getEncoder().encodeToString(bytes), true);
    }

    public byte[] toBytes() {
        if (base64) {
            try {
                return Base64.getDecoder().decode(name);
            } catch (IllegalArgumentException e) {
                throw new BusinessException(ResultCode.PARAM_ERROR.getCode(), "键名的 Base64 编码无效");
            }
        }
        byte[] bytes = name.getBytes(StandardCharsets.UTF_8);
        if (!name.equals(new String(bytes, StandardCharsets.UTF_8))) {
            throw new BusinessException(ResultCode.PARAM_ERROR.getCode(), "键名包含无效的 Unicode 字符");
        }
        return bytes;
    }
}
