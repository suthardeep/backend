import { Injectable, Logger } from '@nestjs/common';

@Injectable()
export class EmailService {
  private readonly logger = new Logger(EmailService.name);

  async sendOtpEmail(email: string, otp: string): Promise<void> {
    // Mock email sending - just log for development
    this.logger.log(`[MOCK] Email OTP sent to ${email}: ${otp}`);
    this.logger.log(`[MOCK] OTP will expire in 10 minutes`);
  }
}
