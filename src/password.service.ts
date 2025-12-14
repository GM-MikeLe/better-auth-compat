import { randomBytes } from "crypto";

/**
 * Better Auth Compatible Password Service
 *
 * Framework-agnostic password hashing service that uses the exact same
 * algorithm as Better Auth for compatibility.
 *
 * Features:
 * - Uses @noble/hashes/scrypt (NOT Node.js crypto.scrypt)
 * - Specific scrypt parameters: N=16384, r=16, p=1, dkLen=64
 * - NFKC Unicode normalization
 * - 16-byte random salt, hex-encoded
 * - Format: "salt:hash" (both hex-encoded)
 * - Constant-time comparison for security
 */

const SCRYPT_PARAMS = {
  N: 16384, // CPU/memory cost (2^14)
  r: 16, // Block size
  p: 1, // Parallelization
  dkLen: 64, // Key length in bytes
  maxmem: 128 * 16384 * 16 * 2, // 67,108,864 bytes (64 MB memory limit)
};

/**
 * Helper function to dynamically import ESM modules
 * Works in both CommonJS and ESM environments
 */
async function dynamicImport(module: string): Promise<any> {
  // Use native import() which works in both CommonJS and ESM
  // In CommonJS, this will use Node's native dynamic import
  // In ESM, this is the standard import() syntax
  return await import(module);
}

/**
 * Password validation result
 */
export interface PasswordValidationResult {
  isValid: boolean;
  errors: string[];
}

/**
 * Better Auth Compatible Password Service
 *
 * This service provides password hashing and verification that is 100% compatible
 * with Better Auth's password hashing implementation.
 */
export class PasswordService {
  /**
   * Hash a password using Better Auth's exact scrypt implementation
   *
   * @param password - Plain text password to hash
   * @returns Promise<string> - Hashed password in format "salt:hash"
   */
  async hashPassword(password: string): Promise<string> {
    // Dynamic import for ES modules using helper to bypass TypeScript transformation
    const { scrypt } = await dynamicImport("@noble/hashes/scrypt.js");
    const { bytesToHex } = await dynamicImport("@noble/hashes/utils.js");

    // Generate 16-byte random salt
    const saltBytes = randomBytes(16);
    const salt = bytesToHex(saltBytes);

    // Normalize password (important for Unicode compatibility)
    const normalizedPassword = password.normalize("NFKC");

    // Generate scrypt hash using Better Auth's exact parameters
    const key = scrypt(normalizedPassword, salt, SCRYPT_PARAMS);

    // Return format: "salt:hash" (both hex-encoded)
    return `${salt}:${bytesToHex(key)}`;
  }

  /**
   * Verify a password against a Better Auth hash
   *
   * @param password - Plain text password to verify
   * @param hash - Stored hash in format "salt:hash"
   * @returns Promise<boolean> - True if password matches, false otherwise
   */
  async verifyPassword(password: string, hash: string): Promise<boolean> {
    try {
      // Dynamic import for ES modules using helper to bypass TypeScript transformation
      const { scrypt } = await dynamicImport("@noble/hashes/scrypt.js");
      const { hexToBytes } = await dynamicImport("@noble/hashes/utils.js");

      const [salt, storedKey] = hash.split(":");

      if (!salt || !storedKey) {
        return false;
      }

      // Normalize password (must match hashing process)
      const normalizedPassword = password.normalize("NFKC");

      // Regenerate key with same salt and parameters
      const key = scrypt(normalizedPassword, salt, SCRYPT_PARAMS);

      // Constant-time comparison (prevents timing attacks)
      return this.constantTimeEqual(key, hexToBytes(storedKey));
    } catch (error) {
      // Return false on error without exposing details
      // Library should not log errors to avoid side effects
      return false;
    }
  }

  /**
   * Constant-time comparison to prevent timing attacks
   *
   * @param a - First byte array
   * @param b - Second byte array
   * @returns boolean - True if arrays are equal, false otherwise
   */
  private constantTimeEqual(a: Uint8Array, b: Uint8Array): boolean {
    if (a.length !== b.length) {
      return false;
    }

    let c = 0;
    for (let i = 0; i < a.length; i++) {
      c |= a[i] ^ b[i];
    }
    return c === 0;
  }

  /**
   * Validate password strength (optional utility method)
   *
   * @param password - Password to validate
   * @returns PasswordValidationResult - Validation result with isValid and errors
   */
  validatePasswordStrength(password: string): PasswordValidationResult {
    const errors: string[] = [];

    if (password.length < 8) {
      errors.push("Password must be at least 8 characters long");
    }

    if (!/[A-Z]/.test(password)) {
      errors.push("Password must contain at least one uppercase letter");
    }

    if (!/[a-z]/.test(password)) {
      errors.push("Password must contain at least one lowercase letter");
    }

    if (!/\d/.test(password)) {
      errors.push("Password must contain at least one number");
    }

    if (!/[!@#$%^&*(),.?":{}|<>]/.test(password)) {
      errors.push("Password must contain at least one special character");
    }

    return {
      isValid: errors.length === 0,
      errors,
    };
  }
}
