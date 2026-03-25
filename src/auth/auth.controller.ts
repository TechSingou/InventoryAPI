import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Post,
  Request,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { AuthService } from './auth.service';
import { LoginDto } from './dto/login.dto';
import { AuthResponseDto } from './dto/auth-response.dto';
import { AccessTokenGuard } from './guards/access-token.guard';
import { RefreshTokenGuard } from './guards/refresh-token.guard';
import { Public } from './constants';
import { CreateUserDto } from '../users/dto/create-user.dto';
import { User } from '../users/user.entity';
import { Throttle } from '@nestjs/throttler';

@ApiTags('Auth')
@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Public()
  @Post('register')
  @HttpCode(HttpStatus.CREATED)
  @Throttle({ default: { ttl: 60000, limit: 5 } })
  @ApiOperation({ summary: 'Register a new user' })
  @ApiResponse({ status: 201, description: 'User created.', type: User })
  @ApiResponse({ status: 400, description: 'Email or username already in use.' })
  register(@Body() createUserDto: CreateUserDto): Promise<User> {
    return this.authService.register(createUserDto);
  }

  @Public()
  @Post('login')
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { ttl: 60000, limit: 10 } })
  @ApiOperation({ summary: 'Login and receive access + refresh tokens' })
  @ApiResponse({ status: 200, description: 'Tokens issued.', type: AuthResponseDto })
  @ApiResponse({ status: 401, description: 'Invalid credentials.' })
  login(@Body() loginDto: LoginDto, @Request() req): Promise<AuthResponseDto> {
    return this.authService.login(loginDto, {
      ip: req.ip,
      userAgent: req.headers['user-agent'] ?? '',
    });
  }

  @UseGuards(RefreshTokenGuard)
  @Post('refresh')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Rotate refresh token and get new token pair' })
  @ApiBearerAuth('access-token')
  @ApiResponse({ status: 200, description: 'New tokens issued.', type: AuthResponseDto })
  @ApiResponse({ status: 401, description: 'Refresh token invalid or expired.' })
  @ApiResponse({ status: 403, description: 'Token reuse detected.' })
  refresh(@Request() req): Promise<AuthResponseDto> {
    const { sub, jti } = req.user;
    return this.authService.refresh(sub, jti, req.refreshToken, {
      ip: req.ip,
      userAgent: req.headers['user-agent'] ?? '',
    });
  }

  @UseGuards(AccessTokenGuard)
  @Post('logout')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: 'Revoke the current refresh token' })
  @ApiResponse({ status: 204, description: 'Logged out.' })
  logout(@Request() req): Promise<void> {
    return this.authService.logout(req.user.sub, req.user.jti);
  }

  @UseGuards(AccessTokenGuard)
  @Post('logout-all')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: 'Revoke all refresh tokens for this user' })
  @ApiResponse({ status: 204, description: 'All sessions terminated.' })
  logoutAll(@Request() req): Promise<void> {
    return this.authService.logoutAll(req.user.sub);
  }

  @UseGuards(AccessTokenGuard)
  @Get('profile')
  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: 'Get the current authenticated user profile' })
  @ApiResponse({ status: 200, type: User })
  getProfile(@Request() req): { sub: number; username: string } {
    return req.user;
  }
}
