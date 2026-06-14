import { OAuth2Client } from "google-auth-library";
import { User } from "@prisma/client";
import { prisma } from "../config/database";
import { config } from "../config";
import { OAuthRepository } from "../repositories/oauth.repository";
// import { RoleRepository } from "../repositories/role.repository";
import { OAuthUserInfo } from "../types";
import { GoogleUserInfo, LinkedAccount } from "../interfaces/auth.interface";
import { OAuthError, OAuthAccountLinkedError } from "../errors";
import { OAUTH_PROVIDERS, ROLES } from "../contants/index";
import { logger } from "../utils/logger";

// ============================================
// OAUTH SERVICE
// ============================================
export class OAuthService {
  private oauthRepository: OAuthRepository;
  // private roleRepository: RoleRepository;
  private googleClient: OAuth2Client;

  constructor() {
    this.oauthRepository = new OAuthRepository();
    // this.roleRepository = new RoleRepository();
    this.googleClient = new OAuth2Client(config.google.clientId);
  }

  // ----------------------------------------
  // GOOGLE AUTH
  // ----------------------------------------
  async verifyGoogleToken(idToken: string): Promise<OAuthUserInfo> {
    try {
      const ticket = await this.googleClient.verifyIdToken({
        idToken,
        audience: config.google.clientId,
      });

      const payload = ticket.getPayload();
      if (!payload) {
        throw new OAuthError("Invalid Google token payload");
      }

      const googleUser: GoogleUserInfo = {
        sub: payload.sub,
        email: payload.email || "",
        email_verified: payload.email_verified || false,
        name: payload.name,
        given_name: payload.given_name,
        family_name: payload.family_name,
        picture: payload.picture,
      };

      return {
        provider: OAUTH_PROVIDERS.GOOGLE,
        providerId: googleUser.sub,
        email: googleUser.email,
        firstName: googleUser.given_name,
        lastName: googleUser.family_name,
        emailVerified: googleUser.email_verified,
      };
    } catch (error) {
      logger.error("Google token verification failed", { error });
      throw new OAuthError("Failed to verify Google token");
    }
  }

  async handleGoogleAuth(
    idToken: string,
  ): Promise<{ user: User; isNewUser: boolean }> {
    const userInfo = await this.verifyGoogleToken(idToken);

    // Check if OAuth account exists
    const existingOAuth =
      await this.oauthRepository.findByProviderAndProviderIdWithUser(
        userInfo.provider,
        userInfo.providerId,
      );

    if (existingOAuth) {
      // Existing user - return them
      return { user: existingOAuth.user, isNewUser: false };
    }

    // Check if user exists by email
    const existingUser = await prisma.user.findUnique({
      where: { email: userInfo.email.toLowerCase() },
    });

    if (existingUser) {
      // Link OAuth account to existing user
      await this.oauthRepository.create(existingUser.id, userInfo);

      // Update user info if needed
      if (!existingUser.isEmailVerified && userInfo.emailVerified) {
        await prisma.user.update({
          where: { id: existingUser.id },
          data: { isEmailVerified: true },
        });
      }

      return { user: existingUser, isNewUser: false };
    }

    // Create new user with OAuth
    const newUser = await this.oauthRepository.createUserWithOAuth(
      {
        email: userInfo.email,
        firstName: userInfo.firstName,
        lastName: userInfo.lastName,
        isEmailVerified: userInfo.emailVerified,
      },
      userInfo,
      ROLES.USER,
    );

    return { user: newUser, isNewUser: true };
  }

  // ----------------------------------------
  // ACCOUNT LINKING
  // ----------------------------------------
  async linkOAuthAccount(userId: string, idToken: string): Promise<void> {
    const userInfo = await this.verifyGoogleToken(idToken);

    // Check if this OAuth account is already linked to another user
    const existingOAuth =
      await this.oauthRepository.findByProviderAndProviderId(
        userInfo.provider,
        userInfo.providerId,
      );

    if (existingOAuth) {
      if (existingOAuth.userId === userId) {
        // Already linked to this user
        return;
      }
      throw new OAuthAccountLinkedError(
        "This Google account is already linked to another user",
      );
    }

    // Link the account
    await this.oauthRepository.create(userId, userInfo);
  }

  async unlinkOAuthAccount(userId: string, provider: string): Promise<void> {
    // Check if user has a password set (can't unlink if no other auth method)
    const user = await prisma.user.findUnique({
      where: { id: userId },
      include: { oauthAccounts: true },
    });

    if (!user) {
      throw new Error("User not found");
    }

    if (!user.passwordHash && user.oauthAccounts.length <= 1) {
      throw new Error("Cannot unlink the only authentication method");
    }

    await this.oauthRepository.deleteByUserIdAndProvider(userId, provider);
  }

  async getLinkedAccounts(userId: string): Promise<LinkedAccount[]> {
    const accounts = await this.oauthRepository.findByUserId(userId);
    return accounts.map((account) => ({
      provider: account.provider,
      email: account.email,
      linkedAt: account.createdAt,
    }));
  }
}

export default OAuthService;
