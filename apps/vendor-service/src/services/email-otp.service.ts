import {
  Injectable,
  BadRequestException,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ConfigService } from '@nestjs/config';
import { EmailOtpVerification } from '../entities/email-otp-verification.entity';
import { Vendor } from '../entities/vendor.entity';
import { EmailService } from '../../../../common/src/services/email.service';

@Injectable()
export class EmailOtpService {
  private readonly OTP_EXPIRY_MINUTES = 10;
  private readonly TEST_OTP = '123456';

  constructor(
    @InjectRepository(EmailOtpVerification)
    private emailOtpRepository: Repository<EmailOtpVerification>,
    @InjectRepository(Vendor)
    private vendorRepository: Repository<Vendor>,
    private emailService: EmailService,
    private configService: ConfigService,
  ) {}

  async sendOtp(email: string): Promise<{ expiresIn: number }> {
    // Check if there's a recent unverified OTP
    const recentOtp = await this.emailOtpRepository.findOne({
      where: { email, verified: false },
      order: { createdAt: 'DESC' },
    });

    if (recentOtp) {
      const timeDiffMs = Date.now() - recentOtp.createdAt.getTime();
      const timeDiffSeconds = Math.floor(timeDiffMs / 1000);

      if (timeDiffSeconds < 30) {
        throw new BadRequestException(
          'Please wait 30 seconds before requesting another OTP',
        );
      }
    }

    const otp = this.generateOtp();
    const expiresAt = new Date(
      Date.now() + this.OTP_EXPIRY_MINUTES * 60 * 1000,
    );

    const otpRecord = this.emailOtpRepository.create({
      email,
      otp,
      expiresAt,
      verified: false,
    });

    await this.emailOtpRepository.save(otpRecord);

    // Send email
    await this.emailService.sendOtpEmail(email, otp);

    return { expiresIn: this.OTP_EXPIRY_MINUTES * 60 };
  }

  async verifyOtp(
    email: string,
    otp: string,
    keycloakUserId: string,
  ): Promise<boolean> {
    // Allow test OTP in development
    const isDevEnvironment =
      this.configService.get<string>('app.environment') === 'development';
    if (isDevEnvironment && otp === this.TEST_OTP) {
      // Update vendor emailIsVerified even for test OTP
      await this.updateVendorEmailVerification(keycloakUserId, email);
      return true;
    }

    // Find the most recent unverified OTP for this email
    const otpRecord = await this.emailOtpRepository.findOne({
      where: { email, verified: false },
      order: { createdAt: 'DESC' },
    });

    if (!otpRecord) {
      throw new NotFoundException('No OTP found for this email');
    }

    // Check if OTP has expired
    if (new Date() > otpRecord.expiresAt) {
      throw new BadRequestException(
        'OTP has expired. Please request a new one.',
      );
    }

    // Check if OTP matches
    if (otpRecord.otp !== otp) {
      throw new BadRequestException('Invalid OTP');
    }

    // Mark as verified
    otpRecord.verified = true;
    await this.emailOtpRepository.save(otpRecord);

    // Update vendor emailIsVerified
    await this.updateVendorEmailVerification(keycloakUserId, email);

    return true;
  }

  private async updateVendorEmailVerification(
    keycloakUserId: string,
    email: string,
  ): Promise<void> {
    const vendor = await this.vendorRepository.findOne({
      where: { keycloakUserId },
    });

    if (!vendor) {
      throw new NotFoundException('Vendor not found');
    }

    vendor.emailIsVerified = true;
    vendor.email = email;
    await this.vendorRepository.save(vendor);
  }

  private generateOtp(): string {
    return Math.floor(100000 + Math.random() * 900000).toString();
  }
}
