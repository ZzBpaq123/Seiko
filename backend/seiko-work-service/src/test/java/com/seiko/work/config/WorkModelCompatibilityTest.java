package com.seiko.work.config;

import com.baomidou.mybatisplus.core.MybatisConfiguration;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.seiko.common.config.handler.EncryptedStringTypeHandler;
import com.seiko.work.config.properties.SecurityProperties;
import com.seiko.work.dto.BillDTO;
import com.seiko.work.dto.SendPhoneCodeDTO;
import com.seiko.work.dto.TaskDTO;
import com.seiko.work.entity.Mail;
import com.seiko.work.enums.BillTypeEnum;
import com.seiko.work.enums.PaymentMethodEnum;
import com.seiko.work.enums.TaskPriorityEnum;
import com.seiko.work.enums.TaskStatusEnum;
import com.seiko.work.enums.VerificationPurpose;
import com.seiko.work.mapper.MailMapper;
import com.seiko.work.vo.MailAccountVO;
import org.apache.ibatis.type.JdbcType;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;

import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.util.List;
import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class WorkModelCompatibilityTest {

    private final ObjectMapper json = new ObjectMapper();

    @Test
    void sharedEnumsKeepTheirJsonValues() throws Exception {
        BillDTO bill = json.readValue("{\"type\":0,\"paymentMethod\":2}", BillDTO.class);
        assertThat(bill.getType()).isEqualTo(BillTypeEnum.EXPENSE);
        assertThat(bill.getPaymentMethod()).isEqualTo(PaymentMethodEnum.WECHAT);
        assertThat(json.writeValueAsString(bill.getPaymentMethod())).isEqualTo("2");

        TaskDTO task = json.readValue("{\"status\":2,\"priority\":1}", TaskDTO.class);
        assertThat(task.getStatus()).isEqualTo(TaskStatusEnum.DONE);
        assertThat(task.getPriority()).isEqualTo(TaskPriorityEnum.MEDIUM);
        assertThat(json.writeValueAsString(task.getStatus())).isEqualTo("2");
        assertThat(json.readValue("{}", SendPhoneCodeDTO.class).getPurpose()).isEqualTo(VerificationPurpose.LOGIN);
    }

    @Test
    void mailMapperKeepsEncryptionOnReadsAndWrites() throws Exception {
        SecurityProperties properties = new SecurityProperties();
        properties.setCryptoKey("test".repeat(8));
        new CryptoConfig(properties).initCryptoKey();

        MybatisConfiguration config = new MybatisConfiguration();
        config.addMapper(MailMapper.class);
        String namespace = MailMapper.class.getName() + ".";
        var mapping = config.getMappedStatement(namespace + "selectById")
                .getResultMaps().getFirst().getResultMappings().stream()
                .filter(field -> "auth_code".equals(field.getColumn())).findFirst().orElseThrow();
        assertThat(mapping.getProperty()).isEqualTo("authCode");
        var handler = (EncryptedStringTypeHandler) mapping.getTypeHandler();

        // 由迁移前的实现使用上面的测试口令生成，防止读写两端同时改变格式而未被发现。
        ResultSet result = mock(ResultSet.class);
        when(result.getString("auth_code")).thenReturn("xSoTQ6nN8SdnZCfCXrsjwo8sWFpLTejT+XxLl9PbQUn31mDQ7cZ/TOL0");
        assertThat(handler.getNullableResult(result, "auth_code")).isEqualTo("test-mail-code");

        Mail mail = new Mail();
        mail.setAuthCode("new-test-value");
        var insert = config.getMappedStatement(namespace + "insert").getBoundSql(mail);
        var update = config.getMappedStatement(namespace + "updateById").getBoundSql(Map.of("et", mail));
        for (var sql : List.of(insert, update)) {
            assertThat(sql.getParameterMappings()).anyMatch(param -> param.getProperty().endsWith("authCode")
                    && param.getTypeHandler() instanceof EncryptedStringTypeHandler);
        }

        PreparedStatement statement = mock(PreparedStatement.class);
        handler.setNonNullParameter(statement, 1, mail.getAuthCode(), JdbcType.VARCHAR);
        var stored = ArgumentCaptor.forClass(String.class);
        verify(statement).setString(eq(1), stored.capture());
        assertThat(stored.getValue()).isNotEqualTo(mail.getAuthCode());
        when(result.getString("auth_code")).thenReturn(stored.getValue(), "invalid-ciphertext");
        assertThat(handler.getNullableResult(result, "auth_code")).isEqualTo(mail.getAuthCode());
        assertThatThrownBy(() -> handler.getNullableResult(result, "auth_code"))
                .isInstanceOf(IllegalStateException.class);
        assertThat(json.valueToTree(mail).has("authCode")).isFalse();
        assertThat(json.valueToTree(MailAccountVO.from(mail)).has("authCode")).isFalse();
    }

    @Test
    void workStartupStillRejectsMissingOrShortKeys() {
        SecurityProperties properties = new SecurityProperties();
        CryptoConfig config = new CryptoConfig(properties);
        assertThatThrownBy(config::initCryptoKey).isInstanceOf(IllegalStateException.class);
        properties.setCryptoKey("too-short");
        assertThatThrownBy(config::initCryptoKey).isInstanceOf(IllegalStateException.class);
    }
}
