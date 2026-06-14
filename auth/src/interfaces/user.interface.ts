import { User } from "@prisma/client";
import { SafeUser, UserWithRoles, PaginationOptions } from "../types";

// ============================================
// USER REPOSITORY INTERFACE
// ============================================
export interface IUserRepository {
  findById(id: string): Promise<User | null>;
  findByIdWithRoles(id: string): Promise<UserWithRoles | null>;
  findByEmail(email: string): Promise<User | null>;
  findByEmailWithRoles(email: string): Promise<UserWithRoles | null>;
  create(data: CreateUserData): Promise<User>;
  update(id: string, data: UpdateUserData): Promise<User>;
  delete(id: string): Promise<void>;
  findMany(options?: PaginationOptions): Promise<User[]>;
  count(): Promise<number>;
  incrementFailedLoginAttempts(id: string): Promise<User>;
  resetFailedLoginAttempts(id: string): Promise<User>;
  lockAccount(id: string, reason: string): Promise<User>;
  unlockAccount(id: string): Promise<User>;
  updateLastLogin(id: string, ipAddress: string): Promise<User>;
  updatePassword(id: string, passwordHash: string): Promise<User>;
  verifyEmail(id: string): Promise<User>;
}

// ============================================
// USER SERVICE INTERFACE
// ============================================
export interface IUserService {
  getUserById(id: string): Promise<SafeUser | null>;
  getUserByEmail(email: string): Promise<SafeUser | null>;
  createUser(data: CreateUserData): Promise<SafeUser>;
  updateUser(id: string, data: UpdateUserData): Promise<SafeUser>;
  deleteUser(id: string): Promise<void>;
  changePassword(
    id: string,
    currentPassword: string,
    newPassword: string,
  ): Promise<void>;
  verifyEmail(id: string): Promise<void>;
}

// ============================================
// DATA TRANSFER OBJECTS
// ============================================
export interface CreateUserData {
  email: string;
  passwordHash?: string;
  firstName?: string;
  lastName?: string;
  isEmailVerified?: boolean;
}

export interface UpdateUserData {
  email?: string;
  firstName?: string;
  lastName?: string;
  isEmailVerified?: boolean;
  isActive?: boolean;
}

export interface UserProfile {
  id: string;
  email: string;
  firstName: string | null;
  lastName: string | null;
  isEmailVerified: boolean;
  createdAt: Date;
  roles: string[];
}

export interface UserCredentials {
  email: string;
  password: string;
}

export interface UserRegistration {
  email: string;
  password: string;
  firstName?: string;
  lastName?: string;
}
