import { Test, TestingModule } from '@nestjs/testing';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { Reflector } from '@nestjs/core';
import { AccessTokenGuard } from './guards/access-token.guard';
import { RefreshTokenGuard } from './guards/refresh-token.guard';

const mockAuthService = {
  register: jest.fn(),
  login: jest.fn(),
  refresh: jest.fn(),
  logout: jest.fn(),
  logoutAll: jest.fn(),
};

// Bypass guards in unit tests
const mockGuard = { canActivate: jest.fn(() => true) };

describe('AuthController', () => {
  let controller: AuthController;

  beforeEach(async () => {
    jest.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      controllers: [AuthController],
      providers: [
        { provide: AuthService, useValue: mockAuthService },
        { provide: JwtService, useValue: {} },
        { provide: ConfigService, useValue: { get: jest.fn() } },
        { provide: Reflector, useValue: {} },
      ],
    })
      .overrideGuard(AccessTokenGuard)
      .useValue(mockGuard)
      .overrideGuard(RefreshTokenGuard)
      .useValue(mockGuard)
      .compile();

    controller = module.get<AuthController>(AuthController);
  });

  it('should be defined', () => expect(controller).toBeDefined());

  describe('register', () => {
    it('calls authService.register and returns the user', async () => {
      const dto = { username: 'john', email: 'j@x.com', password: 'pass1234' };
      const user = { id: 1, ...dto };
      mockAuthService.register.mockResolvedValue(user);
      expect(await controller.register(dto)).toEqual(user);
      expect(mockAuthService.register).toHaveBeenCalledWith(dto);
    });
  });

  describe('login', () => {
    it('calls authService.login with credentials and metadata', async () => {
      const dto = { username: 'john', password: 'pass1234' };
      const tokens = { accessToken: 'at', refreshToken: 'rt' };
      const req = { ip: '127.0.0.1', headers: { 'user-agent': 'jest' } };
      mockAuthService.login.mockResolvedValue(tokens);
      expect(await controller.login(dto, req as any)).toEqual(tokens);
    });
  });

  describe('refresh', () => {
    it('delegates to authService.refresh with sub, jti and raw token', async () => {
      const req = {
        user: { sub: 1, jti: 'abc' },
        refreshToken: 'raw-rt',
        ip: '127.0.0.1',
        headers: { 'user-agent': 'jest' },
      };
      const tokens = { accessToken: 'new-at', refreshToken: 'new-rt' };
      mockAuthService.refresh.mockResolvedValue(tokens);
      expect(await controller.refresh(req as any)).toEqual(tokens);
      expect(mockAuthService.refresh).toHaveBeenCalledWith(1, 'abc', 'raw-rt', {
        ip: '127.0.0.1',
        userAgent: 'jest',
      });
    });
  });

  describe('logout', () => {
    it('calls authService.logout with userId and jti', async () => {
      const req = { user: { sub: 1, jti: 'abc' } };
      mockAuthService.logout.mockResolvedValue(undefined);
      await controller.logout(req as any);
      expect(mockAuthService.logout).toHaveBeenCalledWith(1, 'abc');
    });
  });

  describe('logoutAll', () => {
    it('calls authService.logoutAll with userId', async () => {
      const req = { user: { sub: 1 } };
      mockAuthService.logoutAll.mockResolvedValue(undefined);
      await controller.logoutAll(req as any);
      expect(mockAuthService.logoutAll).toHaveBeenCalledWith(1);
    });
  });

  describe('getProfile', () => {
    it('returns the user payload from the request', () => {
      const req = { user: { sub: 1, username: 'john' } };
      expect(controller.getProfile(req as any)).toEqual({ sub: 1, username: 'john' });
    });
  });
});
