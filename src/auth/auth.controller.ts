/**
 * auth.controller.ts —— 认证相关路由。
 *
 * - POST /api/auth/register  注册（公开，无需令牌）
 * - POST /api/auth/login     登录（公开，返回 accessToken）
 * - GET  /api/auth/profile   查看当前登录用户（需要令牌，演示 JwtAuthGuard + @CurrentUser）
 */
import { Body, Controller, Get, Post, UseGuards } from '@nestjs/common';
import { AuthService, JwtPayload } from './auth.service';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { JwtAuthGuard } from './jwt-auth.guard';
import { CurrentUser } from './decorators/current-user.decorator';

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('register')
  register(@Body() dto: RegisterDto) {
    return this.authService.register(dto);
  }

  @Post('login')
  login(@Body() dto: LoginDto) {
    return this.authService.login(dto);
  }

  // 只有带上有效 JWT 才能访问；@CurrentUser 取出令牌里解析的用户
  @UseGuards(JwtAuthGuard)
  @Get('profile')
  profile(@CurrentUser() user: JwtPayload) {
    return user;
  }
}
