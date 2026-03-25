import {
  Injectable,
  UnauthorizedException,
  ForbiddenException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import * as crypto from 'crypto';
import { UsersService } from '../users/users.service';
import { CreateUserDto } from '../users/dto/create-user.dto';
import { LoginDto } from './dto/login.dto';
import { AuthResponseDto } from './dto/auth-response.dto';
import { RefreshToken } from './entities/refresh-token.entity';
import { User } from '../users/user.entity';

@Injectable()
export class AuthService {
  constructor(
    private readonly usersService: UsersService,
    private readonly jwtService: JwtService,
    private readonly config: ConfigService,
    @InjectRepository(RefreshToken)
    private readonly refreshTokenRepo: Repository<RefreshToken>,
  ) {}

  // ─── Register ──────────────────────────────────────────────────────────────
  async register(createUserDto: CreateUserDto): Promise<User> {
    return this.usersService.create(createUserDto);
  }

  // ─── Login ─────────────────────────────────────────────────────────────────
  async login(dto: LoginDto, metadata: { ip: string; userAgent: string }): Promise<AuthResponseDto> {
    const user = await this.usersService.findByUsername(dto.username);
    if (!user) throw new UnauthorizedException('Invalid credentials.');

    const valid = await this.usersService.validatePassword(dto.password, user.password);
    if (!valid) throw new UnauthorizedException('Invalid credentials.');

    return this.issueTokenPair(user, metadata);
  }

  // ─── Refresh ───────────────────────────────────────────────────────────────
  async refresh(
    userId: number,
    jti: string,
    rawRefreshToken: string,
    metadata: { ip: string; userAgent: string },
  ): Promise<AuthResponseDto> {
    const tokenHash = this.hash(rawRefreshToken);

    const stored = await this.refreshTokenRepo.findOne({
      where: { jti, user: { id: userId } },
      relations: ['user'],
    });

    if (!stored || stored.tokenHash !== tokenHash) {
      // Token reuse detected — revoke the whole user's token family
      await this.revokeAllUserTokens(userId);
      throw new ForbiddenException('Refresh token reuse detected. Please log in again.');
    }

    if (stored.revokedAt || stored.expiresAt < new Date()) {
      throw new UnauthorizedException('Refresh token has been revoked or expired.');
    }

    // Rotate: revoke the old token
    stored.revokedAt = new Date();
    await this.refreshTokenRepo.save(stored);

    return this.issueTokenPair(stored.user, metadata);
  }

  // ─── Logout ────────────────────────────────────────────────────────────────
  async logout(userId: number, jti: string): Promise<void> {
    await this.refreshTokenRepo.update(
      { jti, user: { id: userId } },
      { revokedAt: new Date() },
    );
  }

  async logoutAll(userId: number): Promise<void> {
    await this.revokeAllUserTokens(userId);
  }

  // ─── Helpers ───────────────────────────────────────────────────────────────
  private async issueTokenPair(
    user: User,
    metadata: { ip: string; userAgent: string },
  ): Promise<AuthResponseDto> {
    const jti = crypto.randomBytes(16).toString('hex');
    const payload = { sub: user.id, username: user.username, jti };

    const [accessToken, refreshToken] = await Promise.all([
      this.jwtService.signAsync(
        { ...payload, type: 'access' },
        {
          secret: this.config.get<string>('JWT_ACCESS_SECRET'),
          expiresIn: this.config.get<string>('JWT_ACCESS_EXPIRES_IN', '15m'),
        },
      ),
      this.jwtService.signAsync(
        { ...payload, type: 'refresh' },
        {
          secret: this.config.get<string>('JWT_REFRESH_SECRET'),
          expiresIn: this.config.get<string>('JWT_REFRESH_EXPIRES_IN', '7d'),
        },
      ),
    ]);

    // Persist hashed refresh token
    const refreshExpiresIn = this.config.get<string>('JWT_REFRESH_EXPIRES_IN', '7d');
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + this.parseDays(refreshExpiresIn));

    const rt = this.refreshTokenRepo.create({
      tokenHash: this.hash(refreshToken),
      jti,
      ip: metadata.ip,
      userAgent: metadata.userAgent,
      expiresAt,
      user,
    });
    await this.refreshTokenRepo.save(rt);

    return { accessToken, refreshToken };
  }

  private async revokeAllUserTokens(userId: number): Promise<void> {
    await this.refreshTokenRepo.update(
      { user: { id: userId }, revokedAt: null as any },
      { revokedAt: new Date() },
    );
  }

  private hash(value: string): string {
    return crypto.createHash('sha256').update(value).digest('hex');
  }

  private parseDays(duration: string): number {
    const match = duration.match(/^(\d+)d$/);
    return match ? parseInt(match[1], 10) : 7;
  }
}
