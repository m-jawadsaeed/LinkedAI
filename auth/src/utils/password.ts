import bcrypt from "bcrypt";
import crypto from "crypto";
import { config } from "../config/index";
import { SECURITY } from "../contants/index";

// ============================================
// PASSWORD HASHING
// ============================================
export async function hashPassword(password: string): Promise<string> {
  const rounds = config.security.bcryptRounds || SECURITY.SALT_ROUNDS;
  return bcrypt.hash(password, rounds);
}

export async function verifyPassword(
  password: string,
  hash: string,
): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

// ============================================
// PASSWORD VALIDATION
// ============================================
interface PasswordValidationResult {
  isValid: boolean;
  errors: string[];
}

export function validatePasswordStrength(
  password: string,
): PasswordValidationResult {
  const errors: string[] = [];

  if (password.length < SECURITY.PASSWORD_MIN_LENGTH) {
    errors.push(
      `Password must be at least ${SECURITY.PASSWORD_MIN_LENGTH} characters long`,
    );
  }

  if (password.length > SECURITY.PASSWORD_MAX_LENGTH) {
    errors.push(
      `Password must be less than ${SECURITY.PASSWORD_MAX_LENGTH} characters`,
    );
  }

  if (!/[a-z]/.test(password)) {
    errors.push("Password must contain at least one lowercase letter");
  }

  if (!/[A-Z]/.test(password)) {
    errors.push("Password must contain at least one uppercase letter");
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

// ============================================
// TOKEN GENERATION
// ============================================
export function generateSecureToken(
  bytes: number = SECURITY.TOKEN_BYTES,
): string {
  return crypto.randomBytes(bytes).toString("hex");
}

export function generateTokenHash(token: string): string {
  return crypto.createHash("sha256").update(token).digest("hex");
}

export function generateNanoId(size: number = 21): string {
  const alphabet =
    "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz";
  let id = "";
  const randomBytes = crypto.randomBytes(size);
  for (let i = 0; i < size; i++) {
    id += alphabet[randomBytes[i] % alphabet.length];
  }
  return id;
}

// ============================================
// UUID GENERATION
// ============================================
export function generateUUID(): string {
  return crypto.randomUUID();
}

// ============================================
// TIME-SAFE COMPARISON
// ============================================
export function timingSafeEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);

  if (bufA.length !== bufB.length) {
    return false;
  }

  return crypto.timingSafeEqual(bufA, bufB);
}

export default {
  hashPassword,
  verifyPassword,
  validatePasswordStrength,
  generateSecureToken,
  generateTokenHash,
  generateNanoId,
  generateUUID,
  timingSafeEqual,
};
