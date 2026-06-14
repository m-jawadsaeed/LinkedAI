import nodemailer from "nodemailer";
import { config } from "../config";
import { logger } from "../utils/logger";
import { EmailError } from "../errors";

// ============================================
// EMAIL SERVICE
// ============================================
export class EmailService {
  private transporter: nodemailer.Transporter;

  constructor() {
    this.transporter = nodemailer.createTransport({
      host: config.smtp.host,
      port: config.smtp.port,
      secure: config.smtp.port === 465,
      auth: {
        user: config.smtp.user,
        pass: config.smtp.password,
      },
    });
  }

  // ----------------------------------------
  // SEND EMAIL
  // ----------------------------------------
  private async sendEmail(
    to: string,
    subject: string,
    html: string,
    text?: string,
  ): Promise<void> {
    try {
      await this.transporter.sendMail({
        from: config.smtp.from,
        to,
        subject,
        html,
        text: text || html.replace(/<[^>]*>/g, ""),
      });
      logger.info("Email sent successfully", { to, subject });
    } catch (error) {
      logger.error("Failed to send email", { to, subject, error });
      throw new EmailError(`Failed to send email to ${to}`);
    }
  }

  // ----------------------------------------
  // VERIFICATION EMAIL
  // ----------------------------------------
  async sendVerificationEmail(email: string, token: string): Promise<void> {
    const verificationUrl = `${config.frontendUrl}/verify-email?token=${token}`;

    const html = `
      <!DOCTYPE html>
      <html>
        <head>
          <style>
            body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
            .container { max-width: 600px; margin: 0 auto; padding: 20px; }
            .button { 
              display: inline-block; 
              padding: 12px 24px; 
              background-color: #4F46E5; 
              color: white; 
              text-decoration: none; 
              border-radius: 6px; 
              margin: 20px 0;
            }
            .footer { margin-top: 30px; font-size: 12px; color: #666; }
          </style>
        </head>
        <body>
          <div class="container">
            <h2>Verify Your Email Address</h2>
            <p>Thank you for signing up! Please click the button below to verify your email address.</p>
            <a href="${verificationUrl}" class="button">Verify Email</a>
            <p>If you didn't create an account, you can safely ignore this email.</p>
            <p>This link will expire in 24 hours.</p>
            <div class="footer">
              <p>If the button doesn't work, copy and paste this URL into your browser:</p>
              <p>${verificationUrl}</p>
            </div>
          </div>
        </body>
      </html>
    `;

    await this.sendEmail(email, "Verify Your Email Address", html);
  }

  // ----------------------------------------
  // PASSWORD RESET EMAIL
  // ----------------------------------------
  async sendPasswordResetEmail(email: string, token: string): Promise<void> {
    const resetUrl = `${config.frontendUrl}/reset-password?token=${token}`;

    const html = `
      <!DOCTYPE html>
      <html>
        <head>
          <style>
            body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
            .container { max-width: 600px; margin: 0 auto; padding: 20px; }
            .button { 
              display: inline-block; 
              padding: 12px 24px; 
              background-color: #4F46E5; 
              color: white; 
              text-decoration: none; 
              border-radius: 6px; 
              margin: 20px 0;
            }
            .warning { color: #dc2626; margin-top: 20px; }
            .footer { margin-top: 30px; font-size: 12px; color: #666; }
          </style>
        </head>
        <body>
          <div class="container">
            <h2>Reset Your Password</h2>
            <p>We received a request to reset your password. Click the button below to set a new password.</p>
            <a href="${resetUrl}" class="button">Reset Password</a>
            <p class="warning">If you didn't request a password reset, please ignore this email or contact support if you have concerns.</p>
            <p>This link will expire in 1 hour.</p>
            <div class="footer">
              <p>If the button doesn't work, copy and paste this URL into your browser:</p>
              <p>${resetUrl}</p>
            </div>
          </div>
        </body>
      </html>
    `;

    await this.sendEmail(email, "Reset Your Password", html);
  }

  // ----------------------------------------
  // PASSWORD CHANGED NOTIFICATION
  // ----------------------------------------
  async sendPasswordChangedEmail(email: string): Promise<void> {
    const html = `
      <!DOCTYPE html>
      <html>
        <head>
          <style>
            body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
            .container { max-width: 600px; margin: 0 auto; padding: 20px; }
            .warning { color: #dc2626; margin-top: 20px; }
          </style>
        </head>
        <body>
          <div class="container">
            <h2>Password Changed</h2>
            <p>Your password was successfully changed.</p>
            <p>If you made this change, you can safely ignore this email.</p>
            <p class="warning">If you didn't make this change, please contact support immediately and reset your password.</p>
            <p>Time: ${new Date().toISOString()}</p>
          </div>
        </body>
      </html>
    `;

    await this.sendEmail(email, "Your Password Was Changed", html);
  }

  // ----------------------------------------
  // ACCOUNT LOCKED NOTIFICATION
  // ----------------------------------------
  async sendAccountLockedEmail(email: string, reason: string): Promise<void> {
    const html = `
      <!DOCTYPE html>
      <html>
        <head>
          <style>
            body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
            .container { max-width: 600px; margin: 0 auto; padding: 20px; }
            .warning { color: #dc2626; margin-top: 20px; }
          </style>
        </head>
        <body>
          <div class="container">
            <h2>Account Locked</h2>
            <p>Your account has been temporarily locked due to: ${reason}</p>
            <p>This is a security measure to protect your account.</p>
            <p>Please contact support if you need assistance unlocking your account.</p>
          </div>
        </body>
      </html>
    `;

    await this.sendEmail(email, "Your Account Has Been Locked", html);
  }

  // ----------------------------------------
  // VERIFY CONNECTION
  // ----------------------------------------
  async verifyConnection(): Promise<boolean> {
    try {
      await this.transporter.verify();
      logger.info("Email service connection verified");
      return true;
    } catch (error) {
      logger.error("Email service connection failed", { error });
      return false;
    }
  }
}

export default EmailService;
