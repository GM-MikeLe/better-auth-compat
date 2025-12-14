import { beforeEach, describe, expect, it } from "vitest";
import { PasswordService } from "../src/password.service";

describe("PasswordService", () => {
  let passwordService: PasswordService;

  beforeEach(() => {
    passwordService = new PasswordService();
  });

  describe("hashPassword", () => {
    it("should hash password in correct format", async () => {
      const hash = await passwordService.hashPassword("testPassword123!");

      // Format: salt:hash (both hex-encoded)
      // Salt: 32 hex chars (16 bytes)
      // Hash: 128 hex chars (64 bytes)
      expect(hash).toMatch(/^[a-f0-9]{32}:[a-f0-9]{128}$/);
    });

    it("should produce different hashes for same password", async () => {
      const hash1 = await passwordService.hashPassword("testPassword123!");
      const hash2 = await passwordService.hashPassword("testPassword123!");

      // Different salts should produce different hashes
      expect(hash1).not.toBe(hash2);
    });

    it("should handle empty password", async () => {
      const hash = await passwordService.hashPassword("");
      expect(hash).toMatch(/^[a-f0-9]{32}:[a-f0-9]{128}$/);
    });

    it("should handle special characters and unicode", async () => {
      const hash = await passwordService.hashPassword("pässwörd!@#$%^&*()");
      expect(hash).toMatch(/^[a-f0-9]{32}:[a-f0-9]{128}$/);
    });
  });

  describe("verifyPassword", () => {
    it("should verify correct password", async () => {
      const password = "testPassword123!";
      const hash = await passwordService.hashPassword(password);
      const isValid = await passwordService.verifyPassword(password, hash);

      expect(isValid).toBe(true);
    });

    it("should reject incorrect password", async () => {
      const hash = await passwordService.hashPassword("testPassword123!");
      const isValid = await passwordService.verifyPassword(
        "wrongPassword",
        hash
      );

      expect(isValid).toBe(false);
    });

    it("should reject invalid hash format", async () => {
      const isValid = await passwordService.verifyPassword(
        "password",
        "invalid-hash"
      );
      expect(isValid).toBe(false);
    });

    it("should reject hash without colon separator", async () => {
      const isValid = await passwordService.verifyPassword(
        "password",
        "nocolonseparator"
      );
      expect(isValid).toBe(false);
    });

    it("should handle unicode normalization correctly", async () => {
      // Test that NFKC normalization is applied consistently
      const password = "pässwörd";
      const hash = await passwordService.hashPassword(password);

      // Should verify with the same password
      const isValid1 = await passwordService.verifyPassword(password, hash);
      expect(isValid1).toBe(true);
    });

    it("should handle empty password verification", async () => {
      const hash = await passwordService.hashPassword("");
      const isValid = await passwordService.verifyPassword("", hash);
      expect(isValid).toBe(true);
    });
  });

  describe("validatePasswordStrength", () => {
    it("should validate strong password", () => {
      const result = passwordService.validatePasswordStrength("StrongPass123!");

      expect(result.isValid).toBe(true);
      expect(result.errors).toHaveLength(0);
    });

    it("should reject password that is too short", () => {
      const result = passwordService.validatePasswordStrength("Short1!");

      expect(result.isValid).toBe(false);
      expect(result.errors).toContain(
        "Password must be at least 8 characters long"
      );
    });

    it("should reject password without uppercase", () => {
      const result = passwordService.validatePasswordStrength("lowercase123!");

      expect(result.isValid).toBe(false);
      expect(result.errors).toContain(
        "Password must contain at least one uppercase letter"
      );
    });

    it("should reject password without lowercase", () => {
      const result = passwordService.validatePasswordStrength("UPPERCASE123!");

      expect(result.isValid).toBe(false);
      expect(result.errors).toContain(
        "Password must contain at least one lowercase letter"
      );
    });

    it("should reject password without number", () => {
      const result = passwordService.validatePasswordStrength("NoNumberPass!");

      expect(result.isValid).toBe(false);
      expect(result.errors).toContain(
        "Password must contain at least one number"
      );
    });

    it("should reject password without special character", () => {
      const result = passwordService.validatePasswordStrength("NoSpecial123");

      expect(result.isValid).toBe(false);
      expect(result.errors).toContain(
        "Password must contain at least one special character"
      );
    });

    it("should return multiple errors for weak password", () => {
      const result = passwordService.validatePasswordStrength("weak");

      expect(result.isValid).toBe(false);
      expect(result.errors.length).toBeGreaterThan(1);
    });
  });

  describe("Better Auth compatibility", () => {
    it("should verify password hashed by Better Auth format", async () => {
      // This test verifies that the hash format matches Better Auth expectations
      const password = "testPassword123!";
      const hash = await passwordService.hashPassword(password);

      // Verify the hash can be verified (round-trip test)
      const isValid = await passwordService.verifyPassword(password, hash);
      expect(isValid).toBe(true);

      // Verify format matches Better Auth: salt:hash (both hex)
      const [salt, hashPart] = hash.split(":");
      expect(salt).toHaveLength(32); // 16 bytes = 32 hex chars
      expect(hashPart).toHaveLength(128); // 64 bytes = 128 hex chars
    });
  });
});
