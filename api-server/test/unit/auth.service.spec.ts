import { Test, TestingModule } from '@nestjs/testing';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { UnauthorizedException, ConflictException } from '@nestjs/common';
import { AuthService } from '../../src/modules/auth/auth.service';
import { UsersService } from '../../src/modules/users/users.service';
import { UserRole } from '../../src/modules/users/entities';
import { RegisterDto, LoginDto } from '../../src/modules/auth/dto';

// Mock UsersService
const mockUsersService = {
  findByEmail: jest.fn(),
  findByPhone: jest.fn(),
  createUser: jest.fn(),
  createSupplierProfile: jest.fn(),
  createLeaderProfile: jest.fn(),
  createConsumerProfile: jest.fn(),
  validateUser: jest.fn(),
};

// Mock JwtService
const mockJwtService = {
  signAsync: jest.fn(),
};

// Mock ConfigService
const mockConfigService = {
  get: jest.fn(),
};

describe('AuthService', () => {
  let service: AuthService;
  let usersService: UsersService;
  let jwtService: JwtService;
  let configService: ConfigService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: UsersService, useValue: mockUsersService },
        { provide: JwtService, useValue: mockJwtService },
        { provide: ConfigService, useValue: mockConfigService },
      ],
    }).compile();

    service = module.get<AuthService>(AuthService);
    usersService = module.get<UsersService>(UsersService);
    jwtService = module.get<JwtService>(JwtService);
    configService = module.get<ConfigService>(ConfigService);

    // Reset all mocks
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('register', () => {
    const registerDto: RegisterDto = {
      email: 'test@example.com',
      password: 'password123',
      name: 'Test User',
      role: UserRole.CONSUMER,
    };

    it('should successfully register a new user', async () => {
      // Mock user not found
      mockUsersService.findByEmail.mockResolvedValue(null);
      mockUsersService.findByPhone.mockResolvedValue(null);

      const mockUser = {
        id: 'user-id',
        email: 'test@example.com',
        role: UserRole.CONSUMER,
      };
      mockUsersService.createUser.mockResolvedValue(mockUser);
      mockUsersService.createConsumerProfile.mockResolvedValue({});

      mockJwtService.signAsync.mockResolvedValue('mock-jwt-token');
      mockConfigService.get.mockReturnValue('mock-secret');

      const result = await service.register(registerDto);

      expect(usersService.findByEmail).toHaveBeenCalledWith('test@example.com');
      expect(usersService.createUser).toHaveBeenCalledWith(
        'test@example.com',
        null,
        'password123',
        UserRole.CONSUMER,
      );
      expect(usersService.createConsumerProfile).toHaveBeenCalled();
      expect(result).toHaveProperty('user');
      expect(result).toHaveProperty('accessToken');
    });

    it('should throw ConflictException if email already exists', async () => {
      mockUsersService.findByEmail.mockResolvedValue({ id: 'existing-user' });

      await expect(service.register(registerDto)).rejects.toThrow(
        ConflictException,
      );
      await expect(service.register(registerDto)).rejects.toThrow(
        'Email already registered',
      );
    });

    it('should throw ConflictException if phone already exists', async () => {
      const registerDtoWithPhone: RegisterDto = {
        ...registerDto,
        phone: '0912345678',
      };

      mockUsersService.findByEmail.mockResolvedValue(null);
      mockUsersService.findByPhone.mockResolvedValue({ id: 'existing-user' });

      await expect(service.register(registerDtoWithPhone)).rejects.toThrow(
        ConflictException,
      );
      await expect(service.register(registerDtoWithPhone)).rejects.toThrow(
        'Phone already registered',
      );
    });
  });

  describe('login', () => {
    const loginDto: LoginDto = {
      email: 'test@example.com',
      password: 'password123',
    };

    it('should successfully login with valid credentials', async () => {
      const mockUser = {
        id: 'user-id',
        email: 'test@example.com',
        role: UserRole.CONSUMER,
      };

      mockUsersService.validateUser.mockResolvedValue(mockUser);
      mockJwtService.signAsync.mockResolvedValue('mock-jwt-token');
      mockConfigService.get.mockReturnValue('mock-secret');

      const result = await service.login(loginDto);

      expect(usersService.validateUser).toHaveBeenCalledWith(
        'test@example.com',
        'password123',
      );
      expect(result).toHaveProperty('user');
      expect(result).toHaveProperty('accessToken');
    });

    it('should throw UnauthorizedException with invalid credentials', async () => {
      mockUsersService.validateUser.mockResolvedValue(null);

      await expect(service.login(loginDto)).rejects.toThrow(
        UnauthorizedException,
      );
      await expect(service.login(loginDto)).rejects.toThrow(
        'Invalid credentials',
      );
    });
  });

  describe('generateTokens', () => {
    it('should generate access token', async () => {
      const userId = 'user-id';
      const email = 'test@example.com';
      const role = UserRole.CONSUMER;

      mockJwtService.signAsync.mockResolvedValue('mock-jwt-token');
      mockConfigService.get.mockReturnValue('mock-secret');

      const result = await service['generateTokens'](userId, email, role);

      expect(jwtService.signAsync).toHaveBeenCalledWith(
        { sub: userId, email, role },
        expect.any(Object),
      );
      expect(result).toHaveProperty('accessToken', 'mock-jwt-token');
    });
  });
});
