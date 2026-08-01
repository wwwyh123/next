/**
 * jwt-auth.guard.ts —— JWT 鉴权守卫。
 *
 * 对比之前那个写死 token 的 AuthGuard，这次是真正验证 JWT：
 * 1. 从 Authorization: Bearer <token> 里取出令牌；
 * 2. 用 JwtService.verify 验证签名和有效期（失败会抛错）；
 * 3. 验证通过后，把解析出的 payload 挂到 request.user 上，
 *    这样后续控制器就能通过 @CurrentUser() 拿到当前登录用户。
 *
 * 关键点：这个守卫依赖 JwtService。为了让它在任意模块里都能用（比如 UsersModule 的控制器），
 * 我们把 JwtModule 注册成全局的（见 auth.module.ts），JwtService 就随处可注入了，
 * 从而避免 AuthModule 和 UsersModule 互相 import 造成的循环依赖。
 */
import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Request } from 'express';
import { JwtPayload } from './auth.service';

@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(private readonly jwtService: JwtService) {}

  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<Request>();

    const authHeader = request.headers['authorization'];
    if (!authHeader) {
      throw new UnauthorizedException('缺少 Authorization 请求头');
    }

    const [type, token] = authHeader.split(' ');
    if (type !== 'Bearer' || !token) {
      throw new UnauthorizedException('令牌格式应为 Bearer <token>');
    }

    try {
      // 验证令牌；secret 用的是 JwtModule 里配置的那个
      const payload = this.jwtService.verify<JwtPayload>(token);
      // 把解析出的用户信息挂到 request 上，供后续使用
      (request as Request & { user: JwtPayload }).user = payload;
      return true;
    } catch {
      // 令牌无效或已过期
      throw new UnauthorizedException('令牌无效或已过期');
    }
  }
}
