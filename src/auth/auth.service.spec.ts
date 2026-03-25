import { Test, TestingModule } from '@nestjs/testing';
import { UnauthorizedException, ForbiddenException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { getRepositoryToken } from '@nestjs/typeorm';
import { AuthService } from './auth.service';
import { UsersService } from '../users/users.service';
import { RefreshToken } from './entities/refresh-token.entity';

const mockUser = { id: 1, username: 'john', password: 'hashed' };
const mockMetadata = { ip: '127.0.0.1', userAgent: 'jest' };

const mockUsersService = {
  findByUsername: jest.fn(),
  validatePassword: jest.fn(),
  create: jest.fn(),
};

const mockJwtService = {
  signAsync: jest.fn().mockResolvedValue('mock-token'),
  verifyAsync: jest.fn(),
};

const mockConfigService = {
  get: jest.fn((key: string, def?: string) => def ?? 'test-secret'),
};

const mockRefreshTokenRepo = {
  findOne: jest.fn(),
  create: jest.fn(),
  save: jest.fn(),
  update: jest.fn(),
};

describe('AuthService', () => {
  let service: AuthService;

  beforeEach(async () => {
    jest.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: UsersService, useValue: mockUsersService },
        { provide: JwtService, useValue: mockJwtService },
        { provide: ConfigService, useValue: mockConfigService },
        { provide: getRepositoryToken(RefreshToken), useValue: mockRefreshTokenRepo },
      ],
    }).compile();

    service = module.get<AuthService>(AuthService);
  });

  it('should be defined', () => expect(service).toBeDefined());

  describe('login', () => {
    it('returns token pair on valid credentials', async () => {
      mockUsersService.findByUsername.mockResolvedValue(mockUser);
      mockUsersService.validatePassword.mockResolvedValue(true);
      mockRefreshTokenRepo.create.mockReturnValue({});
      mockRefreshTokenRepo.save.mockResolvedValue({});

      const result = await service.login({ username: 'john', password: 'pass' }, mockMetadata);

      expect(result).toHaveProperty('accessToken');
      expect(result).toHaveProperty('refreshToken');
    });

    it('throws UnauthorizedException when user not found', async () => {
      mockUsersService.findByUsername.mockResolvedValue(null);
      await expect(
        service.login({ username: 'ghost', password: 'pass' }, mockMetadata),
      ).rejects.toThrow(UnauthorizedException);
    });

    it('throws UnauthorizedException on wrong password', async () => {
      mockUsersService.findByUsername.mockResolvedValue(mockUser);
      mockUsersService.validatePassword.mockResolvedValue(false);
      await expect(
        service.login({ username: 'john', password: 'wrong' }, mockMetadata),
      ).rejects.toThrow(UnauthorizedException);
    });
  });

  describe('refresh', () => {
    it('throws ForbiddenException when token hash does not match (reuse detected)', async () => {
      mockRefreshTokenRepo.findOne.mockResolvedValue({
        tokenHash: 'different-hash',
        revokedAt: null,
        expiresAt: new Date(Date.now() + 10000),
        user: mockUser,
        jti: 'abc',
      });
      await expect(
        service.refresh(1, 'abc', 'raw-token', mockMetadata),
      ).rejects.toThrow(ForbiddenException);
    });

    it('throws UnauthorizedException when token is revoked', async () => {
      const hash = require('crypto').createHash('sha256').update('raw-token').digest('hex');
      mockRefreshTokenRepo.findOne.mockResolvedValue({
        tokenHash: hash,
        revokedAt: new Date(),
        expiresAt: new Date(Date.now() + 10000),
        user: mockUser,
        jti: 'abc',
      });
      await expect(
        service.refresh(1, 'abc', 'raw-token', mockMetadata),
      ).rejects.toThrow(UnauthorizedException);
    });
  });

  describe('logout', () => {
    it('calls update on the refresh token repo', async () => {
      mockRefreshTokenRepo.update.mockResolvedValue({});
      await service.logout(1, 'some-jti');
      expect(mockRefreshTokenRepo.update).toHaveBeenCalledWith(
        { jti: 'some-jti', user: { id: 1 } },
        { revokedAt: expect.any(Date) },
      );
    });
  });
});
