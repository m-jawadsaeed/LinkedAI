import { OAuthAccount, User } from "@prisma/client";
import { prisma, TransactionClient } from "../config/database";
import { OAuthUserInfo } from "../types";

// ============================================
// OAUTH REPOSITORY
// ============================================
export class OAuthRepository {
  // ----------------------------------------
  // FIND METHODS
  // ----------------------------------------
  async findByProviderAndProviderId(
    provider: string,
    providerUserId: string,
  ): Promise<OAuthAccount | null> {
    return prisma.oAuthAccount.findUnique({
      where: {
        provider_providerUserId: {
          provider,
          providerUserId,
        },
      },
    });
  }

  async findByProviderAndProviderIdWithUser(
    provider: string,
    providerUserId: string,
  ): Promise<(OAuthAccount & { user: User }) | null> {
    return prisma.oAuthAccount.findUnique({
      where: {
        provider_providerUserId: {
          provider,
          providerUserId,
        },
      },
      include: { user: true },
    });
  }

  async findByUserId(userId: string): Promise<OAuthAccount[]> {
    return prisma.oAuthAccount.findMany({
      where: { userId },
    });
  }

  async findByUserIdAndProvider(
    userId: string,
    provider: string,
  ): Promise<OAuthAccount | null> {
    return prisma.oAuthAccount.findFirst({
      where: { userId, provider },
    });
  }

  // ----------------------------------------
  // CREATE METHODS
  // ----------------------------------------
  async create(
    userId: string,
    userInfo: OAuthUserInfo,
    tokens?: { accessToken?: string; refreshToken?: string; expiresAt?: Date },
  ): Promise<OAuthAccount> {
    return prisma.oAuthAccount.create({
      data: {
        userId,
        provider: userInfo.provider,
        providerUserId: userInfo.providerId,
        email: userInfo.email,
        accessToken: tokens?.accessToken,
        refreshToken: tokens?.refreshToken,
        expiresAt: tokens?.expiresAt,
      },
    });
  }

  async createInTransaction(
    tx: TransactionClient,
    userId: string,
    userInfo: OAuthUserInfo,
    tokens?: { accessToken?: string; refreshToken?: string; expiresAt?: Date },
  ): Promise<OAuthAccount> {
    return tx.oAuthAccount.create({
      data: {
        userId,
        provider: userInfo.provider,
        providerUserId: userInfo.providerId,
        email: userInfo.email,
        accessToken: tokens?.accessToken,
        refreshToken: tokens?.refreshToken,
        expiresAt: tokens?.expiresAt,
      },
    });
  }

  // ----------------------------------------
  // CREATE USER WITH OAUTH
  // ----------------------------------------
  async createUserWithOAuth(
    userData: {
      email: string;
      firstName?: string;
      lastName?: string;
      isEmailVerified?: boolean;
    },
    oauthInfo: OAuthUserInfo,
    roleName: string = "USER",
  ): Promise<User> {
    return prisma.$transaction(async (tx) => {
      // Create user
      const user = await tx.user.create({
        data: {
          email: userData.email.toLowerCase(),
          firstName: userData.firstName,
          lastName: userData.lastName,
          isEmailVerified: userData.isEmailVerified ?? true,
        },
      });

      // Create OAuth account
      await tx.oAuthAccount.create({
        data: {
          userId: user.id,
          provider: oauthInfo.provider,
          providerUserId: oauthInfo.providerId,
          email: oauthInfo.email,
        },
      });

      // Assign role
      const role = await tx.role.findUnique({
        where: { name: roleName },
      });

      if (role) {
        await tx.userRole.create({
          data: {
            userId: user.id,
            roleId: role.id,
          },
        });
      }

      return user;
    });
  }

  // ----------------------------------------
  // UPDATE METHODS
  // ----------------------------------------
  async update(
    id: string,
    data: {
      accessToken?: string;
      refreshToken?: string;
      expiresAt?: Date;
      email?: string;
    },
  ): Promise<OAuthAccount> {
    return prisma.oAuthAccount.update({
      where: { id },
      data,
    });
  }

  async updateTokens(
    provider: string,
    providerUserId: string,
    tokens: { accessToken?: string; refreshToken?: string; expiresAt?: Date },
  ): Promise<OAuthAccount> {
    return prisma.oAuthAccount.update({
      where: {
        provider_providerUserId: {
          provider,
          providerUserId,
        },
      },
      data: {
        accessToken: tokens.accessToken,
        refreshToken: tokens.refreshToken,
        expiresAt: tokens.expiresAt,
      },
    });
  }

  // ----------------------------------------
  // DELETE METHODS
  // ----------------------------------------
  async delete(id: string): Promise<void> {
    await prisma.oAuthAccount.delete({
      where: { id },
    });
  }

  async deleteByUserIdAndProvider(
    userId: string,
    provider: string,
  ): Promise<void> {
    await prisma.oAuthAccount.deleteMany({
      where: { userId, provider },
    });
  }
}

export default OAuthRepository;
