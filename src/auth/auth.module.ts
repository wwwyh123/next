/**
 * auth.module.ts —— 认证模块。
 *
 * imports：
 * - UsersModule：AuthService 要用 UsersService（它已被 UsersModule export）。
 * - JwtModule.register：配置 JWT 的密钥和过期时间。
 *     global: true 让 JwtService 变成【全局可注入】——这样 JwtAuthGuard 在
 *     UsersModule 的控制器里被 @UseGuards 使用时，也能解析到 JwtService，
 *     不必让 UsersModule 反过来 import AuthModule，从而避免循环依赖。
 *
 * 注意：这里密钥直接写在代码里只是为了演示，真实项目务必放到环境变量（.env）里。
 */
import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { UsersModule } from '../users/users.module';
import { AuthService } from './auth.service';
import { AuthController } from './auth.controller';

@Module({
  imports: [
    UsersModule,
    JwtModule.register({
      global: true, // 全局注册，JwtService 随处可注入
      secret: 'dev-secret-change-me', // TODO: 生产环境放到环境变量
      signOptions: { expiresIn: '1h' }, // 令牌 1 小时后过期
    }),
  ],
  controllers: [AuthController],
  providers: [AuthService],
})
export class AuthModule {}
