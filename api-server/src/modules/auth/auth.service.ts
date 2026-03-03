import {
  Injectable,
  UnauthorizedException,
  ConflictException,
  BadRequestException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import * as bcrypt from 'bcrypt';
import { v4 as uuidv4 } from 'uuid';
import { UsersService } from '../users/users.service';
import { UserRole, UserStatus } from '../users/entities';
import { RegisterDto, LoginDto } from './dto';
import { VerificationService } from '../verification/services/verification.service';

const resetTokens = new Map<string, { userId: string; expiresAt: Date }>();

@Injectable()
export class AuthService {
  constructor(
    private usersService: UsersService,
    private jwtService: JwtService,
    private configService: ConfigService,
    private verificationService: VerificationService,
  ) {}

  async register(registerDto: RegisterDto) {
    const { email, phone, password, role, ...profileData } = registerDto as any;

    const existingUser = await this.usersService.findByEmail(email);
    if (existingUser) {
      throw new ConflictException('Email already registered');
    }

    if (phone) {
      const existingPhone = await this.usersService.findByPhone(phone);
      if (existingPhone) {
        throw new ConflictException('Phone already registered');
      }
    }

    const user = await this.usersService.createUser(
      email,
      phone || null,
      password,
      role || UserRole.CONSUMER,
    );

    // 創建用戶驗證記錄
    const verificationData: any = {
      realName: profileData.name,
      idNumber: profileData.idNumber,
      taxId: profileData.taxId,
      companyName: profileData.companyName,
      companyAddress: profileData.address,
      companyPhone: profileData.contactPerson,
    };

    if (profileData.birthDate) {
      verificationData.birthDate = new Date(profileData.birthDate);
    }

    try {
      await this.verificationService.createUserVerification(
        user.id,
        verificationData,
      );
    } catch (error) {
      // 如果創建驗證記錄失敗，刪除已創建的用戶
      await this.usersService.delete(user.id);
      throw error;
    }

    // 創建供應商公司資料（如果是供應商）
    if (role === UserRole.SUPPLIER) {
      await this.usersService.createSupplierProfile(user.id, profileData);

      const companyInfoData: any = {
        companyType: profileData.companyType,
        businessScope: profileData.businessScope,
        establishmentDate: profileData.establishmentDate
          ? new Date(profileData.establishmentDate)
          : new Date(),
        capitalAmount: profileData.capitalAmount || 0,
        employeeCount: profileData.employeeCount || 0,
        bankName: profileData.bankName,
        bankAccountNumber: profileData.bankAccountNumber,
        bankAccountHolder: profileData.bankAccountHolder,
        contactPerson: profileData.contactPerson,
        contactEmail: profileData.contactEmail || email,
        contactPhone: profileData.companyPhone || phone,
        website: profileData.website,
      };

      try {
        await this.verificationService.createSupplierCompanyInfo(
          user.id,
          companyInfoData,
        );
      } catch (error) {
        console.error('創建供應商公司資料失敗:', error);
        // 繼續執行，不影響用戶註冊
      }
    } else if (role === UserRole.LEADER) {
      await this.usersService.createLeaderProfile(user.id, profileData);
    } else if (role === UserRole.CONSUMER) {
      await this.usersService.createConsumerProfile(user.id, profileData);
    }

    const tokens = await this.generateTokens(user.id, user.email, user.role);
    return {
      user: {
        id: user.id,
        email: user.email,
        phone: user.phone,
        role: user.role,
        status: user.status,
      },
      ...tokens,
    };
  }

  async login(loginDto: LoginDto) {
    const { email, password } = loginDto;
    const user = await this.usersService.findByEmail(email);

    if (!user) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const isPasswordValid = await bcrypt.compare(password, user.passwordHash);
    if (!isPasswordValid) {
      throw new UnauthorizedException('Invalid credentials');
    }

    if (user.status === UserStatus.SUSPENDED) {
      throw new UnauthorizedException('Account suspended');
    }

    const tokens = await this.generateTokens(user.id, user.email, user.role);
    return {
      user: {
        id: user.id,
        email: user.email,
        phone: user.phone,
        role: user.role,
        status: user.status,
      },
      ...tokens,
    };
  }

  async refreshTokens(userId: string, email: string, role: string) {
    return this.generateTokens(userId, email, role as UserRole);
  }

  private async generateTokens(userId: string, email: string, role: UserRole) {
    const payload = { sub: userId, email: email || '', role };

    const jwtSecret = this.configService.get<string>('jwt.secret');
    const jwtRefreshSecret =
      this.configService.get<string>('jwt.refreshSecret');

    if (!jwtSecret || !jwtRefreshSecret) {
      throw new Error(
        'JWT secrets must be configured in environment variables',
      );
    }

    return {
      accessToken: this.jwtService.sign(payload, {
        secret: jwtSecret,
        expiresIn: '7d',
      }),
      refreshToken: this.jwtService.sign(payload, {
        secret: jwtRefreshSecret,
        expiresIn: '30d',
      }),
    };
  }

  async validateUser(userId: string) {
    return this.usersService.findById(userId);
  }

  async forgotPassword(email: string) {
    const user = await this.usersService.findByEmail(email);
    if (!user) {
      return { message: 'If the email exists, a reset link will be sent' };
    }

    const resetToken = uuidv4();
    const expiresAt = new Date(Date.now() + 15 * 60 * 1000);
    resetTokens.set(resetToken, { userId: user.id, expiresAt });

    console.log(`Password reset token for ${email}: ${resetToken}`);

    return {
      message: 'If the email exists, a reset link will be sent',
      token: resetToken,
    };
  }

  async resetPassword(token: string, newPassword: string) {
    const tokenData = resetTokens.get(token);

    if (!tokenData) {
      throw new BadRequestException('Invalid or expired token');
    }

    if (new Date() > tokenData.expiresAt) {
      resetTokens.delete(token);
      throw new BadRequestException('Token expired');
    }

    const user = await this.usersService.findById(tokenData.userId);
    if (!user) {
      throw new BadRequestException('User not found');
    }

    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(newPassword, salt);

    await this.usersService.updatePassword(user.id, passwordHash);
    resetTokens.delete(token);

    return { message: 'Password reset successful' };
  }

  async changePassword(
    userId: string,
    oldPassword: string,
    newPassword: string,
  ) {
    const user = await this.usersService.findById(userId);
    if (!user) {
      throw new UnauthorizedException('User not found');
    }

    const isPasswordValid = await bcrypt.compare(
      oldPassword,
      user.passwordHash,
    );
    if (!isPasswordValid) {
      throw new UnauthorizedException('Current password is incorrect');
    }

    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(newPassword, salt);

    await this.usersService.updatePassword(user.id, passwordHash);

    return { message: 'Password changed successfully' };
  }
}
