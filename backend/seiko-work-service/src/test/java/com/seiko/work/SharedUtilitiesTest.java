package com.seiko.work;

import com.seiko.common.util.EmailCodeUtil;
import com.seiko.common.util.IpUtils;
import com.seiko.common.util.PasswordUtil;
import com.seiko.work.constant.RedisKey;
import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockHttpServletRequest;

import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;

class SharedUtilitiesTest {

    @Test
    void clientIpOverloadsKeepTheirRespectiveProxyRules() {
        var request = new MockHttpServletRequest();
        request.setRemoteAddr("192.0.2.10");
        request.addHeader("X-Forwarded-For", "198.51.100.1, 203.0.113.2");

        assertThat(IpUtils.getClientIp(request)).isEqualTo("198.51.100.1");
        assertThat(IpUtils.getClientIp(request, List.of("192.0.2.0/24"))).isEqualTo("203.0.113.2");
        assertThat(IpUtils.getClientIp(request, List.of("127.0.0.1"))).isEqualTo("192.0.2.10");
    }

    @Test
    void workCanUseSharedPasswordAndCodeUtilities() {
        String hash = PasswordUtil.hash("test-value");
        assertThat(PasswordUtil.matches("test-value", hash)).isTrue();
        assertThat(PasswordUtil.matches("different-value", hash)).isFalse();
        assertThat(EmailCodeUtil.generate(6)).matches("[0-9]{6}");
    }

    @Test
    void modelKeepsExistingRedisKeyFormats() {
        assertThat(RedisKey.LOGIN_ACCOUNT_FAIL.formatted("user")).isEqualTo("login:account:user:fail");
        assertThat(RedisKey.HOLIDAY_YEAR.formatted(2026)).isEqualTo("holiday:year:2026");
    }
}
