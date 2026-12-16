package com.seiko.common.util;

import javax.crypto.Cipher;
import javax.crypto.spec.GCMParameterSpec;
import javax.crypto.spec.SecretKeySpec;
import java.nio.charset.StandardCharsets;
import java.security.GeneralSecurityException;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.util.Base64;

/**
 * 敏感字段加解密工具（AES-256-GCM）
 *
 * <p>应用启动时通过 {@link #init(String, String)} 注入密钥和关联数据。
 * 同一明文每次加密使用不同的随机 nonce。</p>
 */
public final class CryptoUtil {

    private static final String ALGORITHM = "AES/GCM/NoPadding";
    private static final int GCM_TAG_BITS = 128;
    private static final int NONCE_BYTES = 12;
    private static final SecureRandom SECURE_RANDOM = new SecureRandom();
    private static volatile KeyMaterial keyMaterial;

    private record KeyMaterial(SecretKeySpec key, byte[] associatedData) {
    }

    private CryptoUtil() {
    }

    /**
     * 将口令经 SHA-256 派生为 32 字节 AES-256 密钥。
     *
     * @param passphrase 加密口令
     * @param associatedData 应用指定的 GCM 关联数据，读取历史密文时必须保持一致
     */
    public static synchronized void init(String passphrase, String associatedData) {
        if (passphrase == null || passphrase.isBlank()) {
            throw new IllegalStateException(
                    "敏感字段加密密钥未配置：请设置环境变量 CRYPTO_KEY（或配置项 seiko.security.crypto-key）");
        }
        if (passphrase.trim().length() < 32) {
            throw new IllegalStateException("CRYPTO_KEY 必须至少为 32 个字符，请使用随机生成的密钥");
        }
        if (associatedData == null || associatedData.isBlank()) {
            throw new IllegalArgumentException("敏感字段加密关联数据不能为空");
        }
        byte[] digest;
        try {
            digest = MessageDigest.getInstance("SHA-256").digest(passphrase.trim().getBytes(StandardCharsets.UTF_8));
        } catch (GeneralSecurityException e) {
            throw new IllegalStateException("SHA-256 算法不可用", e);
        }
        keyMaterial = new KeyMaterial(new SecretKeySpec(digest, "AES"), associatedData.getBytes(StandardCharsets.UTF_8));
    }

    /**
     * 加密敏感字段，返回 Base64(nonce + 密文 + GCM 认证标签)
     *
     * @param plaintext 明文
     * @return 密文，输入为空时原样返回
     */
    public static String encrypt(String plaintext) {
        if (plaintext == null || plaintext.isEmpty()) {
            return plaintext;
        }
        try {
            byte[] nonce = new byte[NONCE_BYTES];
            SECURE_RANDOM.nextBytes(nonce);
            Cipher cipher = newCipher(Cipher.ENCRYPT_MODE, nonce);
            byte[] ciphertext = cipher.doFinal(plaintext.getBytes(StandardCharsets.UTF_8));
            byte[] combined = new byte[NONCE_BYTES + ciphertext.length];
            System.arraycopy(nonce, 0, combined, 0, NONCE_BYTES);
            System.arraycopy(ciphertext, 0, combined, NONCE_BYTES, ciphertext.length);
            return Base64.getEncoder().encodeToString(combined);
        } catch (GeneralSecurityException e) {
            throw new IllegalStateException("敏感字段加密失败", e);
        }
    }

    /**
     * 解密敏感字段
     *
     * @param ciphertext Base64(nonce + 密文 + GCM 认证标签)
     * @return 明文，输入为空时原样返回
     */
    public static String decrypt(String ciphertext) {
        if (ciphertext == null || ciphertext.isEmpty()) {
            return ciphertext;
        }
        try {
            byte[] combined = Base64.getDecoder().decode(ciphertext);
            if (combined.length <= NONCE_BYTES) {
                throw new IllegalStateException("敏感字段密文格式非法");
            }
            Cipher cipher = newCipher(Cipher.DECRYPT_MODE, combined);
            return new String(cipher.doFinal(combined, NONCE_BYTES, combined.length - NONCE_BYTES),
                    StandardCharsets.UTF_8);
        } catch (GeneralSecurityException | IllegalArgumentException e) {
            throw new IllegalStateException("敏感字段解密失败（若为升级前的明文数据，请重新保存授权信息）", e);
        }
    }

    private static Cipher newCipher(int mode, byte[] noncePrefix) throws GeneralSecurityException {
        KeyMaterial current = keyMaterial;
        if (current == null) {
            throw new IllegalStateException("敏感字段加密密钥未初始化");
        }
        Cipher cipher = Cipher.getInstance(ALGORITHM);
        cipher.init(mode, current.key(), new GCMParameterSpec(GCM_TAG_BITS, noncePrefix, 0, NONCE_BYTES));
        cipher.updateAAD(current.associatedData());
        return cipher;
    }
}
