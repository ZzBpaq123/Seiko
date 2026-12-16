package com.seiko.work.config;

import com.seiko.common.util.CryptoUtil;
import com.seiko.work.config.properties.SecurityProperties;
import jakarta.annotation.PostConstruct;
import lombok.RequiredArgsConstructor;
import org.springframework.context.annotation.Configuration;

/**
 * 敏感字段加密配置：启动时注入密钥，未配置则启动失败（避免运行时才暴露）
 */
@Configuration
@RequiredArgsConstructor
public class CryptoConfig {

    // 已存授权码使用的 GCM 关联数据，必须与写入时一致。
    private static final String MAIL_AUTH_CODE_AAD = "seiko:work_mail:auth_code";

    private final SecurityProperties securityProperties;

    @PostConstruct
    public void initCryptoKey() {
        CryptoUtil.init(securityProperties.getCryptoKey(), MAIL_AUTH_CODE_AAD);
    }
}
